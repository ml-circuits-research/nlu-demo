const FACT_TOOL = 'knowledge.lookup-fact';
const present = value => typeof value === 'string' && value.trim().length > 0;
const normal = text => text.toLowerCase().replace(/[\p{P}]/gu, ' ').replace(/\b(a|an|the)\b/gu, ' ').replace(/\s+/gu, ' ').trim();

export function exactMatch(answer, aliases) {
  if (!present(answer)) return false;
  const value = normal(answer);
  return value.length > 0 && aliases.some(alias => normal(alias) === value);
}

export function factualReceiptAnswer(trace, answer) {
  if (!Array.isArray(trace) || trace.length !== 1 || !present(answer)) return null;
  const [turn] = trace, observation = turn.observation;
  if (turn.status !== 'solved' || turn.tool !== FACT_TOOL ||
      !turn.calls?.some(call => call.handler === FACT_TOOL || call.tool === FACT_TOOL) ||
      observation?.tool !== FACT_TOOL || observation.status !== 'ok' || !observation.complete ||
      observation.epistemic !== 'observed' || observation.summary !== answer.trim()) return null;

  const {entity, values} = observation.value ?? {};
  if (!present(entity) || !Array.isArray(values) || !values.length || !Array.isArray(observation.evidence) ||
      !values.every(row => present(row?.value) && present(row.id) && present(row.source) &&
        (row.unit === undefined || present(row.unit)) &&
        observation.evidence.some(e => e?.id === row.id && e.source === row.source && e.observedAt === row.observedAt))) return null;
  const shown = values.map(({value, unit}) => unit ? value + ' ' + unit : value).join(', ');
  const sources = [...new Set(values.map(row => row.source))].join(', ');
  const ending = ' of ' + entity + ' is ' + shown + '. Source ' + sources + '.';
  return observation.summary.endsWith(ending) && present(observation.summary.slice(0, -ending.length)) ? shown : null;
}
