"""Post-hoc paired comparison of executed scores with and without carried state."""
import json
from collections import Counter
from hashlib import sha256
from pathlib import Path
import sys

base = Path(__file__).resolve().parents[2]
root = base/'results/context'
out = root/'isolated26'
digest = lambda p:sha256(p.read_bytes()).hexdigest()
rows = lambda p:map(json.loads,p.read_bytes().splitlines())
verified = base/'cases/context/verification/confirmed.jsonl'
refs = {(x['visitor'],x['turn']):x for x in rows(verified)}
assert len(refs)==540
jobs=json.loads((out/'jobs.json').read_bytes())
report=dict(split='development',verified=digest(verified),runs={})
table=['# What happens to the same reply after other questions?', '',
       '[Protocol](../../../scripts/context/isolated26.md) · [Paired counts and hashes](report.json) · [Jobs](jobs.json). '
       'Visible development. Both inputs include the actual current bank question, identical rVSS syntax and '
       'the same options for the next question. Fresh starts over for each answer. Carried uses the recorded '
       'state, including past mistakes and blocked turns. Each policy must choose and execute the entire program. '
       'The first 108 calls and statuses per policy are checked for identity. '
       'Right counts use all 497 confirmed answers, with more than 20 decisions treated as a miss. '
       'Both signed restricts the comparison to the cases where both runs actually produced a direction. '
       'A change could arise from any earlier state or a different turn address.','',
       '| Policy | Turn | Confirmed | Fresh right | Carried right | Both right | Fresh only | Carried only | Blocked | Both signed | Fresh right there | Carried right there |',
       '|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|']


def direction(turn, axis):
    if turn['status']!='committed' or turn['decisions']>20:
        return None
    scores=[o['score'] for o in turn['observations'] if o['axis']==axis]
    assert len(scores)<=1
    if not scores or scores[0]==3:
        return None
    return 1 if scores[0]>3 else -1


for name in sorted(jobs):
    arm=name.split('-')[1]
    parent=root/('refit-100' if arm=='refit100' else 'gain-100')/'visitors'
    old=parent/(name+'.jsonl')
    new=out/(name+'.jsonl')
    meta=json.loads((parent/(name+'.summary.json')).read_bytes())
    assert digest(old)==meta['results']
    original={(v['id'],t['turn']):t for v in rows(old) for t in v['turns']}
    fresh={(r['id'],r['turn']):r for r in rows(new)}
    assert len(list(rows(new)))==540 and original.keys()==fresh.keys()==refs.keys()
    counts={i:Counter() for i in ['all',1,2,3,4,5]}
    for key,a in original.items():
        b=fresh[key]
        ref=refs[key]
        assert a['input']==b['input']==ref['input']
        assert a['expected']['question']==b['question']
        assert a['expected']['axis']==ref['axis']
        assert b['weights']==meta['weights']
        if key[1]==1:
            assert all(a[field]==b[field] for field in ['status','calls','decisions']),key
        if ref['result']!='confirmed':
            continue
        x,y=direction(b,ref['axis']),direction(a,ref['axis'])
        right=ref['author']
        assert right==a['expected']['direction'] and right in [-1,1]
        for group in ['all',key[1]]:
            c=counts[group]
            c['total']+=1
            c['fresh']+=x==right
            c['carried']+=y==right
            c['both']+=x==right and y==right
            c['freshOnly']+=x==right and y!=right
            c['carriedOnly']+=y==right and x!=right
            c['blocked']+=a['status']=='blocked'
            for r,s,label in [(a,y,'carried'),(b,x,'fresh')]:
                c[label+'.over20']+=r['decisions']>20
                c[label+'.rejected']+=r['status']=='rejected'
                c[label+'.opposite']+=s==-right
                c[label+'.unsigned']+=s is None
            if x and y:
                c['signed']+=1
                c['signedFresh']+=x==right
                c['signedCarried']+=y==right
    assert counts['all']['total']==497
    report['runs'][name]=dict(original=digest(old),fresh=digest(new),jobs=jobs[name],counts=counts)
    for k,c in counts.items():
        fields=['total','fresh','carried','both','freshOnly','carriedOnly','blocked','signed','signedFresh','signedCarried']
        table.append(f'| [{name}]({new.name}) [carried](../../context/{old.relative_to(root)}) | {k} | '+
                     ' | '.join(str(c[x]) for x in fields)+' |')
for filename,text in [('README.md','\n'.join(table)),('report.json',json.dumps(report,indent=2))]:
    if '--check' in sys.argv:
        assert (out/filename).read_text()==text+'\n'
    else:
        with (out/filename).open('x') as f:
            f.write(text+'\n')
