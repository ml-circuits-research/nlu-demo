// Only the current unresolved question can supply a read plan.
const clean = text => String(text).normalize('NFKC').toLowerCase()
  .trim().replace(/[.!?]+$/u, '').replace(/^(?:the|a|an)\s+/u, '').replace(/\s+/gu, ' ');
const maximumShown = 6;

export function choiceQuestion(pending) {
  const options = pending.choices ?? [];
  if (!options.length) return pending.question;
  if (options.length <= maximumShown) {
    return pending.question + '\n' + options.map((c,i) => (i + 1) + '. ' + c.label).join('\n') +
      (pending.kind === 'read-intent' ? '\nReply with the read description or its option number.' :
        '\nReply with the record description or its option number.');
  }
  return pending.question + ' There are ' + options.length + ' possibilities. Examples include ' +
    options.slice(0, 4).map(c => c.label).join('; ') + '. Which detail identifies yours?';
}

export function selectChoice(pending, text) {
  const answer = clean(text);
  if (/^(?:cancel|stop|neither|none of these)$/u.test(answer)) return {cancel: true};
  const options = pending.choices;
  // An explicit "option 2" is an ordinal. A bare "2" can be an actual identity value.
  const index = /^(?:(option|choose)\s+)?(\d+)$/u.exec(answer);
  const matches = options.filter(c => [c.label, ...c.terms].some(t => clean(t) === answer));
  if (!index?.[1] && matches.length === 1) return {plan: matches[0].plan};
  if (index && options.length <= maximumShown) {
    const selected = options[Number(index[2]) - 1];
    return selected ? {plan: selected.plan} : {pending};
  }
  if (matches.length > 1 && matches.length < options.length) return {pending: {...pending, choices: matches}};
  if (matches.length || index) return {pending};
  return {};
}
