"""Recount the registered mixed comparison from immutable developer traces."""
import json,hashlib,random
from pathlib import Path
base=Path(__file__).resolve().parents[2]/'results/context/mixed-v1'
hashfile=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
read=lambda f:json.loads(f.read_text())
lines=lambda f:[json.loads(s) for s in f.read_text().splitlines()]
report={}
table=[]
for mode in ('wireVSS','toolVSS'):
    for arm in (('masked-copied','mixed-copied','mixed-relative','mixed-split') if mode=='wireVSS' else ('masked-sum','mixed-sum')):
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
        ci=[round(diffs[int((len(diffs)-1)*p)],2) for p in (.025,.975)] if diffs else None
        session={}
        for initial in ('blank','optimism'):
            path=base/'session'/(name+'-'+initial+'.jsonl')
            meta,opening,node,colour=lines(path)
            assert meta['weights']==weights and bool(meta['uncreditedQuestion'])==(initial=='optimism')
            session[initial]=dict(trace=hashfile(path),firstObservations=opening.get('scores',0),
                                  nodeAdded='Orchard' in node['nodes'],lastStatus=colour['status'],
                                  endObservations=colour.get('scores',0))
        report[name]=dict(session=session,weights=weights,profile=s['prefixes'],shortPairs=q['summary'],continuity=continuity,
                          interval=ci,emptySamples=10000-len(diffs),visitors=s['results'],
                          controls=hashfile(base/'continuity'/(name+'.jsonl')))
        table.append('| ['+name+'](visitors/'+name+'.jsonl) | '+' | '.join(prefix)+' | '+
            ' | '.join(str(v) for v in [result['majorityCorrectScored'],result['noEstimate'],result['blocked'],
            q['summary']['directionCorrect'],continuity['draw']['ok'],continuity['facts']['ok']])+' |')
(base/'report.json').write_text(json.dumps(report,indent=2)+'\n')
first="""# Mixed context comparison

Development inputs seen during earlier diagnostics. This pilot applies an operation loss mask to uncertain observation boundaries. The masked controls use 510 personal replies. The mixed candidates add 88 turns from five completed mixed conversations, with the same 4,035 base turns. Each model learned from frozen lexical features in five passes. The 72 output classes include stop. See [training](https://github.com/ml-circuits-research/wireVM-webmeet/blob/db33f58/tools/simulation/mixed.py). Jobs gpu-4123d26ebc9b and gpu-4d09669acb24 trained wireVSS and toolVSS respectively. Jobs gpu-26ce79c968f0 and gpu-65594d74bd8b ran the development suites. Job gpu-3dea15cba30a ran the separate [session interruption probe](session/) with the original messages and an unchanged demo session module.

Each visitor column reports cumulative correct directions / estimates on the intended axis. The denominator for coverage is 108, 216, 324 and 540 scheduled replies, respectively. Majority is the number right on the same final scored subset. The final columns use the [32 paired short answers](questions/) and [effect-based continuity controls](continuity/). Stored facts are distinct from general knowledge. Follow-up questions use a controlled schedule. The model must request a follow-up to continue.

| Policy | 1 | 2 | 3 | 5 | Majority | Missing | Blocked | Short / 32 | Drawing / 32 | Stored / 141 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|"""
more=["", "## Does the interview continue?", "",
      "| Policy | Asked | Missing follow-up | Rejected | Extra scores | Reached five | Finished five |", "|---|---:|---:|---:|---:|---:|---:|"]
for name,v in report.items():
    last=v['profile'][-1]
    e=last['process']
    more.append('| '+name+' | '+' | '.join(map(str,[e['asked'],e['missingFollowUp'],e['rejections'],last['reply']['extraScores'],last['reached'],last['completed']]))+' |')
last="""[Raw summary](report.json) records hashes and all prefixes. The interval uses the 2.5th and 97.5th percentiles of 10,000 visitor-level bootstrap samples, seed 731, for the paired accuracy difference against the majority on scored replies. A missing interval means no supported comparison. Failure to continue removes later replies from the accuracy denominator. Extra scores have no direction label on that reply and are not counted as successes. The independent session probe records board labels and calls but cannot establish a colour from a status alone. Repeated calls and refusals are kept. This is a training diagnostic on visible data, with one seed."""
(base/'README.md').write_text(first+'\n'+'\n'.join(table+more)+'\n\n'+last+'\n')
print('\n'.join(table+more))
