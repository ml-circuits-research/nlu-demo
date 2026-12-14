// Reader probes are transactions. Grounding only inspects a candidate. Tool
// The caller may test a bounded read-only candidate before committing its reading.
export function readerOrder(reader, retryUnchanged) {
  if (reader === 'auto') return retryUnchanged ? ['rvss', 'brainvss'] : ['rvss'];
  if (reader === 'rvss' || reader === 'brainvss') return [reader];
  throw new RangeError('Unknown syntax reader: ' + reader);
}

export async function interpretTurn({text, language, readers, project, attemptNative, mode, correct, onAttempt = () => {}, activity}) {
  const attempts = [];
  const candidates = [];
  let selected;
  async function inspect(reader, input, phase) {
    onAttempt({reader, phase});
    let readingKey;
    const preview = scope => {
      readingKey = scope?.key;
      return language.preview(input, reader);
    };
    const reading = activity ? await activity.measure(
      'Read ' + (phase === 'original' ? 'the original request' : 'the spelling correction') + ' with ' + reader,
      reader + ' → semantic-goal', preview, value => ({
        outcome: value.error ? 'reader error' : value.goals?.length ? 'formalized' : 'no goal',
        detail: [...(value.syntax ?? []), ...(value.goals ?? []).map(goal => goal.sop),
          ...(value.unread ?? []).map(part => 'Unread: ' + part)].join('\n\n').slice(0, 6000)
      })
    ) : await preview();
    const entry = {reader, text: input, reading, readingKey};
    candidates.push(entry);
    let reason;
    if (reading.unread?.length) reason = 'incomplete-reading';
    else if (reading.error) reason = 'reader-error';
    else if (!reading.goals?.length) reason = 'missing-semantic-goal';
    else {
      const projectReading = () => project(reading, {text: input});
      entry.projection = activity ? await activity.measure('Match the reading to a tool plan',
        'projectSemantic', projectReading, result => ({outcome:result.status,
          detail:result.reason ?? result.plans?.map(plan => plan.requestText).join('\n').slice(0, 5000)}))
        : await projectReading();
      if (entry.projection.status !== 'grounded') reason = entry.projection.reason ?? 'unsupported-semantic-goal';
      else {
        const outcome=await attemptNative?.(entry.projection.plans);
        if(outcome==='miss'){
          entry.nativeMiss=true;
          reason='native-attempt-unsolved';
        }else if(outcome==='cancelled')reason='cancelled';
      }
    }
    entry.reason = reason;
    attempts.push({reader, phase, status: reason ?? 'grounded',
      ...(reading.unread?.length && {unread: reading.unread}),
      ...(entry.projection?.findings?.length && {findings: entry.projection.findings}),
      ...(reading.error && {diagnostic: reading.error})});
    return entry;
  }
  const quality = ({reason, reading}) => reason === 'invalid-semantic-goal' ? 1
    : reading.error || reading.unread?.length ? 0 : reading.goals.length ? 3 : 2;
  function originalReading(entry) {
    const reading=entry?.reading;
    return reading&&{reader:entry.reader,goals:reading.goals.map(goal=>goal.sop),incomplete:Boolean(reading.error||reading.unread?.length)};
  }
  async function accept(entry, path) {
    await entry.reading.select();
    selected = entry;
    const missedOriginal=candidates.find(item=>item.text===text&&item.nativeMiss);
    const original=missedOriginal??(entry.text===text?entry:candidates.find(item=>item.text===text&&item.reader===entry.reader));
    return {reading: entry.reading, originalReading:originalReading(original), plans: entry.nativeMiss?undefined:entry.projection?.plans, text: entry.text, readingKey: entry.readingKey,
      interpretation: {mode, path, reader: entry.reader, attempts}};
  }
  const cancelled=entry=>({originalReading:originalReading(candidates.find(item=>item.nativeMiss)??entry),
    interpretation:{mode,path:'cancelled',reader:entry.reader,attempts}});
  try {
    for (const reader of readers) {
      const entry = await inspect(reader, text, 'original');
      if (entry.reason==='cancelled')return cancelled(entry);
      if (!entry.reason) return await accept(entry, candidates.some(item=>item.nativeMiss)?'recovery':'semantic-goal');
    }
    const bestOriginal=candidates.reduce((a,b) => quality(b) > quality(a) ? b : a);
    if (mode === 'strict') {
      return {originalReading:originalReading(bestOriginal),interpretation: {mode, path: 'unresolved', reason: attempts.at(-1).status, attempts}};
    }
    // Prefer a complete original circuit for syntax assistance. Preserve the
    // primary reader on ties and avoid substituting an unread correction.
    let best = bestOriginal;
    if (correct) {
      const revised = activity ? await activity.measure('Check the original spelling', 'spellChecker.check',
        () => correct(text), value => ({outcome:value === text ? 'unchanged' : 'revised', detail:value}))
        : await correct(text);
      if (revised && revised !== text) {
        const entry = await inspect(best.reader, revised, 'spelling');
        if (entry.reason==='cancelled')return cancelled(entry);
        if (!entry.reason) return await accept(entry, 'recovery');
        if (quality(entry) >= quality(best)) best = entry;
      }
    }
    return await accept(best, 'recovery');
  } finally {
    await Promise.all(candidates.filter(entry => entry !== selected).map(entry => entry.reading.close()));
  }
}
