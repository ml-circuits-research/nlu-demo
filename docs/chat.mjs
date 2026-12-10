const $ = (id) => document.getElementById(id);
const stages = [
  ['Input', 'Spell check', 'Check the words in the request.'],
  ['Syntax', 'Syntax circuit', 'Read the words and their relationships.'],
  ['Meaning', 'Semantic goal', 'Identify the requested action and its roles.'],
  [
    'Action',
    'Tool execution',
    'Inspect the skill, tool call and returned evidence.'
  ]
];
const turns = [];
let worker, current, selected, readingText, proofSession;
const welcome = {
  title: $('welcome-title').textContent,
  text: $('welcome-text').textContent.trim()
};
const node = (tag, text, cls) => {
  const el = document.createElement(tag);
  el.textContent = text;
  if (cls) el.className = cls;
  return el;
};
function inspect(turn) {
  if (selected !== turn) {
    $('example').open = false;
    $('intention').value = turn?.intention ?? '';
  }
  selected = turn;
  $('example').hidden = !turn?.done;
  $('turn').textContent = turn
    ? 'Turn ' +
      turn.id +
      (turn.elapsedMs === undefined ? '' : ' · ' + duration(turn.elapsedMs))
    : '';
  $('trace').replaceChildren(
    ...stages.map(([label, title, hint], i) => {
      const el = node('section', '', 'step');
      el.append(node('div', label, 'step-label'), node('h3', title));
      const value = turn?.trace[i];
      if (!value) el.append(node('p', turn?.done ? 'Stage not reached' : hint));
      else {
        el.append(node('p', value.summary));
        if (value.detail) {
          const details = node('details', '');
          details.append(
            node('summary', 'Inspect output'),
            node('pre', value.detail)
          );
          el.append(details);
        }
      }
      return el;
    })
  );
}
function message(text, author, turn) {
  const el = node(
    'article',
    '',
    'msg ' + (author === 'You' ? 'user' : 'agent')
  );
  el.append(node('div', author, 'author'), node('p', text));
  if (author !== 'You') {
    for (const source of turn.sources ?? []) {
      const local =
        source.sourceType === 'user' && source.url === '#reading-source';
      if (!local && !source.url?.startsWith('https://')) continue;
      const details = node('details', '');
      details.append(node('summary', 'Source · ' + source.title));
      if (typeof source.text === 'string') {
        const quote = node('blockquote', '');
        quote.append(
          source.text.slice(0, source.start),
          node('mark', source.text.slice(source.start, source.end)),
          source.text.slice(source.end)
        );
        details.append(quote);
      } else if (source.value !== undefined) {
        details.append(node('p', 'Recorded value: ' + source.value));
        if (source.named)
          details.append(node('p', 'Attributed to ' + source.named));
      }
      const reference = node('a', source.title + ' · ' + source.source);
      reference.href = source.url;
      if (!local) details.append(reference);
      if (source.ruleUrl?.startsWith('https://')) {
        const rule = node('a', 'Derivation rule');
        rule.href = source.ruleUrl;
        details.append(' · ', rule);
      }
      if (source.contributorsUrl?.startsWith('https://')) {
        const credit = node('a', 'Article contributors');
        credit.href = source.contributorsUrl;
        details.append(' · ', credit);
      }
      if (source.licenseUrl?.startsWith('https://')) {
        const license = node('a', source.license);
        license.href = source.licenseUrl;
        details.append(' · ', license);
      }
      el.append(details);
    }
    const button = node('button', 'Inspect turn ' + turn.id, 'trace-link');
    button.onclick = () => inspect(turn);
    el.append(button);
  }
  $('messages').append(el);
  $('scroll').scrollTop = $('scroll').scrollHeight;
}
function duration(ms) {
  return (ms / 1000).toFixed(1) + ' s';
}
function transcript() {
  const blocks = ['Circuit Chat'];
  if (readingText) blocks.push('Supplied passage\n' + readingText);
  if (proofSession)
    blocks.push(
      'Proof workspace (' + proofSession.ranker + ')\n' + proofSession.text
    );
  for (const turn of turns) {
    blocks.push('You\n' + turn.text);
    blocks.push(
      'Circuit Chat\n' + (turn.done ? turn.answer : '[Reply pending]')
    );
    const sources = (turn.sources ?? [])
      .map((source) => {
        if (source.sourceType === 'user') return 'Supplied passage';
        return [source.title, source.url].filter(Boolean).join(' · ');
      })
      .filter(Boolean);
    if (sources.length)
      blocks.push('Sources\n' + [...new Set(sources)].join('\n'));
  }
  const diagnostics = turns.map((turn) =>
    [
      'Turn ' + turn.id,
      turn.reader,
      'spelling ' + (turn.spellingMode ?? (turn.spell ? 'symbolic' : 'off')),
      turn.elapsedMs === undefined ? 'pending' : duration(turn.elapsedMs),
      turn.trace[3]?.summary
    ]
      .filter(Boolean)
      .join(' · ')
  );
  return blocks.concat('Turn details\n' + diagnostics.join('\n')).join('\n\n');
}
$('copy-chat').onclick = async () => {
  const text = transcript();
  try {
    await navigator.clipboard.writeText(text);
    $('copy-chat').textContent = 'Copied';
  } catch {
    $('transcript-text').value = text;
    const dialog = $('transcript-dialog');
    dialog.showModal();
    $('transcript-text').focus();
    $('transcript-text').select();
    try {
      if (document.execCommand('copy')) {
        dialog.close();
        $('copy-chat').textContent = 'Copied';
      }
    } catch {
      // The selected transcript remains available for the browser's Copy action.
    }
  }
};
function complete(text, status, sources = []) {
  if (!current) return;
  current.elapsedMs = performance.now() - current.started;
  current.done = true;
  current.answer = text;
  current.sources = sources;
  message(text, 'Circuit Chat', current);
  inspect(current);
  current = null;
  $('send').disabled = false;
  $('status').textContent = status + ' · ' + duration(turns.at(-1).elapsedMs);
  $('message').focus({preventScroll: true});
}
function startWorker() {
  const instance = new Worker(new URL('./pipeline.mjs', import.meta.url), {
    type: 'module'
  });
  instance.onmessage = ({data}) => {
    if (instance !== worker || !current || current.id !== data.id) return;
    if (data.status) $('status').textContent = data.status;
    if (data.stage !== undefined) {
      current.trace[data.stage] = data;
      if (selected === current) inspect(current);
    }
    if (data.answer)
      complete(
        data.answer,
        data.failed ? 'Request stopped' : 'Ready for a request',
        data.sources
      );
  };
  instance.onerror = (event) => {
    if (instance !== worker) return;
    instance.terminate();
    worker = null;
    complete(
      event.message || 'The local runtime could not start. Retry the request.',
      'Runtime stopped'
    );
  };
  return instance;
}
function reset(source = null, proof = null) {
  worker?.terminate();
  worker = current = null;
  readingText = source;
  proofSession = proof;
  $('proof-label').textContent = proof ? 'Proof workspace' : 'Explore a proof';
  $('clear-proof').hidden = !proof;
  $('proof-settings').open = false;
  $('proof-status').textContent = '';
  $('reading-text').value = source ?? '';
  $('reading-label').textContent = source
    ? 'Reading your passage'
    : 'Read a passage';
  $('clear-reading').hidden = !source;
  $('reading-source').open = false;
  $('message').placeholder = source
    ? 'Ask a question about your passage…'
    : proof
      ? 'Ask for a proof…'
      : 'Write a message in English…';
  turns.length = 0;
  $('copy-chat').disabled = true;
  $('copy-chat').textContent = 'Copy conversation';
  $('messages').replaceChildren();
  $('welcome').hidden = false;
  $('welcome-title').textContent = source
    ? 'Ask about your passage'
    : proof
      ? 'Ask for a proof'
      : welcome.title;
  $('welcome-text').textContent = source
    ? source.slice(0, 180) + (source.length > 180 ? '…' : '')
    : proof
      ? proof.prompt
      : welcome.text;
  $('prompts').hidden = Boolean(source || proof);
  $('message').value = '';
  $('send').disabled = false;
  $('status').textContent = 'Ready for a request';
  inspect(null);
}
$('reset').onclick = () => reset();
$('reader').onchange = () => reset(readingText, proofSession);
$('apply-reading').onclick = () => {
  const text = $('reading-text').value;
  if (text.trim()) reset(text);
  else $('reading-text').focus();
};
$('clear-reading').onclick = () => reset();
$('clear-proof').onclick = () => reset();
let proofExample;
$('proof-settings').ontoggle = async () => {
  if (!$('proof-settings').open || $('proof-text').value) return;
  try {
    const {exampleProof} = await import('./agent.mjs');
    const text = await (proofExample ??= exampleProof());
    if (!$('proof-text').value) $('proof-text').value = text;
  } catch (error) {
    proofExample = undefined;
    $('proof-status').textContent = error.message;
  }
};
$('apply-proof').onclick = async () => {
  const text = $('proof-text').value;
  if (!text.trim()) {
    $('proof-text').focus();
    return;
  }
  try {
    const tools = await import('./build/agent/tools.mjs');
    const board = await tools.loadProofWorkspace(text);
    reset(null, {
      text,
      ranker: $('proof-ranker').value,
      prompt: proofPrompt(board)
    });
  } catch (error) {
    $('proof-status').textContent = error.message;
  }
};
function proofPrompt(board) {
  const label = board.propositions[0]?.label;
  return label
    ? 'Try “Can you prove ' + label + '?”'
    : 'Ask for a conclusion by name.';
}
function updateSpelling() {
  const native = $('spell').value === 'browser';
  $('message').spellcheck = native;
  $('message').setAttribute('autocorrect', native ? 'on' : 'off');
}
if (!('spellcheck' in $('message'))) {
  $('spell').querySelector('option[value="browser"]').disabled = true;
  $('spell').value = 'symbolic';
}
$('spell').onchange = updateSpelling;
updateSpelling();
$('composer').onsubmit = (event) => {
  event.preventDefault();
  const text = $('message').value.trim();
  if (current || !text) return;
  current = {
    id: turns.length + 1,
    text,
    started: performance.now(),
    reader: $('reader').value,
    spellingMode: $('spell').value,
    spell: $('spell').value === 'symbolic',
    ...(proofSession && {proofRanker: proofSession.ranker}),
    trace: []
  };
  turns.push(current);
  $('copy-chat').disabled = false;
  $('copy-chat').textContent = 'Copy conversation';
  $('welcome').hidden = true;
  $('send').disabled = true;
  $('status').textContent = worker
    ? 'Processing request…'
    : 'Starting chat session…';
  message(text, 'You', current);
  inspect(current);
  $('message').value = '';
  worker ??= startWorker();
  worker.postMessage({
    id: current.id,
    text,
    spellingMode: $('spell').value,
    spell: $('spell').value === 'symbolic',
    reader: $('reader').value,
    ...(current.id === 1 && readingText && {readingText}),
    ...(current.id === 1 &&
      proofSession && {
        proof: {text: proofSession.text, ranker: proofSession.ranker}
      })
  });
};
$('message').onkeydown = (event) => {
  if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
    event.preventDefault();
    $('composer').requestSubmit();
  }
};
for (const button of document.querySelectorAll('.prompts button')) {
  button.onclick = () => {
    $('message').value = button.textContent;
    $('composer').requestSubmit();
  };
}
inspect(null);

$('intention').oninput = () => {
  if (selected) selected.intention = $('intention').value;
};
$('download').onclick = async () => {
  const turn = selected;
  if (!turn?.done) return;
  const {default: manifest} = await import('./build/manifest.mjs');
  const example = {
    reader: turn.reader,
    ...(turn.proofRanker && {proofRanker: turn.proofRanker}),
    spell: turn.spell,
    spellingMode: turn.spellingMode,
    input: turn.text,
    expected: turn.intention ?? '',
    context: turns
      .slice(0, turn.id - 1)
      .map(({text, answer}) => ({text, answer})),
    observedSemanticGoal: turn.trace[2]?.detail ?? null,
    trace: turn.trace,
    answer: turn.answer,
    revisions: Object.fromEntries(
      Object.entries(manifest).map(([name, entry]) => [name, entry.revision])
    )
  };
  const link = document.createElement('a');
  const blob = new Blob([JSON.stringify(example, null, 2) + '\n'], {
    type: 'application/json'
  });
  link.href = URL.createObjectURL(blob);
  link.download = 'reading-example-' + turn.reader + '-' + turn.id + '.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
