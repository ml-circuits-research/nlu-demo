const stageNames = ['Input', 'Syntax circuit', 'Semantic goal', 'Tool execution'];
const labels = {
  status: 'Outcome', outcome: 'Outcome', summary: 'Summary', result: 'Result',
  answer: 'Answer', value: 'Value', evidence: 'Evidence', citations: 'Citations',
  observations: 'Observations', calls: 'Calls', tool: 'Tool ID', handler: 'Handler',
  operation: 'Operation', request: 'Request', requestText: 'Request', reason: 'Reason',
  method: 'Method', input: 'Input', question: 'Question', query: 'Query',
  sourceId: 'Source ID', sop: 'SOP', syntax: 'Syntax', title: 'Title', id: 'Source ID', passageId: 'Passage ID',
  start: 'Start offset', end: 'End offset', text: 'Text', complete: 'Complete',
  total: 'Total', count: 'Count', min: 'Minimum', max: 'Maximum', mean: 'Mean', median: 'Median',
  sum: 'Sum', numerator: 'Numerator', denominator: 'Denominator', established: 'Established',
  recoveredQuestion: 'Recovered question', url: 'Source URL',
};
const milliseconds = ms => {
  if (ms > 0 && ms < 0.01) return '<0.01 ms';
  return Number(ms.toFixed(2)) + ' ms';
};
const duration = ms => ms < 1000 ? milliseconds(ms) : (ms / 1000).toFixed(2) + ' s';
const fieldLabel = key => Object.hasOwn(labels, key) ? labels[key]
  : key.replace(/([a-z\d])([A-Z])/gu, '$1 $2').replace(/[_-]+/gu, ' ').replace(/^./u, c => c.toUpperCase());

function node(tag, text, cls) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (cls) el.className = cls;
  return el;
}
function setText(element, value) {
  if (element.textContent !== value) element.textContent = value;
}
function describe(value, depth = 0) {
  const object = value && typeof value === 'object';
  if (!object) {
    const text = String(value ?? '');
    return node('span', text.length > 320 ? text.slice(0, 320) + '…' : text);
  }
  if (depth >= 4) return node('span', 'See recorded data for details.');
  if (Array.isArray(value)) {
    if (!value.length) return node('span', 'None recorded');
    const list = node('ul', undefined, 'trace-field-list');
    for (const item of value.slice(0, 5)) {
      const li = node('li');
      li.append(describe(item, depth + 1));
      list.append(li);
    }
    if (value.length > 5) list.append(node('li', 'See recorded data for more.'));
    return list;
  }
  const list = node('dl', undefined, 'trace-fields');
  for (const [label, field] of Object.entries(value)) {
    if (field === undefined || field === null) continue;
    const entry = node('dd');
    if ((label === 'planSop' || label === 'observationSop') && typeof field === 'string') {
      const circuit = node('details');
      circuit.append(node('summary', 'Show SOP circuit'), node('pre', field));
      entry.append(circuit);
    } else {
      entry.append(describe(field, depth + 1));
    }
    list.append(node('dt', fieldLabel(label)), entry);
  }
  return list.childElementCount ? list : node('span', 'None recorded');
}
function renderDetail(event, target, raw, done, dependencies) {
  const values = event.activity ?? {};
  const publicDetail = typeof values.detail === 'string' ? values.detail : event.snapshot?.detail;
  target.replaceChildren(node('h3', event.label), ...(event.snapshot ? [node('p', event.snapshot.summary)] : []));
  const fields = {
    method: values.method, tool: values.tool, operation: values.operation,
    outcome: values.outcome ?? (values.state === 'started' ? (done ? 'No completion reported' : 'In progress') : values.state),
    'Worker offset': values.startedMs === undefined ? undefined : milliseconds(values.startedMs),
    'Measured duration': values.elapsedMs === undefined ? undefined : milliseconds(values.elapsedMs),
  };
  if (Object.values(fields).some(value => value !== undefined)) target.append(describe(fields));
  if (dependencies.length) {
    const list = node('ul', undefined, 'trace-dependencies');
    for (const {role, label, open} of dependencies) {
      const item = node('li');
      const link = node('button', role + ' ← ' + label, 'quiet');
      link.type = 'button';
      link.addEventListener('click', open);
      item.append(link);
      list.append(item);
    }
    target.append(node('h4', 'Evidence used'), list);
  }
  let text = publicDetail;
  if (publicDetail) {
    try {
      const structured = JSON.parse(publicDetail);
      target.append(describe(structured));
      text = JSON.stringify(structured, null, 2);
    } catch {
      target.append(node('pre', publicDetail));
    }
  }
  raw.hidden = !text;
  raw.lastElementChild.textContent = text ?? '';
}
function payload(activities, events) {
  const rows = new Map(activities.map(activity => [
    'activity:' + activity.key,
    {key: 'activity:' + activity.key, parent: activity.parentKey && 'activity:' + activity.parentKey,
      label: activity.label, activity, sequence: activity.sequence}
  ]));
  for (const [index, snapshot] of events.entries()) {
    const key = 'stage:' + index;
    rows.set(key, {key, parent: snapshot.activityKey && 'activity:' + snapshot.activityKey,
      label: stageNames[snapshot.stage], snapshot, sequence: snapshot.sequence});
  }
  for (const row of rows.values()) {
    const seen = new Set([row.key]);
    for (let parent = row.parent; parent && rows.has(parent); parent = rows.get(parent).parent) {
      if (seen.has(parent)) {
        row.parent = undefined;
        break;
      }
      seen.add(parent);
    }
  }
  return new Map([...rows].sort(([,a], [,b]) => (a.sequence ?? Infinity) - (b.sequence ?? Infinity)));
}

