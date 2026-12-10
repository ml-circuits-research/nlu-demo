// A text submission builds a temporary propositional board. The language reader
// supplies atom identity. The registered proof tool checks the result.
const line = /^(premise|rule|prove|conclusion)\s*:\s*(.+)$/iu;
const implication = /^if\s+(.+?)[,]?\s+then\s+(.+)$/iu;
const unsupported = /(?:\b(?:not|never|unless|except|without|and|or|it|he|she|they|this|that|every|all|some|any|none|if|then)\b|n['’]t\b)/iu;
const atomRoles = new Set(['concept','name','property','theme','agent','recipient','possessor',
  'whole','location','instrument','time','source','destination','tense']);
const nominalRoles = new Set(['concept','name','property']);
const ref = id => ({$ref:id});
const fail = reason => ({status:'unmatched',reason});
const normalize = value => value.normalize('NFKC').trim().toLowerCase().replace(/\s+/gu,' ');

export function isTextProof(text) {
  return typeof text==='string' && /^[ \t]*(?:premise|rule|prove|conclusion)\s*:/imu.test(text);
}

function atomIdentity(reading,runtime) {
  if (reading?.error || !Array.isArray(reading?.unread) || reading.unread.length ||
      !Array.isArray(reading.goals) || reading.goals.length!==1 ||
      typeof reading.goals[0].sop!=='string') return null;
  const checked=runtime.checkSemanticGoal(reading.goals[0].sop);
  const root=checked.wires[0];
  if (!checked.ok || root?.type!=='semantic-goal.info' ||
      typeof root.attrs.concept!=='string' || !root.slots.some(slot=>
        !['concept','tense'].includes(slot.key))) return null;
  const index=new Map(checked.wires.map(wire=>[wire.id,wire]));
  const active=new Set(), used=new Set();
  function visit(wire,rootWire=false) {
    if (!wire || active.has(wire.id) || !['semantic-goal.info','semantic-goal.query'].includes(wire.type)) return null;
    active.add(wire.id);
    used.add(wire.id);
    const fields=[];
    for (const slot of wire.slots) {
      if (!(rootWire ? atomRoles : nominalRoles).has(slot.key)) return null;
      const value=slot.kind==='ref' ? visit(index.get(slot.value.$ref)) :
        slot.kind==='string' ? normalize(slot.value) : slot.kind==='integer' || slot.key==='tense' && slot.kind==='atom' ? slot.value : null;
      if (value===null || value==='') return null;
      fields.push([slot.key,value]);
    }
    active.delete(wire.id);
    return fields.length ? fields : null;
  }
  const identity=visit(root,true);
  return identity && used.size===checked.wires.length ? JSON.stringify(identity) : null;
}

function statement(value) {
  const phrase=value.trim().replace(/\.$/u,'');
  return phrase.length<=96 && /^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} _'’-]*$/u.test(phrase) &&
    !unsupported.test(phrase) ? phrase.replaceAll('’',"'") : null;
}

export async function compileTextProof(text,{read,runtime,tools}={}) {
  if (!isTextProof(text) || text.length>6000 || typeof read!=='function') return fail('unsupported-proof-submission');
  const rows=text.trim().split(/\r?\n/u).filter(row=>row.trim()).map(row=>line.exec(row.trim()));
  if (rows.length<2 || rows.length>33 || rows.includes(null)) return fail('invalid-proof-sections');
  const targets=rows.filter(row=>['prove','conclusion'].includes(row[1].toLowerCase()));
  if (targets.length!==1 || rows.at(-1)!==targets[0]) return fail('missing-or-multiple-conclusions');
  const wires=[{id:ref('board'),type:'proof-board.workspace',name:'Submitted proof'}];
  const byMeaning=new Set(), byText=new Map(), readings=[], candidates=[], known=new Set();
  async function proposition(raw) {
    const label=statement(raw);
    if (!label) return null;
    const key=normalize(label);
    if (byText.has(key)) return byText.get(key);
    if (byText.size>=48) return null;
    const text=label+'.';
    const reading=await read(text);
    const identity=atomIdentity(reading,runtime);
    // Two different spellings that collapse to the same circuit might have
    // lost a modifier. Require a single normalized spelling for each atom.
    if (!identity || byMeaning.has(identity)) return null;
    const atom='p_'+(byMeaning.size+1);
    byMeaning.add(identity);
    byText.set(key,atom);
    wires.push({id:ref(atom),type:'proof-board.proposition',label});
    readings.push({text,goals:reading.goals.map(goal=>goal.sop),
      syntax:Array.isArray(reading.syntax)?reading.syntax.filter(value=>typeof value==='string'):[]});
    return atom;
  }
  try {
    for (const [i,row] of rows.slice(0,-1).entries()) {
      const id='step_'+(i+1), kind=row[1].toLowerCase();
      if (kind==='premise') {
        const atom=await proposition(row[2]);
        if (!atom) return fail('unreadable-premise');
        known.add(atom);
        candidates.push({id,concept:'assertion',roles:{atom}});
        wires.push({id:ref(id),type:'proof-board.assertion',name:'Premise '+(i+1),proposition:ref(atom)});
      } else {
        const rule=implication.exec(row[2]);
        if (!rule) return fail('invalid-rule');
        const terms=rule[1].split(';');
        if (terms.length>8) return fail('invalid-rule');
        const body=[];
        for (const term of terms) body.push(await proposition(term));
        const head=await proposition(rule[2]);
        if (!head || body.includes(null) || new Set(body).size!==body.length || body.includes(head))
          return fail('unreadable-rule');
        candidates.push({id,concept:'rule',roles:{head,body}});
        wires.push({id:ref(id),type:'proof-board.rule',name:'Rule '+(i+1),premise:body.map(ref),conclusion:ref(head)});
      }
    }
    const target=await proposition(targets[0][2]);
    if (!target) return fail('unreadable-conclusion');
    const source=runtime.serializeCircuit(wires);
    const board=await tools.loadProofWorkspace(source);
    const tool='proof.verify-workspace';
    const writer=runtime.createValueWriter('submitted_proof');
    const theme=writer.lower('theme',{sourceId:board.id,goal:{concept:'prove',target,known:[...known]},
      candidates,limit:candidates.length});
    const requestText=runtime.emitSemantic([{id:ref('task'),type:'semantic-goal.task',concept:tool,agent:'assistant',theme},
      ...writer.wires]);
    return {status:'grounded',readings,proof:{text:source},plan:{status:'grounded',tool,skill:'submitted-proof',
      requestText,evidence:{sourceId:board.id,target,projection:'semantic',originalInput:text}}};
  } catch {
    return fail('proof-board-unavailable');
  }
}
