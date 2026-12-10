import {createNodePipeline} from '../../scripts/node-pipeline.mjs';
import {factualReceiptAnswer, retrievedReceipt} from '../classic/scoring.mjs';
import {verifyRetrievedReceipt} from '../classic/nq-reference.mjs';
import {verifiedPassageReceipt} from './metrics.mjs';

export function openWorkbench(reader, trainingReference) {
  const resources = {readers:new Map()};
  async function runTurns(turns) {
    const session = createNodePipeline({resources}), results = [];
    try {
      for (const [i, text] of turns.entries()) {
        let answer = '', trace = [], failed = false, clean = text, sources = [];
        await session.handleTurn({id:i+1,text,reader,spell:true}, event => {
          if (event.stage === 0 && typeof event.detail === 'string') clean = event.detail;
          if (event.stage === 3) trace = JSON.parse(event.detail);
          if ('answer' in event) {answer = event.answer; failed = Boolean(event.failed); sources = event.sources ?? [];}
        });
        const final = Array.isArray(trace) ? trace.at(-1) : null;
        const observed = final?.status ?? trace.status;
        if (failed) {results.push({status:'error', answer}); continue;}
        const calls = Array.isArray(trace) ? trace.flatMap(turn => (turn.calls??[]).map(call=>call.handler??call.tool)) : [];
        const stopped = observed === 'tool_stopped' && final?.stopped?.status === 'not-found' &&
          typeof final.stopped.summary === 'string' && Boolean(final.stopped.summary) &&
          final.stopped.summary === answer.trim() && calls.includes(final.stopped.tool);
        const passage = verifiedPassageReceipt(trace,answer,sources);
        const historical = retrievedReceipt(trace,answer);
        const retrieval = historical && verifyRetrievedReceipt(trainingReference,text,historical,clean) ? historical : null;
        const factAnswer = factualReceiptAnswer(trace, answer);
        results.push({
          status: stopped ? 'not-found' : observed ?? 'missing', answer, receipt: passage,
          archiveAnswer: retrieval?.answer, factAnswer,
          tool: final?.tool ?? trace.tool,
          chain:{search:calls.includes('knowledge.search-passages'),
            extract:calls.includes('knowledge.extract-passage-answer'),
            verify:calls.includes('knowledge.verify-passage-answer')},
        });
      }
      return results;
    } finally {await session.close();}
  }
  return {
    runTurns,
    async close() {
      await Promise.all([...resources.readers.values()].map(value=>value.close?.()));
      await Promise.all([resources.spellChecker?.close?.(),resources.passageQA?.close?.()]);
    },
  };
}
