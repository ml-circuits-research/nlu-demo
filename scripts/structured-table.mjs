// Node-only registration of an explicitly supplied source. No table is shared
// through the reusable model, planner, or knowledge resource caches.
const words=value=>typeof value==='string' ? value.normalize('NFC').toLowerCase().match(/[\p{L}\p{N}_.:-]+/gu)??[] : [];
const phrase=value=>words(value).join(' ');
const list=value=>value===undefined?[]:[value].flat();
const scopeMarkers=new Set(['in','from','within','on','according to']);
const scopeDeterminers=new Set(['the','this','selected']);
const scopePattern=/\b(?:in|from|within|on|according to)\b/gu;
const unsafeText=/\b(?:not|never|if|unless|assuming|except|without|or)\b|n['’]t\b/iu;
const excludedRoles=new Set(['given','depends','condition','concession','exception','modality','destination','speaker']);

function sourceSyntax(syntax,parseSop) {
  if (!Array.isArray(syntax)||syntax.length!==1||typeof syntax[0]!=='string'||syntax[0].length>8192) return null;
  try { return parseSop(syntax[0]).wires; } catch { return null; }
}
function scopeRelations(wires) {
  return wires.filter(wire=>wire.type==='syntax.relation'&&scopeMarkers.has(phrase(wire.marker)));
}
function scopeWitness(text,wires,table) {
  const names=new Set([phrase(table.id),phrase(table.title)]);
  const input=' '+phrase(text).replace(/[.:]+(?= |$)/gu,'')+' ';
  if (![...names].some(name=>name&&input.includes(' '+name+' '))) return false;
  const byId=new Map(wires.map(wire=>[wire.id.$ref,wire]));
  const relations=scopeRelations(wires);
  for (const relation of relations) {
    const target=byId.get(relation.to?.$ref);
    if (target?.type!=='syntax.nominal') return false;
    const label=[...list(target.dependent).filter(word=>!scopeDeterminers.has(phrase(word))),target.head].join(' ');
    if (!names.has(phrase(label))) return false;
  }
  const explicitScopes=phrase(text).match(scopePattern)??[];
  return relations.length===1&&explicitScopes.length===1;
}

function semanticSourceLabel(source,wires) {
  if (source.kind==='string') return source.value;
  if (source.kind!=='ref') return '';
  const node=wires.find(wire=>wire.id===source.value.$ref);
  if (node?.type!=='semantic-goal.query'||
      node.slots.some(slot=>!['concept','name','property'].includes(slot.key)||slot.kind!=='string')) return '';
  const qualifiers=node.slots.filter(slot=>slot.key!=='concept');
  return qualifiers.length<=1?[...qualifiers.map(slot=>slot.value),node.attrs.concept].join(' '):'';
}
const lexical=value=>value.normalize('NFC').toLowerCase().match(/[\p{L}\p{N}]+/gu)??[];

function originalScope(sop,{text,syntax},table,{parseSop,checkSemanticGoal},allowSelectedSource,clarifying=false) {
  if (typeof text!=='string'||!text.trim()||text.length>900||unsafeText.test(text)||
      typeof sop!=='string'||sop.length>4096) return null;
  const parsed=checkSemanticGoal(sop);
  if (!parsed.ok||parsed.wires.length>10||parsed.wires.some(wire=>wire.slots.some(slot=>
    excludedRoles.has(slot.key)||slot.key==='polarity'&&slot.value==='negative'))) return null;
  const root=parsed.wires.find(wire=>wire.id===parsed.root);
  if (!root||!['semantic-goal.query','semantic-goal.task'].includes(root.type)) return null;
  const wires=sourceSyntax(syntax,parseSop);
  if (!wires) return null;
  const clauses=wires.filter(wire=>wire.type==='syntax.clause');
  const [clause]=clauses;
  if (clauses.length!==1||clause.negation) return null;
  const scoped=parsed.wires.flatMap(wire=>wire.slots.filter(slot=>['source','location'].includes(slot.key)));
  const query=root.type==='semantic-goal.query';
  const listed=root.attrs.concept==='list'&&clause.form==='imperative'&&phrase(clause.verb)==='list';
  if (!(query&&clause.form==='interrogative')&&!listed) return null;
  if (scopeWitness(text,wires,table)) {
    if (!scoped.length&&clarifying) return {kind:'unmapped-explicit',root,wires:parsed.wires};
    if (scoped.length!==1) return null;
    const exact=semanticSourceLabel(scoped[0],parsed.wires);
    if (![phrase(table.id),phrase(table.title)].includes(phrase(exact))) return null;
    return {kind:'explicit',root,wires:parsed.wires};
  }
  if (!allowSelectedSource||!query||clause.form!=='interrogative'||scoped.length||
      scopeRelations(wires).length||phrase(text).match(scopePattern)?.length) return null;
  const connected=new Set([clause.id.$ref]);
  for (const role of ['subject','complement']) for (const ref of list(clause[role])) connected.add(ref?.$ref);
  const links=wires.filter(wire=>wire.type==='syntax.relation');
  if (links.some(wire=>!['of',"'s",'’s'].includes(wire.marker))) return null;
  for (const _ of links) for (const link of links) {
    if (connected.has(link.from?.$ref)) {
      connected.add(link.id.$ref);
      connected.add(link.to?.$ref);
    }
  }
  if (wires.some(wire=>!connected.has(wire.id.$ref))) return null;
  const tokens=wires.flatMap(wire=>['head','dependent','verb','auxiliary','marker','modifier','discourse']
    .flatMap(key=>list(wire[key])).filter(value=>typeof value==='string').flatMap(lexical));
  if (lexical(text).sort().join(' ')!==tokens.sort().join(' ')) return null;
  return {kind:'implicit',root,wires:parsed.wires};
}

function clarify({kind,root,wires},table) {
  const subjectRef=root.attrs.theme?.$ref ?? root.attrs.agent?.$ref;
  const subject=wires.find(wire=>wire.id===subjectRef)??root;
  const related=table.schema.filter(column=>[subject.attrs.concept,...list(subject.attrs.property)]
    .some(term=>typeof term==='string'&&column.aliases.includes(term.normalize('NFC').trim().toLowerCase())));
  const record=subject.attrs.concept===table.record;
  if ((!record&&!related.length&&(kind==='implicit'||!subject.attrs.possessor))||root.attrs.polarity==='asked') return null;
  const identity=table.schema.find(column=>column.id===table.identity);
  const source={sourceId:table.id,version:table.version,title:table.title};
  if (kind==='unmapped-explicit') {
    return {code:'table-source-binding-needed',answer:'I read a request about '+(related[0]?.label??table.record+' records')+
      ', but could not bind the source. Name '+table.title+' and the column or rows to read.',
      evidence:source};
  }
  if (related.length===1&&!record) {
    const field=related[0];
    return {code:'table-row-identity-needed',answer:'For '+table.title+', I read this as a request for '+field.label+
      '. Ask for that column for one row identified by '+identity.label+'.',
      evidence:{...source,columnId:field.id,identityColumnId:identity.id}};
  }
  if (kind==='implicit'&&record&&subject.attrs.quantity==='asked') {
    return {code:'explicit-table-source-needed',answer:'I read this as a count of '+table.record+
      ' records. Name '+table.title+' explicitly and include any condition the rows should match.',
      evidence:source};
  }
  const columns=table.schema.slice(0,8);
  const requested=typeof subject.attrs.concept==='string'&&/^[\p{L}\p{N}-]{1,48}$/u.test(subject.attrs.concept)
    ?subject.attrs.concept:table.record;
  return {code:'table-column-or-filter-needed',answer:'I read the request as asking about '+requested+' in '+table.title+
    '. Which column should I return, and what condition identifies the rows? Columns include '+columns.map(column=>column.label).join(', ')+'.',
    evidence:{...source,columnIds:columns.map(column=>column.id),identityColumnId:identity.id}};
}

function tableReceipt(response, table, providers, {tableQuery,matchingRows},allowSelectedSource) {
  const receipt=response.observation;
  if (response.status!=='solved'||!providers.has(receipt?.tool)||receipt.epistemic!=='entailed'||
      receipt.status!=='ok'||receipt.complete!==true||receipt.usable!==true||
      typeof receipt.summary!=='string'||!receipt.summary||
      !Array.isArray(receipt.evidence)||!receipt.evidence.length) return null;
  const sameSource=value=>value?.sourceId===table.id&&value.version===table.version&&value.title===table.title;
  const result=receipt.value;
  if (!sameSource(result)||!receipt.evidence.every(sameSource)) return null;
  const queried=receipt.input;
  const query=queried?.sourceId===table.id&&queried.version===table.version&&tableQuery(queried.sop,table,{allowSelectedSource});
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

export function prepareStructuredTable(source, goalToToolRoot, {replaceProvider,allowSelectedSource:permitSelectedSource=false} = {}) {
  const descriptor=structuredClone(source);
  return async ({mode='tolerant'}={}) => {
    const allowSelectedSource=permitSelectedSource===true&&mode!=='strict';
    const [skill,runtime,query,semantic]=await Promise.all([
      import(new URL('skills/structured-table/index.mjs',goalToToolRoot)),
      import(new URL('lib/sop.mjs',goalToToolRoot)),
      import(new URL('skills/structured-table/query.mjs',goalToToolRoot)),
      import(new URL('lib/semantic-goal.mjs',goalToToolRoot))
    ]);
    const table=await skill.createTableSource(descriptor);
    const original=skill.structuredTableTools.find(tool=>tool.name===skill.tableReadTool);
    const provider=replaceProvider?.(original)??original;
    const scope=(sop,evidence,clarifying)=>originalScope(sop,evidence,table,{...runtime,...semantic},allowSelectedSource,clarifying);
    return {
      intent:skill.tableAnswerIntent,tools:skill.structuredTableTools.map(tool=>tool===original?provider:tool),
      routingText:skill.tableIntentRouting({provider:provider.name}),context:{table,allowSelectedSource},
      ground(sop,evidence) {
        const wires=sourceSyntax(evidence.syntax,runtime.parseSop);
        const explicit=wires&&scopeWitness(evidence.text,wires,table);
        const implicit=!explicit&&scope(sop,evidence)?.kind==='implicit';
        if (!explicit&&!implicit) return null;
        const plan=skill.groundTableQuery(sop,{table,allowSelectedSource:implicit});
        return plan && {...plan,tool:provider.name};
      },
      clarify(sop,evidence) {
        const authority=scope(sop,evidence,true);
        return authority?clarify(authority,table):null;
      },
      present(response,{providers}) {
        if (response.status==='solved') return tableReceipt(response,table,providers,query,allowSelectedSource) ??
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
