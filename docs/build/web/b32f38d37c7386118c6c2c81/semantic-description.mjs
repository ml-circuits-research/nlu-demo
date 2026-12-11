const headings={
  query:'Question about',task:'Request involving',info:'Statement about',profile:'Profile of',
  preference:'Preference about',suggestion:'Suggestion about',attachment:'Attached material about',
  constraint:'Constraint on',expressive:'Expression about',desire:'Desire about',intention:'Intention about',
  opinion:'Opinion about',commitment:'Commitment about',declaration:'Declaration about',answer:'Answer about',
  correction:'Correction about',agreement:'Agreement about',disagreement:'Disagreement about',
  acknowledgement:'Acknowledgement about',topic:'Topic'
};
const roles={
  agent:'actor',theme:'object or topic',recipient:'recipient',possessor:'owner',whole:'whole or group',
  location:'place',time:'time',source:'source',destination:'destination',beneficiary:'beneficiary',instrument:'means',
  manner:'manner',cause:'cause',concession:'despite',result:'result',purpose:'purpose',condition:'if',exception:'except when',
  given:'given',depends:'after',topic:'topic',property:'property',speaker:'speaker',quantity:'quantity',identity:'identity',
  year:'year',month:'month',day:'day',measure:'measured amount',minimum:'minimum',maximum:'maximum',relation:'relation',either:'alternatives',unit:'unit',rate:'rate',
  aspect:'aspect',focus:'focus',certainty:'certainty',emphasis:'emphasis',attitude:'attitude',degree:'degree',
  mood:'mood',animacy:'kind',gender:'grammatical gender',most:'highest degree',more:'greater degree',
  less:'lesser degree',least:'lowest degree',standard:'compared with',duration:'duration',frequency:'frequency',accompanier:'with',
  text:'text',inferred:'inferred status'
};
const asked=slot=>slot.kind==='atom'&&slot.value==='asked';
const words=value=>String(value).replace(/([a-z])([A-Z])/gu,'$1 $2').replaceAll(/[-_]/gu,' ').toLowerCase();
const quote=value=>'“'+String(value)+'”';

/** Describe validated reader output, preserving role names and premise scopes.
 * Predicate tokens are quoted verbatim, since the circuit may not resolve a
 * lexical sense. This display is never submitted as another user request.
 * Invalid, unavailable or shortened details are surfaced separately in issues.
 */
export function describeSemanticGoals(goals,{checkGoal,incomplete=false}={}) {
  const issues=new Set(incomplete?['The reader left part of the input unresolved.']:[]);
  const originals=(Array.isArray(goals)?goals:[goals]).filter(value=>typeof value==='string'&&value.trim());
  if(originals.length>6)issues.add('Only the first six readings are described.');
  const circuits=originals.slice(0,6).filter(circuit=>{
    if(circuit.length<=12000)return true;
    issues.add('A reading exceeds the description limit.');
    return false;
  });
  function describe(circuit) {
    const checked=checkGoal(circuit);
    if(!checked.ok) {
      issues.add('A reading did not pass semantic-goal validation.');
      return '';
    }
    const byId=new Map(checked.wires.map(wire=>[wire.id,wire]));
    const described=new Set();
    let remaining=80;
    function render(wire,active=new Set()) {
      if(!wire) {
        issues.add('A reference could not be described.');
        return 'an unavailable reference';
      }
      const names=wire.slots.filter(slot=>slot.key==='name').map(slot=>slot.value).join(' ');
      const concept=wire.slots.find(slot=>slot.key==='concept')?.value;
      if(active.has(wire.id)||described.has(wire.id)) {
        if(names||concept)return 'the same '+quote(names||concept);
        issues.add('An unnamed shared reference is shown by its wire identifier.');
        return 'the same reference '+quote(wire.id);
      }
      if(active.size>=8||--remaining<0) {
        issues.add('Some nested details exceed the description limit.');
        return 'further nested details';
      }
      described.add(wire.id);
      const next=new Set([...active,wire.id]);
      const kind=wire.type.slice('semantic-goal.'.length);
      const heading=headings[kind];
      if(!heading)issues.add('A reading kind is shown by its schema label.');
      const descriptors=[];
      const polarity=wire.slots.find(slot=>slot.key==='polarity');
      if(polarity?.value==='negative')descriptors.push('negated');
      if(asked(polarity??{}))descriptors.push('asks whether this holds');
      const modality=wire.slots.find(slot=>slot.key==='modality')?.value;
      if(modality)descriptors.push(modality==='necessity'?'necessary':modality==='possibility'?'possible':words(modality));
      const tense=wire.slots.find(slot=>slot.key==='tense')?.value;
      if(tense)descriptors.push(tense+' tense');
      const fields=new Map();
      for(const slot of wire.slots) {
        if(['name','concept','tense','polarity','modality'].includes(slot.key))continue;
        const label=roles[slot.key]??words(slot.key);
        if(!roles[slot.key])issues.add('Some details use their schema role labels.');
        if(asked(slot)) {
          descriptors.push(label+' requested');
          continue;
        }
        let value;
        if(slot.kind==='ref')value=render(byId.get(slot.value.$ref),next);
        else if(slot.kind==='string') {
          if(String(slot.value).length>200)issues.add('Long literal text is shortened.');
          value=quote(String(slot.value).slice(0,200)+(String(slot.value).length>200?'…':''));
        } else value=String(slot.value);
        fields.set(label,[...(fields.get(label)??[]),value]);
      }
      for(const [label,values]of fields)descriptors.push(label+' '+values.join(label==='alternatives'?' or ':' and '));
      const referenceName=names?quote(names):concept!==undefined?quote(concept):kind==='query'?'an unspecified referent':'an unspecified subject';
      const identity=names&&concept?referenceName+' ('+quote(concept)+')':referenceName;
      const lead=active.size&&kind==='query'&&(names||concept===undefined)?identity:
        (heading??words(kind)+' about')+' '+identity;
      return lead+(descriptors.length?' ('+descriptors.join(', ')+')':'');
    }
    const [root]=checked.wires;
    const clauses=[render(root)];
    for(const wire of checked.wires)if(!described.has(wire.id)&&remaining>0)clauses.push(render(wire));
    return clauses.join('. Also, ');
  }
  let text=circuits.map(describe).filter(Boolean).join('. ');
  if(text.length>2200) {
    text=text.slice(0,2199).trimEnd()+'…';
    issues.add('The English description was shortened.');
  } else if(text)text+='.';
  if(!text)issues.add('No validated reading is available to describe.');
  return {text,circuits,complete:issues.size===0,issues:[...issues]};
}

export function semanticDescriptionEntries(interpretation) {
  const original=interpretation?.description;
  const recovered=interpretation?.recoveryDescription;
  const same=original&&recovered&&original.text===recovered.text&&original.complete===recovered.complete&&
    JSON.stringify(original.issues??[])===JSON.stringify(recovered.issues??[]);
  return [['Understood as',original],['Recovery proposal',same?undefined:recovered]]
    .filter(([,reading])=>reading?.text||reading?.issues?.length)
    .map(([label,reading])=>({
      line:label+' '+(reading.text||'no validated semantic reading.'),
      detail:reading.complete?'':(reading.issues??[]).join(' ')
    }));
}
