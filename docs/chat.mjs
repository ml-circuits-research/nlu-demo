import {chatPreferencesKey, readChatPreferences} from './chat-preferences.mjs';
import {semanticDescriptionEntries} from './semantic-description.mjs';
import {asset} from './build-paths.mjs';
import {activityEvent, traceEvent} from './trace-view.mjs';
import {createTraceGraph} from './trace-graph.mjs';

const $ = (id) => document.getElementById(id);
const turns = [];
const traceDialog = $('trace-dialog');
let worker, current, selected, traceTrigger, timer, graph, graphFrame;
const node = (tag, text, cls) => {
  const el = document.createElement(tag);
  el.textContent = text;
  if (cls) el.className = cls;
  return el;
};
function timing(ms) {
  return ms < 1000 ? Math.round(ms) + ' ms' : duration(ms);
}
function setText(element, value) {
  if (element.textContent !== value) element.textContent = value;
}
function renderGraph() {
  if (selected && graph) graph.render({
    activities: [...selected.activities.values()],
    events: selected.events,
    done: selected.done,
  });
}
function scheduleGraph(turn) {
  if (selected !== turn || !traceDialog.open || graphFrame !== undefined) return;
  graphFrame = requestAnimationFrame(() => {
    graphFrame = undefined;
    renderGraph();
  });
}
function updateTraceStatus() {
  if (!selected) return;
  setText($('turn'), 'Turn ' + selected.id);
  setText($('trace-status'), selected.done ? selected.status : activeLabel(selected));
  setText($('first-status'), selected.firstStatusMs === undefined
    ? (selected.done ? 'No worker status received' : 'Waiting for worker status')
    : 'First worker status ' + timing(selected.firstStatusMs));
  $('example').hidden = !selected.done;
  updateElapsed(selected);
}
function activeLabel(turn) {
  return [...turn.active.values()].findLast(item=>item.kind==='tool')?.label ?? turn.liveLabel ??
    [...turn.active.values()].at(-1)?.label ?? turn.status;
}
function updateElapsed(turn) {
  const elapsed = duration(turn.elapsedMs ?? performance.now() - turn.started);
  if (!turn.done) setText(turn.timerElement, elapsed);
  if (selected === turn) setText($('trace-elapsed'), (turn.done ? 'Total ' : 'Elapsed ') + elapsed);
}
function showActivity(turn) {
  setText(turn.activityElement, activeLabel(turn));
  if (selected === turn && traceDialog.open) updateTraceStatus();
}
function stopTimer() {
  clearInterval(timer);
  timer = undefined;
}
function inspect(turn, trigger) {
  selected = turn;
  traceTrigger = trigger;
  $('example').open = false;
  $('intention').value = turn.intention ?? '';
  graph = createTraceGraph($('trace'));
  updateTraceStatus();
  traceDialog.showModal();
  renderGraph();
}
traceDialog.addEventListener('close', () => {
  if (graphFrame !== undefined) cancelAnimationFrame(graphFrame);
  graphFrame = undefined;
  graph?.destroy();
  graph = undefined;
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
  const reply = node('article', '', 'msg agent');
  const answer = node('div', '', 'answer');
  answer.hidden = true;
  const activity = node('div', '', 'question-activity');
  const activityLabel = node('span', turn.status);
  activityLabel.setAttribute('role', 'status');
  const activityTimer = node('span', '0.0 s', 'activity-time');
  activityTimer.setAttribute('aria-hidden', 'true');
  activity.append(activityLabel, activityTimer);
  const button = node('button', 'Execution trace', 'trace-link');
  button.type = 'button';
  button.setAttribute('aria-haspopup', 'dialog');
  button.setAttribute('aria-label', 'Execution trace for turn ' + turn.id);
  button.onclick = () => inspect(turn, button);
  user.append(activity);
  appendMessage(user);
  reply.append(node('div', 'Circuit Chat', 'author'), answer, button);
  turn.activityElement = activityLabel;
  turn.timerElement = activityTimer;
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
    for(const {line,detail} of semanticDescriptionEntries(turn.interpretation))
      blocks.push(detail?line+'\n'+detail:line);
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
function complete(text, status, sources = [], interpretation) {
  if (!current) return;
  current.elapsedMs = performance.now() - current.started;
  current.done = true;
  current.answer = text;
  current.interpretation = interpretation;
  current.sources = sources;
  stopTimer();
  current.activityElement.parentElement.hidden = true;
  current.answerElement.hidden = false;
  const paragraphs = text.trim().replace(/\r\n?/gu, '\n').split(/\n(?:[ \t]*\n)+/u);
  current.answerElement.replaceChildren(...paragraphs.map(paragraph => node('p', paragraph)));
  let location=current.answerElement;
  for(const {line,detail} of semanticDescriptionEntries(interpretation)) {
    const section=node('div','', 'semantic-description');
    section.append(node('p',line));
    if(detail)section.append(node('small',detail));
    location.after(section);
    location=section;
  }
  appendSources(current);
  current.status = status === 'Ready for a request' ? 'Reply received' : status;
  if (selected === current && traceDialog.open) {
    updateTraceStatus();
    scheduleGraph(current);
  }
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
    const receivedMs = performance.now() - current.started;
    const activity = activityEvent(data.activity);
    const event = traceEvent(data);
    if (activity || event || typeof data.status === 'string') {
      current.firstStatusMs ??= receivedMs;
      if (typeof data.status === 'string') current.status = data.status;
      if (activity) {
        const earlier = current.activities.get(activity.key);
        activity.sequence = earlier?.sequence ?? ++current.sequence;
        current.activities.set(activity.key, activity);
        if (activity.live) current.liveLabel = activity.label;
        else if (activity.state === 'started' && activity.kind !== 'tool') current.liveLabel = undefined;
        if (activity.state === 'started') current.active.set(activity.key, activity);
        else current.active.delete(activity.key);
        scheduleGraph(current);
      }
      showActivity(current);
    }
    if (event) {
      current.trace[event.stage] = event;
      current.events.push({...event, sequence: ++current.sequence});
      scheduleGraph(current);
    }
    if (typeof data.answer === 'string')
      complete(
        data.answer,
        data.failed ? 'Request stopped' : 'Ready for a request',
        data.sources,
        data.interpretation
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
  stopTimer();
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
function applyPreferences() {
  const preferences = readChatPreferences();
  const message = $('message');
  const spelling = preferences.spelling === 'browser' && !('spellcheck' in message)
    ? 'symbolic' : preferences.spelling;
  const native = spelling === 'browser';
  message.spellcheck = native;
  message.setAttribute('autocorrect', native ? 'on' : 'off');
  return {...preferences, spelling};
}
window.addEventListener('storage', event => {
  if (event.key === chatPreferencesKey || event.key === null) applyPreferences();
});
window.addEventListener('pageshow', applyPreferences);
applyPreferences();
$('composer').onsubmit = (event) => {
  event.preventDefault();
  const text = $('message').value.trim();
  if (current || !text) return;
  const preferences = applyPreferences();
  current = {
    id: turns.length + 1,
    text,
    started: performance.now(),
    reader: turns[0]?.reader ?? preferences.reader,
    spellingMode: preferences.spelling,
    spell: preferences.spelling === 'symbolic',
    status: 'Starting request…',
    sequence: 0,
    active: new Map(),
    activities: new Map(),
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
  timer = setInterval(() => updateElapsed(current), 200);
  $('message').value = '';
  try {
    worker ??= startWorker();
    worker.postMessage({id: current.id, text, spellingMode: current.spellingMode,
      spell: current.spell, reader: current.reader});
  } catch {
    worker?.terminate();
    worker = null;
    complete('The local runtime could not start. Retry the request.', 'Runtime stopped');
  }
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
  const {default: manifest} = await import(asset('manifest.mjs').href);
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
    interpretation: turn.interpretation,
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
