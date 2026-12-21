"""Recount the historical comparison from decisions and strict effect grades. No inference."""
import json, gzip
from hashlib import sha256
from collections import Counter,defaultdict
from pathlib import Path

HERE=Path(__file__).resolve().parent
WEB=HERE.parents[1]
RESULTS=WEB/'results/continuity'
WIRE=HERE.parents[4]/'wireVM-webmeet'
def sha(path):
    return sha256(path.read_bytes()).hexdigest()

def count(folder,mode,part):
    path=RESULTS/folder/f'{part}-{mode}.jsonl.gz'
    seen=set()
    passed,total=Counter(),Counter()
    sessions=defaultdict(list)
    bindings=defaultdict(Counter)
    if part=='paired':
        panel={(r['key'],r['side']):r for r in map(json.loads,(WEB/'cases/continuity/paired.jsonl').read_text().splitlines())}
    def score(k,r):
        assert isinstance(r['ok'],bool) and r['decisions']>=1
        if folder!='before-fix':assert r['decisions']==len(r['inputs'])
        if r['ok']:assert 'error' not in r and r['decisions']==len(r['calls'])+1
        total[k]+=1
        passed[k]+=int(r['ok'])
    with gzip.open(path) as raw:
        for line in raw:
            r=json.loads(line)
            assert r['model']==manifest['active'][mode]['name']
            if part=='paired':
                group=r['session'],r['side']
                assert group not in seen and len(r['turns'])==12
                seen.add(group)
                assert r['ok']==all(t['ok'] for t in r['turns'])
                prefix=True
                for i,t in enumerate(r['turns']):
                    score('turns',t)
                    if prefix and i in (6,7):
                        # Inspect predicted arguments only after all prior effects matched.
                        case=panel[group]
                        def obj(key):return 'obj'+str(case['labels'].index(case[key])+1)
                        op,args=(('tool.draw-arrow',{'from':obj('a'),'to':obj('b')}) if i==6 else
                                 ('tool.draw-delete',{'target':obj('b')}))
                        if t['ok']:reason='correct'
                        elif t.get('error'):reason='rejected'
                        elif [c['type'] for c in t['calls']]!=[op]:reason='otherProgram'
                        elif t['calls'][0]['args']!=args:reason='wrongObject'
                        else:reason='otherEffect'
                        bindings[op][reason]+=1
                    prefix=prefix and t['ok']
                    passed[f'correctThrough{i+1}']+=int(prefix)
                    total[f'correctThrough{i+1}']+=1
                total['complete']+=1
                passed['complete']+=int(r['ok'])
                continue
            key=r['source'],r['session']
            assert r['turn']==len(sessions[key])
            sessions[key].append(r)
            if r.get('example')=='context':continue
            score(r['domain'],r)
            if part=='sol':score('prepared',r['prepared'])
    if part=='sol':
        assert len(sessions)==152 and sum(map(len,sessions.values()))==638
        assert total['sol']==515
    if part=='generated':assert total=={'draw':14959,'dialog':14013}
    if part=='paired':assert total['complete']==240
    if part=='supplements':assert total=={'identity':780,'implicit':180,'knowledge':339,'paired':93}
    return dict(**({'bindingAfterCorrectPrefix':bindings} if bindings else {}),file=str(path.relative_to(RESULTS)),sha256=sha(path),
        results={k:[passed[k],n] for k,n in total.items()})

manifest=json.loads((WIRE/'models/common/assets/manifest.json').read_bytes())
contract=json.loads((WIRE/'models/common/training/sources.json').read_bytes())['edition']
out={'contract':contract,'scorer':sha(WIRE/'history/experiments/compare/scoring.mjs'),
     'runtime':manifest['files']['runtime.zip'],'pairedCases':sha(WEB/'cases/continuity/paired.jsonl')}
assert out['pairedCases']=='1c649ed950560938edf59c13eff0b15e0d88a840006dc67c0b6bad7883d49db3'
for mode in ('toolVSS','wireVSS'):
    model=manifest['active'][mode]
    out[mode]=dict(name=model['name'],weights=manifest['files'][model['name']+'.zip'],
        before={p:count('before-fix',mode,p) for p in ('generated','sol')},
        restored={p:count('full-state',mode,p) for p in ('generated','sol','paired','supplements')})
    diff=RESULTS/'full-state'/f'first-differences-{mode}.json'
    for d in json.loads(diff.read_bytes()):
        assert d['paths']['published']==d['paths']['fixed']
        assert d['paths']['published']!=d['paths']['moved']
    out[mode]['firstDifferences']=sha(diff)
print(json.dumps(out,indent=2))
