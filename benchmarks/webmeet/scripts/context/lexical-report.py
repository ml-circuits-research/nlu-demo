"""Recount the registered lexical comparison from immutable developer traces."""
import json,hashlib,random
from pathlib import Path
base=Path(__file__).resolve().parents[2]/'results/context/lexical-v1'
hashfile=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
read=lambda f:json.loads(f.read_text())
lines=lambda f:[json.loads(s) for s in f.read_text().splitlines()]
report={}
table=[]
for mode in ('wireVSS','toolVSS'):
    for arm in ('frozen','copy','categories'):
        name=mode+'-'+arm
        visitors=base/'visitors'/(name+'.jsonl')
        s=read(visitors.with_suffix('.summary.json'))
        assert hashfile(visitors)==s['results']
        cases=lines(visitors)
        assert len(cases)==108
        weights=s['weights']
        q=read(base/'questions'/(name+'.json'))
        assert q['weights']==weights
        effect=lines(base/'continuity'/(name+'.jsonl'))
        assert all(r['weightsSha256']==weights for r in effect)
        continuity={}
        for group,total in (('draw',32),('facts',141)):
            x=[r for r in effect if r['group']==group]
            assert len(x)==total
            continuity[group]=dict(total=total,ok=sum(t['ok'] for t in x),refusals=sum(t['refused'] for t in x))
        prefix=[]
        for item in s['prefixes']:
            k=item['k']
            result=item['reply']
            assert 108*k==result['blocked']+result['noEstimate']+result['scored']
            matched=[]
            for c in cases:
                scored=[t for t in c['turns'][:k] if t['score'] is not None]
                matched.append((len(scored),sum((t['score']-3)*t['expected']['direction']>0 for t in scored),
                                sum(t['majority']==t['expected']['direction'] for t in scored)))
            assert tuple(map(sum,zip(*matched)))==(result['scored'],result['correct'],result['majorityCorrectScored'])
            prefix.append(str(result['correct'])+'/'+str(result['scored']))
        rng=random.Random(731)
        diffs=[]
        for _ in range(10000):
            scored,model,prior=map(sum,zip(*rng.choices(matched,k=108)))
            if scored:diffs.append(100*(model-prior)/scored)
        diffs.sort()
        ci=[round(diffs[int((len(diffs)-1)*p)],2) for p in (.025,.975)]
        report[name]=dict(weights=weights,profile=s['prefixes'],shortPairs=q['summary'],continuity=continuity,
                          interval=ci,emptySamples=10000-len(diffs),visitors=s['results'],
                          controls=hashfile(base/'continuity'/(name+'.jsonl')))
        table.append('| ['+name+'](visitors/'+name+'.jsonl) | '+' | '.join(prefix)+' | '+
            ' | '.join(str(v) for v in [result['majorityCorrectScored'],result['noEstimate'],result['blocked'],
            q['summary']['directionCorrect'],continuity['draw']['ok'],continuity['facts']['ok']])+' |')
(base/'report.json').write_text(json.dumps(report,indent=2)+'\n')
first="""# Matched lexical comparison

Development data only. All cases were visible and used in earlier diagnostic runs. No threshold or winner is selected from this table. Training used the same 102 accepted visitors and 2,048 verified historical sessions, with a single decision policy and 71 operations. See [the recipe](https://github.com/ml-circuits-research/wireVM-webmeet/blob/68eb7ab/tools/simulation/lexical.md). Jobs gpu-85e07e0651bc and gpu-8f14e8d97e2e trained the archives. Jobs gpu-28b6884b34c2 and gpu-5c97668ec63d evaluated wireVSS and toolVSS respectively.

Each visitor column reports cumulative correct directions / estimates on the intended axis. The denominator for coverage is 108, 216, 324 and 540 scheduled replies, respectively. Majority is the number right on the same final scored subset. Missing estimates and blocked replies are distinct. The final columns use the [32 paired short answers](questions/) and [effect-based continuity controls](continuity/). Stored facts are distinct from general knowledge. Follow-up questions come from a controlled schedule, not free choice of topic.

| Policy | 1 | 2 | 3 | 5 | Majority | Missing | Blocked | Short / 32 | Drawing / 32 | Stored / 141 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|"""
last="""[Raw summary](report.json) contains weights, hashes, all prefixes and visitor-level percentile intervals for the paired difference in direction accuracy in percentage points. These are descriptive 2.5th and 97.5th percentiles over 10,000 whole-visitor resamples with seed 731. One training seed does not measure variation across fits. A high precision on a few observed directions can coexist with very low coverage. The [separate interruption diagnostic](../review-session/) illustrates why clean drawing controls are insufficient."""
(base/'README.md').write_text(first+'\n'+'\n'.join(table)+'\n\n'+last+'\n')
print('\n'.join(table))