export function createTraceGraph(container) {
  const list = node('ol', undefined, 'trace-graph-list');
  list.setAttribute('aria-label', 'Execution steps and dependencies');
  const empty = node('p', 'Waiting for the first observed step.', 'trace-graph-empty');
  const panel = node('section', undefined, 'trace-graph-panel');
  panel.setAttribute('aria-label', 'Selected execution step');
  const detail = node('div');
  const raw = node('details');
  raw.append(node('summary', 'Inspect recorded data'), node('pre'));
  panel.append(detail, raw);
  container.classList.add('trace-graph');
  container.replaceChildren(empty, list, panel);
  const displayed = new Map();
  let rows = new Map(), selected, previous, done;

  function select(key) {
    if (!rows.has(key)) return;
    if (selected !== key) {
      displayed.get(selected)?.button.setAttribute('aria-pressed', 'false');
      selected = key;
      displayed.get(selected).button.setAttribute('aria-pressed', 'true');
      raw.open = false;
    }
    const row = rows.get(key);
    if (previous?.activity === row.activity && previous?.snapshot === row.snapshot && previous?.done === done) return;
    const dependencies = (row.activity?.dependsOn ?? []).flatMap(({key: source, role}) => {
      const dependency = rows.get('activity:' + source);
      if (!dependency) return [];
      return [{role, label: dependency.activity.tool ?? dependency.label, open() {
        select(dependency.key);
        displayed.get(dependency.key).button.focus();
      }}];
    });
    renderDetail(row, detail, raw, done, dependencies);
    previous = {...row, done};
  }

  function entry(row) {
    const element = node('li');
    const button = node('button', undefined, 'trace-graph-node');
    button.type = 'button';
    button.setAttribute('aria-pressed', 'false');
    if (row.snapshot) button.dataset.stage = String(row.snapshot.stage);
    if (row.activity?.tool) button.dataset.tool = row.activity.tool;
    const children = node('ol', undefined, 'trace-graph-children');
    const label = node('span', undefined, 'trace-graph-label');
    label.append(node('span'));
    if (row.activity?.tool && row.activity.tool !== row.label) label.append(node('small', row.activity.tool));
    button.append(label, node('span', undefined, 'trace-graph-time'));
    button.addEventListener('click', () => select(row.key));
    element.append(button, children);
    const created = {element, button, children};
    displayed.set(row.key, created);
    return created;
  }

  list.addEventListener('keydown', event => {
    const key = event.key;
    if (!['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(key)) return;
    const buttons = [...list.querySelectorAll('button')];
    const index = buttons.indexOf(event.target);
    if (index === -1) return;
    event.preventDefault();
    const next = key === 'Home' ? 0 : key === 'End' ? buttons.length - 1
      : Math.min(buttons.length - 1, Math.max(0, index + (key === 'ArrowUp' ? -1 : 1)));
    buttons[next].focus();
  });

  return {
    render({activities, events, done: finished}) {
      done = finished;
      rows = payload(activities, events);
      empty.hidden = rows.size > 0;
      panel.hidden = rows.size === 0;
      if (!rows.size) return;
      for (const row of rows.values()) {
        const {button} = displayed.get(row.key) ?? entry(row);
        const info = row.activity;
        setText(button.firstChild.firstChild, row.label + (row.snapshot ? ' · ' + row.snapshot.summary : ''));
        setText(button.lastChild, info?.elapsedMs !== undefined ? duration(info.elapsedMs) :
          info?.state === 'started' ? (done ? 'No completion reported' : 'In progress') : '');
      }
      for (const row of rows.values()) {
        const {element} = displayed.get(row.key);
        const destination = displayed.get(row.parent)?.children ?? list;
        if (element.parentNode !== destination) destination.append(element);
      }
      select(selected ?? rows.keys().next().value);
    },
    destroy() {
      container.replaceChildren();
      container.classList.remove('trace-graph');
      displayed.clear();
      rows.clear();
    }
  };
}
