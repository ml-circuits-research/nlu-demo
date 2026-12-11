// Each invocation owns its clock and parent. Parallel work can finish in any order.
export function turnActivity(id, emit, now = () => performance.now()) {
  const origin = now();
  let sequence = 0;
  function nativeLabel(event, debug) {
    const concept=debug?.objective?.goal?.concept??debug?.objective?.pattern?.concept;
    const goal=typeof concept==='string'&&/^[A-Za-z0-9._-]{1,72}$/u.test(concept)
      ? concept.replace(/[._-]/gu,' ') : undefined;
    const issue=debug?.issues?.find(row=>row.category==='missing-grounded-input');
    const role=issue?.role??issue?.parameter;
    const missing=typeof role==='string'&&/^[A-Za-z0-9_-]{1,50}$/u.test(role)
      ? role.replace(/[_-]/gu,' ') : undefined;
    switch (event.kind) {
    case 'assessed': return goal?'Checking the '+goal+' goal…':'Checking the current goal…';
    case 'planned': return 'Selected ' + event.tool + '…';
    case 'observed': return 'Checked the result from ' + event.tool + '.';
    case 'retrieved': return 'Retrieved ' + event.added + ' source records.';
    case 'inferred': return 'Established ' + event.added + ' derived facts.';
    case 'rejected': return 'Rejected an invalid tool observation.';
    case 'resumed': return 'Resumed from the saved execution.';
    case 'unresolved': return 'The available evidence leaves the outcome open.';
    case 'invocation_stopped': return 'The tool invocation stopped.';
    case 'invocation_deferred': return 'The next invocation was deferred.';
    case 'transport_error': return 'The tool could not return an observation.';
    case 'reconciled': return 'Checked the earlier operation.';
    case 'coverage_restart': return 'The source changed revision. Checking coverage again.';
    case 'model_deviation': return 'The observation differed from the declared outcome.';
    case 'retry_allowed': return 'The declared policy permits a retry.';
    case 'disabled': return 'This provider is no longer eligible in this execution.';
    case 'execution_result': return event.outcome === 'solved' ? 'Verified the requested result.' :
      missing?'Still need the '+missing+'.':goal?'The '+goal+' goal remains open.':'The requested result remains open.';
    case 'finished': return 'The requested goal is supported.';
    default: return '';
    }
  }
  function scope(parentKey) {
    const planned = new Map();
    return {
      key: parentKey,
      recordNative(event, debug, {hideDetail=false} = {}) {
        const label=nativeLabel(event,hideDetail?undefined:debug);
        if (!label) return;
        const at=now();
        if(event.kind==='planned'&&event.operation)planned.set(event.operation,at);
        const start=['observed','rejected','invocation_stopped','transport_error'].includes(event.kind)
          ? planned.get(event.operation) : undefined;
        if(start!==undefined)planned.delete(event.operation);
        const measured=Number.isFinite(debug?.elapsedMs)&&debug.elapsedMs>=0?debug.elapsedMs:undefined;
        const elapsedMs=start===undefined?measured:at-start;
        const detail=hideDetail?undefined:nativeDetail(event,debug);
        emit({id, activity:{key:++sequence,parentKey,kind:'step',method:'native.'+event.kind,
          label,live:true,state:'finished',startedMs:Math.max(0,(start??(at-(elapsedMs??0)))-origin),
          ...(elapsedMs!==undefined&&{elapsedMs}),
          ...(event.tool&&{tool:event.tool}),...(event.operation&&{operation:event.operation}),
          ...(event.outcome&&{outcome:event.outcome}),...(detail&&{detail})}});
      },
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

// Circuits remain actual SOP. The inspector shows explicit truncation when a large
// result exceeds the trace transport budget.
function nativeDetail(event,debug={}) {
  const bounded=value=>typeof value==='string'?(value.length>40000?value.slice(0,40000)+'\n[Trace truncated]':value):undefined;
  return JSON.stringify({
    iteration:event.iteration,beliefRevision:event.beliefRevision,added:event.added,removed:event.removed,
    detail:bounded(event.detail),
    ...(debug.objective&&{objective:JSON.parse(debugValue(debug.objective))}),
    ...(debug.search&&{search:JSON.parse(debugValue(debug.search))}),
    ...(debug.issues?.length&&{issues:debug.issues.slice(0,8).map(issue=>({
      category:issue.category,kind:issue.kind,message:bounded(issue.message),
      ...(issue.pattern&&{pattern:JSON.parse(debugValue(issue.pattern))})
    }))}),
    planSop:bounded(debug.planSop),observationSop:bounded(debug.observationSop)
  },null,2);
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
