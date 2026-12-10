import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const [panelPath,...runs]=process.argv.slice(2);
if(!runs.length)throw Error('Usage: node score.mjs PANEL BASELINE [CANDIDATE]');
const bytes=await readFile(panelPath),{partition,cases}=JSON.parse(bytes);
const panelHash=createHash('sha256').update(bytes).digest('hex');
const fields={birthplace:'birthplace',occupation:'occupation',birth_year:'birth year',
    country:'country',population:'population',elevation:'elevation',timezone:'time zone'};
function classify(result,turn) {
    const receipts=result.stages.flatMap(stage=>[stage.observation,...(stage.previous?.map(row=>row.observation)??[])]).filter(Boolean);
    const catalog=result.sources.filter(row=>row.source?.startsWith('geonames-cities ')||row.source?.startsWith('pantheon-1 '));
    const target=turn.target, reply=result.answer;
    if(!target)return {kind:turn.role==='public'?'public':catalog.length?'unsupported-citation':'held-scope',catalog:catalog.length};
    const final=result.stages.at(-1),exact=reply.startsWith('Recorded '+fields[target.attribute]+' of '+target.name+': '+target.value+
        (target.attribute==='elevation'?' m':'')+'.');
    const fact=receipts.some(receipt=>receipt.status==='ok'&&receipt.complete&&receipt.epistemic==='observed'&&
        receipt.value?.entity?.id===target.id&&receipt.value?.attribute===target.attribute&&
        receipt.value?.values?.length===1&&receipt.value.values[0].value===target.value&&
        receipt.value.citations?.some(c=>c.source===target.source&&c.id===target.id&&catalog.some(
            shown=>shown.id===c.id&&shown.source===c.source&&shown.url===c.url)));
    if(exact&&fact)return {kind:'verified',catalog:catalog.length};
    if(/^Recorded /u.test(reply)&&catalog.length)return {kind:'wrong-record-or-role',catalog:catalog.length};
    if(reply==='Does this refer to '+target.name+'? Please include the name in your question.'&&
        catalog.some(row=>row.id===target.id&&row.source===target.source))
        return {kind:'grounded-subject-clarification',catalog:catalog.length};
    if(/\bwhich\b.+(?:record|city|person)|more specific (?:name|reference)/iu.test(reply))
        return {kind:'generic-clarification',catalog:catalog.length};
    if(!final?.observation&&!result.handlers.length)return {kind:'pre-tool',catalog:catalog.length};
    if(/could not|unable|couldn.t|no verified|did not|is there|what should|what would|verify a result|source I can check|would you like|to narrow/iu.test(reply))
        return {kind:'tool-stop',catalog:catalog.length};
    return {kind:'other-visible',catalog:catalog.length};
}
const reports=[];
for(const run of runs) {
    const r=JSON.parse(await readFile(run));
    if(r.panelSha256!==panelHash||r.partition!==partition)throw Error('Release replay is for a different panel');
    const observed=new Map(r.outcomes.map(record=>[record.id+'#'+record.turn,record]));
    if(observed.size!==cases.reduce((n,c)=>n+c.turns.length,0))throw Error('Missing or repeated outcomes');
    const summary={},domains={},labels=[],antecedents={};
    for(const story of cases) {
        for(const [i,turn] of story.turns.entries()) {
            const detail=observed.get(story.id+'#'+(i+1));
            const judged=classify(detail,turn);
            if(['same-identity','fresh-identity'].includes(turn.role)){
                const previous=labels.at(-1), key=previous?.id===story.id&&previous.kind==='verified'?
                    'prior-turn-verified':'prior-turn-unverified';
                const counts=antecedents[key]??={turns:0,verified:0};
                counts.turns++;counts.verified+=Number(judged.kind==='verified');
            }
            const family=summary[turn.role]??={};
            const domain=domains[story.domain]??={};
            family[judged.kind]=(family[judged.kind]??0)+1;
            domain[judged.kind]=(domain[judged.kind]??0)+1;
            labels.push({...judged,id:story.id,turn:i+1,answer:detail.answer,
                sources:detail.sources.map(cite=>[cite.id,cite.source,cite.url])});
        }
    }
    reports.push({variant:r.variant,mode:r.mode,toolkit:r.toolkit,host:r.host,summary,domains,antecedents,labels});
}
const [base,next]=reports;
let paired;
if(next) {
    paired={turns:0,changed:0,sourceChanged:0,gains:0,losses:0,wrongAdded:0};
    for(const [i,before] of base.labels.entries()) {
        const after=next.labels[i];
        if(before.id!==after.id||before.turn!==after.turn)throw Error('Mismatched paired turns');
        paired.turns++;
        paired.changed+=Number(before.answer!==after.answer);
        paired.sourceChanged+=Number(JSON.stringify(before.sources)!==JSON.stringify(after.sources));
        paired.gains+=Number(before.kind!=='verified'&&after.kind==='verified');
        paired.losses+=Number(before.kind==='verified'&&after.kind!=='verified');
        paired.wrongAdded+=Number(before.kind!=='wrong-record-or-role'&&after.kind==='wrong-record-or-role');
    }
}
console.log(JSON.stringify({partition,panelHash,reports:reports.map(({labels,...summary})=>summary),paired},null,2));
