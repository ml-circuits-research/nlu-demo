import {asset} from './build-paths.mjs';
import {turnActivity} from './activity.mjs';
import {createLanguage} from './language.mjs';
import {readerOrder} from './interpretation.mjs';
import {isTextPassageInput, parseTextPassage} from './text-passage.mjs';
import {isTextProof, compileTextProof} from './text-proof.mjs';

// A stored passage has priority on a later question only when a named entity
// or a semantic argument from that reading occurs in the actual retained source.
export function refersToPassage(wires, text) {
  const words = value => (value.normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).join(' ');
  const source = ' ' + words(text) + ' ';
  const participants = new Set(['name','agent','theme','possessor','whole','recipient','topic','location','source','destination']);
  return wires.some(wire => {
    const literals = wire.slots.filter(slot => participants.has(slot.key) && slot.kind === 'string');
    const names = literals.filter(slot => slot.key === 'name').map(slot => slot.value);
    const values = literals.filter(slot => slot.key !== 'name').map(slot => slot.value);
    if (names.length) values.push(names.join(' '));
    return values.some(value => words(value) && source.includes(' ' + words(value) + ' '));
  });
}

async function readBoard(text, options, reader, notify) {
  const {resources, interpretationMode = 'tolerant', retryUnchanged = interpretationMode === 'tolerant'} = options;
  const [runtime, tools] = await (resources.agentModules ?? Promise.all([
    import(asset('agent/runtime.mjs').href), import(asset('agent/tools.mjs').href)
  ]));
  const attempts = [];
  for (const name of readerOrder(reader, retryUnchanged)) {
    notify('Reading the supplied premises with ' + name + '…');
    const language = await createLanguage(name, resources);
    try {
      const read = async statement => {
        // Each proposition is an independently asserted statement. Reading a
        // conditional antecedent must not assert it in conversational memory.
        const preview = await language.preview(statement, name);
        try {
          return {goals:preview.goals, syntax:preview.syntax, unread:preview.unread, error:preview.error};
        } finally { await preview.close(); }
      };
      const board = await compileTextProof(text, {read, runtime, tools});
      attempts.push({reader:name, phase:'original', status:board.reason ?? board.status});
      if (board.status === 'grounded') return {...board, reader:name, attempts};
    } finally { await language.close(); }
  }
  return {reason:attempts.at(-1)?.status ?? 'invalid-proof', attempts};
}

export function conversationWithTextSources(makeSession, options = {}) {
  const resources = options.resources ?? {readers:new Map()};
  const shared = {...options, resources};
  const archive = structuredClone(options.history ?? []);
  const general = makeSession(shared, archive);
  let scoped, last;
  async function replace(next) {
    const previous = scoped;
    last?.releaseSourcePreparation?.();
    scoped = last = next;
    await previous?.close();
  }
  async function handleTurn(input, emit) {
    const {text, id} = input;
    const mode = options.interpretationMode ?? 'tolerant';
    const reject = (reason, answer, attempts = []) => {
      const interpretation = {mode, path:'unresolved', reason, attempts};
      archive.push({order:(archive.at(-1)?.order ?? 0) + 1, text, status:'needs_input'});
      emit({id,stage:3,summary:'Clarify the supplied evidence',detail:JSON.stringify({reason,calls:[]})});
      emit({id,answer,interpretation,error:{code:reason},calls:[]});
    };
    if (isTextPassageInput(text)) {
      const passage = parseTextPassage(text);
      if (!passage) return reject('invalid-passage-submission',
        'Quote the passage with >, leave a blank line, then add one question ending in a question mark.');
      const next = makeSession({...shared, readingText:passage.readingText, proof:undefined}, archive);
      await replace(next);
      emit({id,stage:0,summary:'Bound passage',detail:passage.readingText});
      return next.handleTurn({...input,text:passage.question},emit,{originalInput:text});
    }
    if (isTextProof(text)) {
      const reader = input.reader ?? options.reader ?? 'auto';
      const board = await input.activity.measure('Read the premises, rules and conclusion', 'compileTextProof',
        () => readBoard(text, shared, reader, status => emit({id,status})),
        result => ({outcome:result.status ?? result.reason, detail:result.proof?.text}));
      if (!board.plan) return reject(board.reason,
        'I could not bind all the premises and the conclusion. Use one Premise, Rule or Prove line per statement.',board.attempts);
      const next = makeSession({...shared, proof:board.proof, readingText:undefined}, archive);
      await replace(next);
      return next.handleTurn(input,emit,{board});
    }
    const previous=last;
    last = scoped && last === scoped && await input.activity.measure(
      'Check whether this message refers to the previous source', 'acceptsFollowup',
      () => scoped.acceptsFollowup(input), accepted => ({outcome:accepted ? 'same source' : 'general chat'})
    ) ? scoped : general;
    if (previous!==last) previous?.releaseSourcePreparation?.();
    return last.handleTurn(input,emit);
  }
  let pending = Promise.resolve();
  let closed = false;
  return {
    handleTurn(input, emit) {
      if (closed) return Promise.reject(Error('The conversation is closed.'));
      const activity = turnActivity(input.id, emit);
      const turn = pending.then(async () => {
        try {
          let final;
          const forward = event => {
            if (typeof event.answer === 'string') final = event;
            else emit(event);
          };
          await activity.measure('Process the chat request', 'handleTurn', async root => {
            await handleTurn({...input, activity:root}, forward);
          }, () => ({outcome:final?.failed ? 'interrupted' : final?.interpretation?.path ?? 'returned'}));
          if (final) emit(final);
        } catch (error) {
          const reason = 'context-processing-error';
          emit({id:input.id, stage:3, summary:'Context processing interrupted',
            detail:JSON.stringify({reason, diagnostic:error.message})});
          emit({id:input.id, failed:true, error:{code:reason},
            answer:'This turn stopped while preparing its reading context. You can retry the request.'});
        }
      });
      pending = turn.catch(() => {});
      return turn;
    },
    async close() {
      closed = true;
      await pending;
      await scoped?.close();
      await general.close();
    }
  };
}
