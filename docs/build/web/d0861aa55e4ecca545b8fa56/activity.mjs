// Each invocation owns its clock and parent. Parallel work can finish in any order.
export function turnActivity(id, emit, now = () => performance.now()) {
  const origin = now();
  let sequence = 0;
  function scope(parentKey) {
    return {
      key: parentKey,
      async measure(label, method, action, describe, {hideDetail=false,...metadata} = {}) {
        const start = now();
        const key = ++sequence;
        const common = {key, kind: metadata.tool ? 'tool' : 'step', label,
          method, startedMs: start - origin, ...metadata, ...(parentKey && {parentKey})};
        const publish = (state, fields) => emit({id, activity: {...common, state, ...fields}});
        publish('started');
        let value;
        try {
          value = await action(scope(key));
        } catch (error) {
          publish('failed', {elapsedMs: now() - start,...(!hideDetail && {detail:error.message||String(error)})});
          throw error;
        }
        const elapsedMs = now() - start;
        publish('finished', {elapsedMs, ...describe?.(value)});
        return value;
      }
    };
  }
  return scope();
}

// Limit debug payloads at their source, before copying them across the worker boundary.
export function debugValue(value) {
  let remaining = 50;
  function compact(entry, depth) {
    if (--remaining < 0 || depth > 4) return '…';
    if (typeof entry === 'string') return entry.length > 500 ? entry.slice(0, 500) + '…' : entry;
    if (Array.isArray(entry)) {
      const values = entry.slice(0, 4).map(item => compact(item, depth + 1));
      if (entry.length > values.length) values.push('…');
      return values;
    }
    if (entry && typeof entry === 'object') {
      return Object.fromEntries(Object.entries(entry).slice(0, 12).map(([name, item]) =>
        [name, compact(item, depth + 1)]));
    }
    return entry;
  }
  return JSON.stringify(compact(value, 0), null, 2);
}

export function instrumentTools(definitions, currentScope, {hideDetail=false} = {}) {
  const observations = new WeakMap();
  return definitions.map(definition => ({...definition, run(input, context) {
    const activity = currentScope();
    if (!activity) return definition.run(input, context);
    let prior = observations.get(activity);
    if (!prior) observations.set(activity, prior = []);
    const dependsOn = [];
    for (const [role, received] of Object.entries(context.evidence ?? {})) {
      if (received === undefined) continue;
      const encoded = JSON.stringify(received);
      const matches = prior.filter(entry => JSON.stringify(entry.value) === encoded);
      if (matches.length === 1) dependsOn.push({role, key:matches[0].key});
    }
    return activity.measure(definition.description || definition.name, definition.name,
      async invocation => {
        const result = await definition.run(input, context);
        if (result?.status === 'ok') prior.push({key:invocation.key, value:result.value});
        return result;
      },
      result => ({outcome:result.status,...(!hideDetail&&{detail:debugValue({
        input, summary:result.summary, evidence:result.epistemic, value:result.value
      })})}),
      {tool:definition.name,operation:context.operationId,hideDetail,...(dependsOn.length&&{dependsOn})});
  }}));
}
