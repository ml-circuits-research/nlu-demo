"""Paired visible development counts by model family, with a conversation as the unit."""
from collections import Counter
from hashlib import sha256
import json
from pathlib import Path
import sys

mode,jobfile=sys.argv[1:3]
assert mode in ('toolVSS','wireVSS')
suffix='sum' if mode=='toolVSS' else 'copied'
repo=Path(__file__).resolve().parents[2]
folder=repo/'results/context'
dest=folder/'scale-flow'
dest.mkdir(exist_ok=True)
reference=repo/'cases/context/verification/confirmed.jsonl'
digest=lambda p:sha256(p.read_bytes()).hexdigest()
cases={(x['visitor'],x['turn']):x for x in map(json.loads,reference.read_bytes().splitlines())}
assert len(cases)==540
arms=[('tables-v1','tables8'),('tables-36','tables36'),('tables-v2','tables100'),
      ('interleaved-v1','interleaved'),('refit-v1','refit16'),('refit-36','refit36'),('refit-100','refit100'),
      ('gain-100','gain100'),('state-100','state100')]
jobs=json.loads(Path(jobfile).read_bytes())
assert set(jobs)=={k for _,k in arms}
data={'mode':mode,'annotations':digest(reference),'split':'development','candidates':{}}
text=['# Visible profile learning curves · '+mode,'',
      'Same 108 visitors and five scheduled replies each. Use only the 497 confirmed directions for direction '
      'counts. More than 20 decisions, a refusal or a missing answer fails that reply. The final direction uses '
      'the accumulated axis in the last recorded state. A blocked or rejected reply cannot earn credit at either '
      'time. Finished counts 5 accepted replies, independent of correctness. The number of fully verified '
      'visitors is shown separately. Perfect counts the visitors with all five confirmed answers right at the end. '
      'Questions were scheduled. The original annotations, trajectories and thresholds are unchanged.','',
      'Training tables change author prompts, coverage and update count. The refit series changes the number '
      'of approved score labels on an interleaved backbone. The two methods have different training objectives. '
      'These examples have been inspected. [Raw counts and job identifiers]('+mode+'.json).','',
      '| Arm | Finished / 108 | Right on reply | Opposite | Over 20 / 540 | Right at end | Opposite at end | Right lost | Perfect / fully verified |',
      '|---|---:|---:|---:|---:|---:|---:|---:|---:|']
for group,arm in arms:
    name=f'{mode}-{arm}-{suffix}'
    path=folder/group/'visitors'/(name+'.jsonl')
    info=json.loads(path.with_suffix('.summary.json').read_bytes())
    assert digest(path)==info['results'] and info['split']=='development'
    c=Counter()
    scored=[]
    seen=set()
    for v in map(json.loads,path.read_bytes().splitlines()):
        turns=v['turns']
        assert len(turns)==5
        c['finished']+=all(t['status']=='committed' for t in turns)
        record=[]
        for t in turns:
            k=(v['id'],t['turn'])
            assert k not in seen
            seen.add(k)
            r=cases[k]
            assert t['input']==r['input'] and t['expected']['axis']==r['axis']
            c['over20']+=t['decisions']>20
            if r['result']!='confirmed':
                continue
            c['verified']+=1
            ok=t['status']=='committed' and t['decisions']<=20
            def score(x):
                if not ok or x is None or x==3:return 'unscored'
                return 'right' if (x-3)*r['author']>0 else 'opposite'
            now=score(t['score'])
            final=score(turns[-1]['axes'].get(r['axis']))
            c[now]+=1
            c['final_'+final]+=1
            c['lost']+=now=='right' and final!='right'
            c['gained']+=now!='right' and final=='right'
            record.append([t['turn'],now,final])
        c['completeReference']+=len(record)==5
        c['perfect']+=len(record)==5 and all(x[2]=='right' for x in record)
        scored.append([v['id'],record])
    assert len(scored)==108 and seen==set(cases) and c['verified']==497
    assert c['right']-c['lost']+c['gained']==c['final_right']
    saved=folder/'stopping'/(group+'.json')
    if saved.exists():
        old=json.loads(saved.read_bytes())[name]['counts']
        for k in ('right','opposite','over20'):
            assert c[k]==old[k]
    data['candidates'][name]=dict(job=jobs[arm],log=str(path.relative_to(folder)),sha=digest(path),
                                  weights=info['weights'],counts=c,visitors=scored)
    fields=[str(c[k]) for k in ('finished','right','opposite','over20','final_right','final_opposite','lost')]
    text.append(f'| [{arm}](../{path.relative_to(folder)}) | '+' | '.join(fields)+f" | {c['perfect']} / {c['completeReference']} |")
for ext,payload in [('json',json.dumps(data,indent=2)+'\n'),('md','\n'.join(text)+'\n')]:
    p=dest/(mode+'.'+ext)
    if '--check' in sys.argv:assert p.read_text()==payload
    else:
        with p.open('x') as f:f.write(payload)
