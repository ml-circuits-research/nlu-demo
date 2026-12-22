"""Read-only recount of the three training conditions and the masked control."""
from collections import Counter
import hashlib,json,random
from pathlib import Path
import sys
root=Path(__file__).resolve().parents[2]/'results/context'
target=root/'consensus-v1'
read=lambda p:json.loads(p.read_bytes())
lines=lambda p:[json.loads(l) for l in p.read_bytes().splitlines()]
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()

def bootstrap(pairs):
    # Resample visitors, retaining omissions and blocked replies in the pair.
    rng=random.Random(731)
    def per(rows):
        n=sum(x for x,y in rows)
        return 100*sum(y for x,y in rows)/n if n else None
    values=[per(rng.choices(pairs,k=len(pairs))) for _ in range(10000)]
    ok=sorted(x for x in values if x is not None)
    return dict(differencePP=per(pairs),missing=10000-len(ok),
                interval=[ok[int((len(ok)-1)*p)] for p in (.025,.975)] if ok else None)

def recount(folder,name,reference):
    path=root/folder
    raw=path/'visitors'/(name+'.jsonl')
    cases=lines(raw)
    info=read(raw.with_suffix('.summary.json'))
    assert len(cases)==108 and sha(raw)==info['results'] and info['split']=='development'
    if reference is None:reference=cases
    q=read(path/'questions'/(name+'.json'))
    assert q['weights']==info['weights']
    effect=lines(path/'continuity'/(name+'.jsonl'))
    assert all(t['weightsSha256']==info['weights'] for t in effect)
    assert Counter(r['group'] for r in effect)=={'draw':32,'facts':141}
    continuity=dict(Counter(r['group'] for r in effect if r['ok']))
    final=info['prefixes'][-1]
    process=final['process']
    paired=[]
    for r,base in zip(cases,reference,strict=True):
        assert r['id']==base['id'] and len(r['turns'])==5
        turns=list(zip(r['turns'],base['turns'],strict=True))
        assert all(t['input']==s['input'] and t['expected']==s['expected'] for t,s in turns)
        def correct(t):
            return int(t['score'] is not None and (t['score']-3)*t['expected']['direction']>0)
        scored=[t for t,_ in turns if t['score'] is not None]
        shared=[(t,s) for t,s in turns if t['score'] is not None and s['score'] is not None]
        paired.append(dict(scored=len(scored),correct=sum(map(correct,scored)),
                           majority=sum(t['majority']==t['expected']['direction'] for t in scored),
                           jointlyScored=len(shared),changeOnShared=sum(correct(t)-correct(s) for t,s in shared),
                           changeOnAll=sum(correct(t)-correct(s) for t,s in turns)))
    for k,field in [('scored','scored'),('correct','correct'),('majority','majorityCorrectScored')]:
        assert sum(v[k] for v in paired)==final['reply'][field]
    pairs=dict(majorityOnSame=bootstrap([(r['scored'],r['correct']-r['majority']) for r in paired]),
               differenceOnShared=bootstrap([(r['jointlyScored'],r['changeOnShared']) for r in paired]),
               differenceOnScheduled=bootstrap([(5,r['changeOnAll']) for r in paired]),
               shared=sum(r['jointlyScored'] for r in paired))
    result=dict(folder=folder,weights=info['weights'],cases=info['results'],profile=info['prefixes'],
                pairs=pairs,shortAnswers=q['summary'],continuity=continuity)
    return result,reference

def main(verify):
    results={}
    headings=['| Policy | After 1 | After 2 | After 3 | After 5 | Majority | Missing | Blocked | Extra | Follow-ups | Finished | Short / 32 | Draw / 32 | Stored / 141 |',
              '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|']
    table=[]
    for mode,variant in [('wireVSS','copied'),('toolVSS','sum')]:
        base=None
        for folder,key in [('lexical-v1','frozen'),('mixed-v1','masked-'+variant),
                           ('consensus-v1','agreed-'+variant),('consensus-v1','target-'+variant),('consensus-v1','complete-'+variant)]:
            name=mode+'-'+key
            a,base=recount(folder,name,base)
            results[name]=a
            final=a['profile'][-1]
            r=final['reply']
            assert r['scheduled']==r['scored']+r['noEstimate']+r['blocked']==540
            display=[str(p['reply']['correct'])+'/'+str(p['reply']['scored']) for p in a['profile']]
            values=[*display,r['majorityCorrectScored'],r['noEstimate'],r['blocked'],r['extraScores'],
                   final['process']['asked'],final['completed'],a['shortAnswers']['directionCorrect'],
                   a['continuity'].get('draw',0),a['continuity'].get('facts',0)]
            table.append('| ['+name+'](../'+folder+'/visitors/'+name+'.jsonl) | '+' | '.join(map(str,values))+' |')
    before="""# Training on reannotated conversations

Each strategy uses one joint policy with frozen lexical features. The controls use original labels with the previous loss (frozen) and the masked boundary loss (masked). The three new fits use the same [replayed training trajectories](https://github.com/ml-circuits-research/sop-llm-dataset/tree/main/datasets/common/simulation/batches/consensus-v1). Agreed trains on all confirmed observations, masking only uncertain boundaries. Target trains on the summed probability of continuing observations or taking the recorded next step at uncertain boundaries. Complete learns from fully confirmed turns alone and keeps the earlier executed history. Each fit also rehearses the same 4,035 historical turns.

Development only, same 108 visible visitors, same released readings and scheduled bank. An initial question is supplied free. The model must choose to ask again. The first four result columns show correct directions / attempted estimates on the requested dimension out of 108, 216, 324 and 540 possible. Majority uses the same final attempted subset. Extra observations outside that dimension have no independent label here. They count neither as successes nor as known errors. Follow-ups counts actual questions. Finished counts complete interviews. Stored facts are distinct from general knowledge.
"""
    after="""[Full recount](report.json) includes all prefixes, pointer and transaction failures, hashes and matched differences in percentage points. For each policy, the baseline is frozen from the same model family. Differences on jointly scored replies omit missing estimates. Differences on scheduled replies measure change in the count of correct estimates per 100 opportunities. Each interval uses the 2.5th and 97.5th percentiles of 10,000 paired resamples by visitor with seed 731. Empty comparisons are reported separately. Selection of easier replies can increase apparent accuracy with worse coverage. All fits use a single seed and none of these observations is independent of development."""
    body=before+'\n'+'\n'.join(headings+table)+'\n\n'+after+'\n'
    for key,text in [('README.md',body),('report.json',json.dumps(results,indent=2)+'\n')]:
        path=target/key
        if verify:assert path.read_text()==text
        else:
            with path.open('x') as f:f.write(text)
    print('\n'.join(table))
if __name__=='__main__':main('--check' in sys.argv)
