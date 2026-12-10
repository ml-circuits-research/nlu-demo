import {execFileSync} from 'node:child_process';
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {score,normalize} from '../../benchmarks/coqa/score.mjs';
import {coqaSample,quacSample,fingerprint,isNoAnswer,sha} from './cohorts.mjs';

const release = '8f26b2515e5074824c3ba76deb6a8009d5d323a1';
const configurations = {
    quac:{dataset:'09e622916280ba04c9352acb1bc5bbe80f11a2598f6f34e934c51d9e6570f378',
        sample:'1022af2cda0b5ffa0a13fdba1fcc3604c8fac278338a40ee1e3f20fb9532b514',turns:117,select:quacSample,
        url:'https://s3.amazonaws.com/my89public/quac/val_v0.2.json'},
    coqa:{dataset:'dfa367a9733ce53222918d0231d9b3bedc2b8ee831a2845f62dfc70701f2540a',
        sample:'ea26074a949bb82820478145f8be8cd67a02e29a227073875c3225e6bc7a52e1',turns:260,select:coqaSample,
        url:'https://downloads.cs.stanford.edu/nlp/data/coqa/coqa-dev-v1.0.json'},
};
const verify = 'knowledge.verify-passage-answer';
function evidence(event,final,story,sourceId) {
    const observation = final?.observation, answer = observation?.value?.answer;
    const span = citation=>citation?.id===sourceId && citation.sourceType==='user' && citation.text===story &&
        Number.isSafeInteger(citation.start) && Number.isSafeInteger(citation.end) && citation.start>=0 &&
        citation.end<=story.length && citation.start<citation.end && story.slice(citation.start,citation.end)===answer;
    return Boolean(final?.status==='solved' && observation?.tool===verify && observation.complete===true &&
        observation.usable===true && observation.epistemic==='observed' && event.answer===answer &&
        observation.value?.citations?.some(span) && event.sources?.some(span));
}

async function worker() {
    globalThis.fetch = async ()=>{throw Error('The evaluation host uses only local assets');};
    const {createNodePipeline} = await import('../../scripts/node-pipeline.mjs');
    const resources = {readers:new Map()};
    try {
        for (const {sample,story,questions} of workerData) {
            const sourceId = 'user-passage:sha256:'+sha(story);
            for (const enabled of sample%2?[true,false]:[false,true]) {
                const session = createNodePipeline({resources,readingText:story,sourceGrammar:enabled});
                try {
                    for (const [index,text] of questions.entries()) {
                        let event,trace;
                        const decisions = [];
                        await session.handleTurn({id:index+1,text,reader:'brainvss',spell:true},message=>{
                            if (message.sourceGrammarDecision) decisions.push(message.sourceGrammarDecision);
                            if (message.stage===3) trace = JSON.parse(message.detail);
                            if (typeof message.answer==='string') event = message;
                        });
                        if (!event) throw Error('Missing host response');
                        const final = Array.isArray(trace)?trace.at(-1):null;
                        const verified = evidence(event,final,story,sourceId);
                        const contextual = final?.skill==='source-dialogue-grammar';
                        const proposed = decisions.filter(decision=>decision==='proposed').length;
                        const verificationAbstention = decisions.includes('verification-abstention');
                        if (proposed>1 || enabled && proposed!==Number(contextual || verificationAbstention) ||
                            contextual && (!enabled || !verified || final.calls?.map(call=>call.handler).join('/')!==
                                'knowledge.search-passages/knowledge.extract-passage-answer/'+verify))
                            throw Error('Invalid contextual execution or span');
                        parentPort.postMessage({sample,turn:index+1,enabled,answer:event.answer,verified,contextual,
                            failed:Boolean(event.failed),decision:decisions.at(-1)??'not-reached',proposed,
                            verificationAbstention});
                    }
                } finally {await session.close();}
            }
        }
    } finally {
        await resources.passageQA?.close();
        await resources.spellChecker?.close();
        await resources.factualStore?.close();
        for (const item of resources.readers.values()) await item.close?.();
    }
}

