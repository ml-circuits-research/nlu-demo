import {traceEvent} from './trace-view.mjs';

const $ = (id) => document.getElementById(id);
const stages = ['Input', 'Syntax circuit', 'Semantic goal', 'Tool execution'];
const turns = [];
const traceDialog = $('trace-dialog');
let worker, current, selected, traceTrigger;
const node = (tag, text, cls) => {
  const el = document.createElement(tag);
  el.textContent = text;
  if (cls) el.className = cls;
  return el;
};
function addTraceEvent(event) {
  const item = node('li', '', 'step');
  item.append(node('h3', stages[event.stage]), node('p', event.summary));
  if (event.detail) {
    const details = node('details', '');
    details.append(node('summary', 'Inspect output'), node('pre', event.detail));
    item.append(details);
  }
  $('trace').append(item);
}
function updateTraceStatus() {
  if (!selected) return;
  const seconds = selected.done ? ' · ' + duration(selected.elapsedMs) : '';
  $('turn').textContent = 'Turn ' + selected.id + seconds;
  $('trace-status').textContent = selected.status;
  $('example').hidden = !selected.done;
}
function inspect(turn, trigger) {
  selected = turn;
  traceTrigger = trigger;
  $('example').open = false;
  $('intention').value = turn.intention ?? '';
  $('trace').replaceChildren();
  turn.events.forEach(addTraceEvent);
  updateTraceStatus();
  traceDialog.showModal();
}
traceDialog.addEventListener('close', () => {
  selected = undefined;
  if (traceTrigger?.isConnected) traceTrigger.focus({preventScroll: true});
  traceTrigger = undefined;
});

function appendMessage(element) {
  $('messages').append(element);
  $('scroll').scrollTop = $('scroll').scrollHeight;
}
function beginMessages(turn) {
  const user = node('article', '', 'msg user');
  user.append(node('div', 'You', 'author'), node('p', turn.text));
  appendMessage(user);
  const reply = node('article', '', 'msg agent');
  const answer = node('p', 'Reply pending…');
  const button = node('button', 'Execution trace', 'trace-link');
  button.type = 'button';
  button.setAttribute('aria-haspopup', 'dialog');
  button.setAttribute('aria-label', 'Execution trace for turn ' + turn.id);
  button.onclick = () => inspect(turn, button);
  reply.append(node('div', 'Circuit Chat', 'author'), answer, button);
  turn.replyElement = reply;
  turn.answerElement = answer;
  appendMessage(reply);
}
function appendSources(turn) {
  const el = turn.replyElement;
  for (const source of turn.sources ?? []) {
    const local = source.sourceType === 'user';
    if (!local && !source.url?.startsWith('https://')) continue;
    const details = node('details', '');
    details.append(node('summary', 'Source · ' + source.title));
    if (typeof source.text === 'string') {
      const quote = node('blockquote', '');
      if (Number.isSafeInteger(source.start) && Number.isSafeInteger(source.end) &&
          source.start >= 0 && source.start < source.end && source.end <= source.text.length) {
        quote.append(
          source.text.slice(0, source.start),
          node('mark', source.text.slice(source.start, source.end)),
          source.text.slice(source.end)
        );
      } else {
        quote.textContent = source.text;
      }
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
}
function duration(ms) {
  return (ms / 1000).toFixed(1) + ' s';
}
function transcript() {
  const blocks = ['Circuit Chat'];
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
  current.answerElement.textContent = text;
  appendSources(current);
  current.status = status === 'Ready for a request' ? 'Reply received' : status;
  if (selected === current && traceDialog.open) updateTraceStatus();
  current = null;
  $('scroll').scrollTop = $('scroll').scrollHeight;
  $('send').disabled = false;
  $('status').textContent = status + ' · ' + duration(turns.at(-1).elapsedMs);
  if (!document.querySelector('dialog[open]')) $('message').focus({preventScroll: true});
}
function startWorker() {
  const instance = new Worker(new URL('./pipeline.mjs', import.meta.url), {
    type: 'module'
  });
  instance.onmessage = ({data}) => {
    if (instance !== worker || !current || current.id !== data.id) return;
    if (typeof data.status === 'string') {
      current.status = data.status;
      $('status').textContent = data.status;
      if (selected === current && traceDialog.open) updateTraceStatus();
    }
    const event = traceEvent(data);
    if (event) {
      current.trace[event.stage] = event;
      current.events.push(event);
      if (selected === current && traceDialog.open) addTraceEvent(event);
    }
    if (typeof data.answer === 'string')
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
function reset() {
  worker?.terminate();
  worker = current = null;
  if (traceDialog.open) traceDialog.close();
  selected = undefined;
  turns.length = 0;
  $('copy-chat').disabled = true;
  $('copy-chat').textContent = 'Copy conversation';
  $('messages').replaceChildren();
  $('welcome').hidden = false;
  $('message').value = '';
  $('send').disabled = false;
  $('status').textContent = 'Ready for a request';
}
$('reset').onclick = reset;
$('reader').onchange = reset;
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
    status: 'Starting request…',
    trace: [],
    events: []
  };
  turns.push(current);
  $('copy-chat').disabled = false;
  $('copy-chat').textContent = 'Copy conversation';
  $('welcome').hidden = true;
  $('send').disabled = true;
  $('status').textContent = worker
    ? 'Processing request…'
    : 'Starting chat session…';
  beginMessages(current);
  $('message').value = '';
  worker ??= startWorker();
  worker.postMessage({
    id: current.id,
    text,
    spellingMode: $('spell').value,
    spell: $('spell').value === 'symbolic',
    reader: current.reader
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
    $('message').value = button.dataset.prompt;
    $('message').focus();
    $('message').setSelectionRange($('message').value.length, $('message').value.length);
  };
}

$('intention').oninput = () => {
  if (selected) selected.intention = $('intention').value;
};
$('download').onclick = async () => {
  const turn = selected;
  if (!turn?.done) return;
  const {default: manifest} = await import('./build/manifest.mjs');
  const example = {
    reader: turn.reader,
    spell: turn.spell,
    spellingMode: turn.spellingMode,
    input: turn.text,
    expected: turn.intention ?? '',
    context: turns
      .slice(0, turn.id - 1)
      .map(({text, answer}) => ({text, answer})),
    observedSemanticGoal: turn.trace[2]?.detail ?? null,
    trace: turn.trace,
    events: turn.events,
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
