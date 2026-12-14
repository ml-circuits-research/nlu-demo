const scalar = (value) => ['string', 'number', 'boolean'].includes(typeof value);
const fields = (value, keys) => Object.fromEntries(
  keys.filter((key) => scalar(value?.[key])).map((key) => [key, value[key]])
);
const asList = (value) => Array.isArray(value) ? value : value ? [value] : [];

function observations(value) {
  return asList(value).filter((item) => item && typeof item === 'object').map((item) => {
    const data = item.value?.$data ?? item.value;
    const result = scalar(data) ? data : fields(data, [
      'answer', 'value', 'total', 'count', 'min', 'max', 'mean', 'median',
      'sum', 'numerator', 'denominator', 'established'
    ]);
    const citations = asList(data?.citations ?? item.evidence)
      .map((citation) => fields(citation, ['id', 'title', 'url', 'start', 'end']))
      .filter((citation) => Object.keys(citation).length);
    return {
      ...fields(item, ['tool', 'status', 'summary', 'complete', 'epistemic']),
      ...(scalar(result) || Object.keys(result).length ? {result} : {}),
      ...(citations.length ? {citations} : {})
    };
  }).filter((item) => Object.keys(item).length);
}

function execution(value) {
  if (!value || typeof value !== 'object') return [];
  if (Array.isArray(value)) return value.flatMap(execution);
  const calls = asList(value.calls).map((call) =>
    fields(call, ['handler', 'tool', 'operation', 'status'])
  ).filter((call) => Object.keys(call).length);
  const observed = observations([
    ...asList(value.observation), ...asList(value.sourceObservations),
    ...asList(value.attempts), ...asList(value.stopped)
  ]);
  const entry = {
    ...fields(value, ['tool', 'intent', 'status', 'request', 'requestText', 'reason', 'openGoal', 'epistemic']),
    ...(value.evidence?.recoveredQuestion === true ? {recoveredQuestion: true} : {}),
    ...(calls.length ? {calls} : {}),
    ...(observed.length ? {observations: observed} : {})
  };
  // Earlier attempts and relational chain steps are separate recorded actions.
  return [
    ...asList(value.previous).flatMap(execution),
    ...(Object.keys(entry).length ? [entry] : []),
    ...asList(value.steps).flatMap(execution)
  ];
}

export function traceEvent({stage, summary, detail, activityKey}) {
  if (!Number.isInteger(stage) || stage < 0 || stage > 3 || typeof summary !== 'string')
    return null;
  const entry = {stage, summary, ...(activityId(activityKey) && {activityKey: activityId(activityKey)})};
  if (typeof detail !== 'string' || !detail) return entry;
  if (stage !== 3) return {...entry, detail};
  try {
    const actions = execution(JSON.parse(detail));
    return {...entry, ...(actions.length && {detail: JSON.stringify(actions, null, 2)})};
  } catch {
    return entry;
  }
}

// Keep the worker's observable lifecycle fields separate from stage output.
const measured = value => Number.isFinite(value) && value >= 0;
const activityId = value => (typeof value === 'string' && value) ||
  (Number.isSafeInteger(value) && value > 0 ? String(value) : '');

export function activityEvent(value) {
  const key = activityId(value?.key), parentKey = activityId(value?.parentKey);
  if (!key ||
      !['step', 'tool'].includes(value.kind) || typeof value.label !== 'string' || !value.label ||
      !['started', 'finished', 'failed'].includes(value.state) || !measured(value.startedMs)) return null;
  const {kind, label, state, startedMs} = value;
  const dependsOn = asList(value.dependsOn).flatMap(source => {
    const predecessor = activityId(source?.key);
    return predecessor && typeof source.role === 'string' ? [{key: predecessor, role: source.role}] : [];
  });
  return {key, kind, label, state, startedMs,
    ...(value.live===true&&{live:true}),
    ...fields(value, ['tool', 'method', 'operation', 'outcome', 'detail']),
    ...(parentKey && {parentKey}),
    ...(dependsOn.length && {dependsOn}),
    ...(state !== 'started' && measured(value.elapsedMs) && {elapsedMs: value.elapsedMs})};
}
