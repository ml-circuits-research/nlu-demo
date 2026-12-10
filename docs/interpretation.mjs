// Reader probes are transactions. Grounding only inspects a candidate. Tool
// execution belongs to the caller after a single candidate has been committed.
export function readerOrder(reader, retryUnchanged) {
  if (reader === 'auto') return retryUnchanged ? ['rvss', 'brainvss'] : ['rvss'];
  if (reader === 'rvss' || reader === 'brainvss') return [reader];
  throw new RangeError('Unknown syntax reader: ' + reader);
}

export async function interpretTurn({text, language, readers, project, mode, correct, onAttempt = () => {}}) {
  const attempts = [];
  const candidates = [];
  let selected;
  async function inspect(reader, input, phase) {
    onAttempt({reader, phase});
    const reading = await language.preview(input, reader);
    const entry = {reader, text: input, reading};
    candidates.push(entry);
    let reason;
    if (reading.unread?.length) reason = 'incomplete-reading';
    else if (reading.error) reason = 'reader-error';
    else if (!reading.goals?.length) reason = 'missing-semantic-goal';
    else {
      entry.projection = await project(reading, {text: input});
      if (entry.projection.status !== 'grounded') reason = entry.projection.reason ?? 'unsupported-semantic-goal';
    }
    entry.reason = reason;
    attempts.push({reader, phase, status: reason ?? 'grounded',
      ...(reading.unread?.length && {unread: reading.unread}),
      ...(entry.projection?.findings?.length && {findings: entry.projection.findings}),
      ...(reading.error && {diagnostic: reading.error})});
    return entry;
  }
  async function accept(entry, path) {
    await entry.reading.select();
    selected = entry;
    return {reading: entry.reading, plans: entry.projection?.plans, text: entry.text,
      interpretation: {mode, path, reader: entry.reader, attempts}};
  }
  try {
    for (const reader of readers) {
      const entry = await inspect(reader, text, 'original');
      if (!entry.reason) return await accept(entry, 'semantic-goal');
    }
    if (mode === 'strict') {
      return {interpretation: {mode, path: 'unresolved', reason: attempts.at(-1).status, attempts}};
    }
    // Prefer a complete original circuit for syntax assistance. Preserve the
    // primary reader on ties and avoid substituting an unread correction.
    const quality = ({reason, reading}) => reason === 'invalid-semantic-goal' ? 1
      : reading.error || reading.unread?.length ? 0 : reading.goals.length ? 3 : 2;
    let best = candidates.reduce((a,b) => quality(b) > quality(a) ? b : a);
    if (correct) {
      const revised = await correct(text);
      if (revised && revised !== text) {
        const entry = await inspect(best.reader, revised, 'spelling');
        if (!entry.reason) return await accept(entry, 'recovery');
        if (quality(entry) >= quality(best)) best = entry;
      }
    }
    return await accept(best, 'recovery');
  } finally {
    await Promise.all(candidates.filter(entry => entry !== selected).map(entry => entry.reading.close()));
  }
}
