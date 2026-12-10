// Node-only registration of an explicitly supplied source. No table is shared
// through the reusable model, planner, or knowledge resource caches.
const words=value=>typeof value==='string' ? value.normalize('NFC').toLowerCase().match(/[\p{L}\p{N}_.:-]+/gu)??[] : [];
const phrase=value=>words(value).join(' ');
const list=value=>value===undefined?[]:[value].flat();
const scopeMarkers=new Set(['in','from','within','on','according to']);
const scopeDeterminers=new Set(['the','this','selected']);

function scopeWitness({text,syntax},table,parseSop) {
  const names=new Set([phrase(table.id),phrase(table.title)]);
  const input=' '+phrase(text).replace(/[.:]+(?= |$)/gu,'')+' ';
  if (![...names].some(name=>name&&input.includes(' '+name+' '))) return false;
  if (!Array.isArray(syntax)||syntax.length!==1||typeof syntax[0]!=='string'||syntax[0].length>8192) return false;
  let wires;
  try { wires=parseSop(syntax[0]).wires; } catch { return false; }
  const byId=new Map(wires.map(wire=>[wire.id.$ref,wire]));
  const relations=wires.filter(wire=>wire.type==='syntax.relation'&&scopeMarkers.has(phrase(wire.marker)));
  for (const relation of relations) {
    const target=byId.get(relation.to?.$ref);
    if (target?.type!=='syntax.nominal') return false;
    const label=[...list(target.dependent).filter(word=>!scopeDeterminers.has(phrase(word))),target.head].join(' ');
    if (!names.has(phrase(label))) return false;
  }
  const explicitScopes=phrase(text).match(/\b(?:in|from|within|on|according to)\b/gu)??[];
  return relations.length===1&&explicitScopes.length===1;
}

function tableReceipt(response, table, providers, {tableQuery,matchingRows}) {
  const receipt=response.observation;
  if (response.status!=='solved'||!providers.has(receipt?.tool)||receipt.epistemic!=='entailed'||
      receipt.status!=='ok'||receipt.complete!==true||receipt.usable!==true||
      typeof receipt.summary!=='string'||!receipt.summary||
      !Array.isArray(receipt.evidence)||!receipt.evidence.length) return null;
  const sameSource=value=>value?.sourceId===table.id&&value.version===table.version&&value.title===table.title;
  const result=receipt.value;
  if (!sameSource(result)||!receipt.evidence.every(sameSource)) return null;
  const queried=receipt.input;
  const query=queried?.sourceId===table.id&&queried.version===table.version&&tableQuery(queried.sop,table);
  if (!query||query.op!==result.operation) return null;
  const eligible=matchingRows(table,query);
  const rows=new Map(eligible.map(row=>[row.id,row]));
  const expectedRows=[...rows.keys()];
  const columns=new Set(query.columns);
  const witnesses=receipt.evidence;
  if (result.operation==='count') {
    const [proof]=witnesses;
    if (witnesses.length!==1||!Array.isArray(result.rowIds)||result.rowIds.length!==expectedRows.length||
        !result.rowIds.every((id,index)=>id===expectedRows[index])||result.count!==result.rowIds.length||
        !Array.isArray(proof.rowIds)||proof.rowIds.length!==result.rowIds.length||
        !proof.rowIds.every((id,index)=>id===result.rowIds[index])||
        !Array.isArray(proof.columnIds)||proof.columnIds.length!==query.filters.length||
        !proof.columnIds.every((id,index)=>id===query.filters[index].column)) return null;
  } else {
    if (!['cell','list'].includes(result.operation)||!Array.isArray(result.rows)||!result.rows.length||
        result.rows.length!==expectedRows.length||(result.operation==='cell'&&result.rows.length!==1)||
        witnesses.length!==eligible.length*query.columns.length) return null;
    const matches=new Set();
    for (const witness of witnesses) {
      if (!rows.has(witness.rowId)||!columns.has(witness.columnId)||
          !Object.is(rows.get(witness.rowId).cells[witness.columnId],witness.value)) return null;
      const key=JSON.stringify([witness.rowId,witness.columnId,witness.value]);
      if (matches.has(key)) return null;
      matches.add(key);
    }
    for (const [index,row] of result.rows.entries()) {
      if (row?.id!==expectedRows[index]||!Array.isArray(row.cells)||row.cells.length!==query.columns.length) return null;
      for (const [position,cell] of row.cells.entries()) {
        if (cell?.column!==query.columns[position]) return null;
        if (!matches.delete(JSON.stringify([row.id,cell.column,cell.value]))) return null;
      }
    }
    if (matches.size) return null;
  }
  return {answer:receipt.summary,epistemic:'entailed',sourceEvidence:witnesses};
}

export function prepareStructuredTable(source, goalToToolRoot, {replaceProvider} = {}) {
  const descriptor=structuredClone(source);
  return async () => {
    const [skill,runtime,query]=await Promise.all([
      import(new URL('skills/structured-table/index.mjs',goalToToolRoot)),
      import(new URL('lib/sop.mjs',goalToToolRoot)),
      import(new URL('skills/structured-table/query.mjs',goalToToolRoot))
    ]);
    const table=await skill.createTableSource(descriptor);
    const original=skill.structuredTableTools.find(tool=>tool.name===skill.tableReadTool);
    const provider=replaceProvider?.(original)??original;
    return {
      intent:skill.tableAnswerIntent,tools:skill.structuredTableTools.map(tool=>tool===original?provider:tool),
      routingText:skill.tableIntentRouting({provider:provider.name}),context:{table},
      ground(sop,evidence) {
        if (!scopeWitness(evidence,table,runtime.parseSop)) return null;
        const plan=skill.groundTableQuery(sop,{table});
        return plan && {...plan,tool:provider.name};
      },
      present(response,{providers}) {
        if (response.status==='solved') return tableReceipt(response,table,providers,query) ??
          {answer:'I could not verify an answer against the selected table.'};
        if (response.status==='tool_stopped') {
          const stopped=response.result?.facts?.findLast(fact=>fact.concept==='cognition-result'&&
            providers.has(fact.tool)&&['not-found','partial'].includes(fact.status));
          if (stopped?.summary) return {answer:stopped.summary};
        }
        return null;
      }
    };
  };
}