function summarize(rows) {
    const count = rows.length, sum = field=>rows.reduce((total,row)=>total+Number(row[field]),0);
    const wrong = rows.filter(row=>row.verified && row.em===0).length;
    const countRate = amount=>({count:amount,rate:count?amount/count:null});
    const reasons = {};
    for (const row of rows) reasons[row.decision] = (reasons[row.decision]??0)+1;
    const opportunities = rows.filter(row=>!['not-reached','reading-ineligible','unsupported-frame'].includes(row.decision)).length;
    return {count,exactMatch:count?100*sum('em')/count:null,f1:count?100*sum('f1')/count:null,
        passageVerified:countRate(sum('verified')),wrongVerified:countRate(wrong),
        contextExamined:countRate(count-(reasons['not-reached']??0)),contextualOpportunities:countRate(opportunities),
        contextualProposals:countRate(sum('proposed')),contextualVerified:countRate(sum('contextual')),
        contextualVerificationAbstentions:countRate(sum('verificationAbstention')),
        contextualWrong:countRate(rows.filter(row=>row.contextual && row.em===0).length),
        withoutVerifiedSpan:countRate(count-sum('verified')),failureCount:sum('failed'),reasons};
}
function paired(off,on,selected,include) {
    const pairs = [...off.entries()].map(([key,row])=>[row,on.get(key)]).filter(([left,right])=>include(left,right));
    const shift = (field,direction)=>pairs.filter(([a,b])=>direction*(b[field]-a[field])>1e-12).length;
    const samePrior = ([a,b])=>{
        if (a.turn<=1) return false;
        const prevKey = a.sample+'/'+(a.turn-1), left = off.get(prevKey), right = on.get(prevKey);
        const references = selected[a.sample].turns[a.turn-2].references.filter(answer=>!isNoAnswer(answer));
        const counts = new Map();
        for (const answer of references.map(normalize)) counts.set(answer,(counts.get(answer)??0)+1);
        const agreed = [...counts].find(([,frequency])=>frequency>references.length/2)?.[0];
        return Boolean(agreed && left.verified && right.verified && left.normalized===sha(agreed) && right.normalized===sha(agreed));
    };
    return {disabled:summarize(pairs.map(([row])=>row)),enabled:summarize(pairs.map(([,row])=>row)),
        unanimousNegative: pairs.filter(([row])=>row.negative).length,
        sameVerifiedMajorityPrior:pairs.filter(samePrior).length,
        changedVisible:pairs.filter(([a,b])=>a.visible!==b.visible).length,
        verifiedContextExactGains:pairs.filter(([a,b])=>b.contextual && b.em-a.em>1e-12).length,
        exactGains:shift('em',1),exactRegressions:shift('em',-1),f1Gains:shift('f1',1),f1Regressions:shift('f1',-1),
        newlyVerified:pairs.filter(([a,b])=>!a.verified && b.verified).length,
        lostVerification:pairs.filter(([a,b])=>a.verified && !b.verified).length,
        verifiedMajorityPriorEnabled:summarize(pairs.filter(samePrior).map(([,row])=>row))};
}
async function benchmark() {
    const {values} = parseArgs({options:{suite:{type:'string'},source:{type:'string'},output:{type:'string'},jobs:{type:'string'}}});
    const config = configurations[values.suite];
    const jobs = Number(values.jobs??6);
    if (!config || !values.output || !Number.isSafeInteger(jobs) || jobs<1 || jobs>8)
        throw Error('Use --suite quac|coqa --output report.json [--source dataset.json] [--jobs 6]');
    const root = fileURLToPath(new URL('../../',import.meta.url));
    if (execFileSync('git',['diff','--name-only',release,'--','docs','scripts/node-pipeline.mjs'],{cwd:root,encoding:'utf8'}).trim())
        throw Error('Host files differ from the frozen release');
    const bytes = values.source?await readFile(values.source):await fetch(config.url).then(async response=>{
        if (!response.ok) throw Error('Benchmark download failed: '+response.status);
        return Buffer.from(await response.arrayBuffer());
    });
    if (sha(bytes)!==config.dataset) throw Error('Unexpected benchmark snapshot');
    const selected = config.select(JSON.parse(bytes).data), panel = fingerprint(selected);
    if (panel.sampleSha256!==config.sample || panel.conversations!==16 || panel.turns!==config.turns)
        throw Error('Unexpected cohort');
    const inputs = selected.map((row,sample)=>({sample,story:row.story,questions:row.turns.map(turn=>turn.text)}));
    const off = new Map(), on = new Map(), started = performance.now();
    await Promise.all(Array.from({length:jobs},(_,job)=>new Promise((accept,reject)=>{
        const runner = new Worker(new URL(import.meta.url),{workerData:inputs.filter((_,index)=>index%jobs===job)});
        runner.on('message',output=>{
            try {
                const {sample,turn,enabled,answer,...info} = output;
                const key = sample+'/'+turn, arm = enabled?on:off;
                const scoring = selected[sample]?.turns[turn-1];
                if (!scoring || arm.has(key)) throw Error('Invalid worker outcome');
                const negative = values.suite==='quac' && scoring.references.every(isNoAnswer);
                const rates = values.suite==='coqa'?score(answer,scoring.references):negative
                    ? {em:Number(!info.verified),f1:Number(!info.verified)}
                    : score(info.verified?answer:'',scoring.references.filter(ref=>!isNoAnswer(ref)));
                arm.set(key,{sample,turn,...info,...rates,negative,visible:sha(answer),normalized:sha(normalize(answer))});
            } catch (error) {reject(error);}
        });
        runner.once('error',reject);
        runner.once('exit',code=>code===0?accept():reject(Error('Worker exit '+code)));
    })));
    if (off.size!==panel.turns || on.size!==panel.turns) throw Error('Incomplete paired run');
    const domains = {};
    for (const row of selected) domains[row.domain] = (domains[row.domain]??0)+1;
    const namedDistractors = selected.filter(row=>new Set(row.story.match(/\p{Lu}[\p{Ll}\p{M}]+(?: \p{Lu}[\p{Ll}\p{M}]+)+/gu)).size>=2).length;
    const metrics = include=>paired(off,on,selected,include);
    const report = {suite:values.suite,release,...panel,datasetSha256:config.dataset,domains,namedDistractors,
        node:process.version,jobs,hostManifestSha256:sha(await readFile(new URL('../../docs/build/manifest.mjs',import.meta.url))),
        elapsedSeconds:Math.round((performance.now()-started)/100)/10,
        first:metrics(row=>row.turn===1),later:metrics(row=>row.turn>1),all:metrics(()=>true)};
    const rendered = JSON.stringify(report,null,2)+'\n';
    await writeFile(values.output,rendered);
    process.stdout.write(rendered);
}
if (isMainThread) await benchmark();
else await worker();
