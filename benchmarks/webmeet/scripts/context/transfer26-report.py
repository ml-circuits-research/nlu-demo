"""Recount the fixed transfer ladder. Join the labels after all predictions."""
from collections import Counter
import json
import sys
from tabledata import base, results, digest, sha

cases = base/'cases/context/transfer26'
folder = results/'transfer26'
read = lambda p: list(map(json.loads,p.read_bytes().splitlines()))
check = '--check' in sys.argv
inputs = {}


def rows(p):
    inputs[str(p.relative_to(base))] = digest(p.read_bytes())
    return read(p)


def save(name, text):
    if check:
        assert (folder/name).read_text() == text
    else:
        with (folder/name).open('x') as f:
            f.write(text)


intended = {}
for part in 'abc':
    for spec, r in zip(rows(cases/(part+'.plan.jsonl')), rows(cases/(part+'.jsonl')), strict=True):
        assert spec['axis']==r['axis'] and spec['visitor']==r['visitor']
        intended[sha(r['reply'])]=spec['direction']
assert Counter(intended.values())=={1:54,-1:54,0:108}
order = rows(cases/'order.jsonl')
assert digest((cases/'order.jsonl').read_bytes())=='a24933dea7ee30024015e8904a6467fee196682eb9c01ee95c44613f44e21960'
sol = rows(cases/'sol/scores.jsonl')
opus = {r['i']:r for block in rows(cases/'opus/results.jsonl') for r in block.get('rows',[])}
probes = rows(folder/'probes.jsonl')
params=json.loads((folder/'fit.json').read_bytes())
assert params['order']==digest((cases/'order.jsonl').read_bytes()) and params['trainingRows']==3029
syntax = {r['input']:r for k in [0,1] for r in rows(cases/f'syntax-{k}-of-2.jsonl')}
assert len(syntax)==216
policies = {}
for name in ['toolVSS-refit100-sum','wireVSS-refit100-copied']:
    records=rows(folder/(name+'.jsonl'))
    assert len(records)==216
    policies[name]={r['input']:r for r in records}
    assert set(policies[name])==set(intended)
    assert all(r['weights']==params[r['mode']+'Archive'] and r['split']=='development' for r in records)

joined=[]
for i,(q,s,p) in enumerate(zip(order,sol,probes,strict=True)):
    k=q['input']
    assert q['key']==s['key'] and s['i']==i and p['input']==k
    a=b=None
    if 'scores' in s and s['scores'] is not None:
        score=next((x[1] for x in s['scores'] if x[0]==q['axis']),3)
        a=0 if score is None else (score>3)-(score<3)
    if i in opus:
        assert opus[i]['key']==q['key'] and opus[i]['directions'][0][0]==q['axis']
        b=opus[i]['directions'][0][1] or 0
    predictions={name:(None if value is None else (1 if value>0 else -1))
                 for name,value in p.items() if name not in ('input','threeWay')}
    predictions['threeWay']=None if p['threeWay'] is None else max(range(3),key=p['threeWay'].__getitem__)-1
    errors={}
    for name,logs in policies.items():
        r=logs[k]
        assert [r['axis'],r['visitor']]==[q['axis'],q['visitor']]
        assert r['syntax']==(sha(syntax[k]['syntax']) if syntax[k]['syntax'] else None)
        obs=[o['score'] for o in r['observations'] if o['axis']==q['axis']]
        assert len(obs)<=1
        reason=('over20' if (r['decisions'] or 0)>20 else
                r['error']['stage'] if r['error'] else
                'missing' if not obs else 'neutral' if obs==[3] else None)
        if reason:
            errors[name]=reason
        predictions[name]=None if reason else (1 if obs[0]>3 else -1)
    joined.append(dict(**q,intended=intended[k],sol=a,opus=b,confirmed=a==b==intended[k],
                       predictions=predictions,errors=errors))

def percent(n,d):
    return f'{n*100/d:.1f}%' if d else '—'


def count(records,name):
    c=Counter()
    for r in records:
        y=r['intended']
        guess=r['predictions'][name]
        if name in r['errors']:
            c['error.'+r['errors'][name]]+=1
        if y:
            c['directional']+=1
            c['correct' if y==guess else 'opposite' if guess else 'miss']+=1
        else:
            c['empty']+=1
            c['unsupported']+=bool(guess)
    return c

report=dict(inputs=inputs,panels={})
names=['words','ids','toolVSSPooled','toolVSSStandardized','toolVSS-refit100-sum',
       'wireVSSPooled','wireVSSStandardized','wireVSS-refit100-copied','threeWay']
table=['# Transfer to new development visitors','',
       'Three Codex authors wrote 18 independent alternatives per fictional visitor. '
       'The 12 visitors are new. The 54 bank questions are familiar. '
       '[Assignment and protocol](../../../cases/context/transfer26) · [Paired rows](paired.jsonl) · '
       '[Hashes and errors](report.json) · [Fit details](fit.json) · [Probe logits](probes.jsonl).','',
       'The first four probes and both pooled wireVSS probes always choose a sign on readable answers. '
       'They have no abstention mechanism. They are independent logistic readers of the indicated representation. '
       'Only the two refit100 rows execute actions. Both see a real bank question in an empty world. '
       'The final three-way control has separate training on the table evidence and may abstain. '
       'Unsupported means a direction was assigned to an open answer. '
       'The two right shares use all directional answers and only the ones given a direction, respectively.','']
for subset in ['intended','confirmed']:
    panel = [r for r in joined if subset=='intended' or r['confirmed']]
    table += [f'## {subset.title()} · {len(panel)} answers','',
              '| Input or executed model | Directional | Right | Opposite | Miss | Right / all | Right / signed | Signed on evidence | Open | Unsupported | Signed on open |',
              '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|']
    report['panels'][subset]={}
    for name in names:
        c=count(panel,name)
        report['panels'][subset][name]=dict(all=c,byAuthor={part:count([r for r in panel if r['visitor'][-2]==part],name) for part in 'abc'})
        signed=c['correct']+c['opposite']
        label=f'[{name}]({name}.jsonl)' if name in policies else name
        fields=[c['directional'],c['correct'],c['opposite'],c['miss'],percent(c['correct'],c['directional']),
                percent(c['correct'],signed),percent(signed,c['directional']),c['empty'],c['unsupported'],percent(c['unsupported'],c['empty'])]
        table.append('| '+label+' | '+' | '.join(map(str,fields))+' |')
    table.append('')
table+=['## Limits','',
        'Confirmation requires both independent rereadings and author intent to agree, including absence of a direction. '
        'Readers receive the anonymous question and reply only. One reader family also wrote the old training tables. '
        'The new three-way probe uses all training visitors while the [earlier grouped check](../grouped-abstention) '
        'used 94–98 per fit and scored on other visitors by the training author. The new answers have a different '
        'author, length mix and situation. The comparison cannot isolate any one of these factors. '
        'None of these results measures a full conversation or a hidden human profile.']
save('paired.jsonl',''.join(json.dumps(row)+'\n' for row in joined))
save('report.json',json.dumps(report,indent=2,sort_keys=True)+'\n')
save('README.md','\n'.join(table)+'\n')
