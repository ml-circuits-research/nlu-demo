"""One archive hash per row. Recount the visible end state and join the effect checks."""
from collections import Counter
from hashlib import sha256
import json
from pathlib import Path
import sys

base = Path(__file__).resolve().parents[2]
root = base/'results/context'
dest = root/'joint-100'
load = lambda p:json.loads(p.read_bytes())
sha = lambda p:sha256(p.read_bytes()).hexdigest()
rows = lambda p:map(json.loads,p.read_bytes().splitlines())
ref = base/'cases/context/verification/confirmed.jsonl'
labels = {(r['visitor'],r['turn']):r for r in rows(ref)}
jobs = {
    'interleaved':('interleaved-v1','gpu-9986d7f67c91','gpu-739742080329','gpu-bdf237e799fe'),
    'gain100':('gain-100','gpu-c806f0825ed0','gpu-6f69f48c69d6','gpu-874c0211ebf8'),
    'wide16':('role-fit-v1','gpu-81369a63718e','gpu-ab9f75255f54','gpu-21b5b2cdc14e'),
    'joint100':('joint-100','gpu-b030f85dbfbf','gpu-56f31a7787c6','gpu-eccda558b9d6')
}
table=['# Same weights across the three capabilities','',
       'Each row uses one VSS archive, verified by SHA-256 across the logs. The model decides the operations, '
       'arguments and stopping. All tests here are visible development. They use separate panels. '
       'The rows do not measure a person’s overall experience.','',
       '| Archive | Right / 497 | Opposite / 497 | Right at end / 497 | All five right / 67 | Diagram / 300 | Knowledge / 215 | Knowledge while asking / 215 |',
       '|---|---:|---:|---:|---:|---:|---:|---:|']
details = dict(reference=sha(ref),policies={})
for mode,suffix in [('toolVSS','sum'),('wireVSS','copied')]:
    for arm,(family,t,w,k) in jobs.items():
        name=f'{mode}-{arm}-{suffix}'
        d=root/family
        file=d/'visitors'/(name+'.jsonl')
        stop=load(root/'stopping'/(family+'.json'))[name]
        assert sha(file)==stop['sha']
        archive=base.parents[2]/'wireVM-webmeet/models'/mode/'weights/candidates'/family/(name+'.zip')
        model=sha(archive)
        assert model==stop['weights']
        c=Counter()
        seen=set()
        for v in rows(file):
            perfect=known=0
            for item in v['turns']:
                key=v['id'],item['turn']
                assert key not in seen
                seen.add(key)
                r=labels[key]
                assert r['input']==item['input'] and r['axis']==item['expected']['axis']
                if r['result']!='confirmed':
                    continue
                known+=1
                if item['status']!='committed' or item['decisions']>20:
                    continue
                immediate=(item['score'] or 3)-3
                final=v['turns'][-1]['axes'].get(r['axis'],3)-3
                c['right']+=immediate*r['author']>0
                c['opposite']+=immediate*r['author']<0
                c['final']+=final*r['author']>0
                perfect+=final*r['author']>0
            c['verified']+=known
            c['fiveVerified']+=known==5
            c['perfect']+=perfect==5
        assert seen==set(labels) and c['verified']==497 and c['fiveVerified']==67
        assert all(c[key]==stop['counts'][key] for key in ('right','opposite'))
        board=root/'clutter/joint-v1'/(name+'.jsonl')
        meta=load(board.with_suffix('.json'))
        assert model==meta['candidate']['weights'] and sha(board)==meta['candidate']['sha256']
        cases=list(rows(board))
        assert len(cases)==300 and all(x['weights']==model for x in cases)
        c['board']=sum(x['pass'] for x in cases)
        assert c['board']==meta['panels']['all']['exact']
        evidence=load(d/'knowledge'/(name+'.json'))
        sources=dict(profile=sha(file),diagram=sha(board))
        for fixture in ['blank','optimism']:
            path=d/'knowledge'/(name+'-'+fixture+'.jsonl')
            info=evidence[str(path.relative_to(base.parents[1]))]
            assert info['weights']==model and sha(path)==info['sha256']
            info=info['groups']['single']
            assert info['turns']==info['sourceChecked']==215
            c[fixture]=info['withEvidence']
            sources[fixture]=sha(path)
        timing=None
        if mode=='wireVSS':
            reuse='reuse' if arm=='interleaved' else 'default'
            path=root/'latency'/(name+'-'+reuse+'.json')
            raw=load(path)
            assert raw['weights']==model and sha(path.with_suffix('.jsonl'))==raw['sha256']
            timing=dict(file=path.name,job=raw['job'],turns=[raw['timings'][i] for i in [0,4,9]])
        details['policies'][name]=dict(family=family,weights=model,sources=sources,counts=c,timing=timing,
            jobs=dict(profile=t if mode=='toolVSS' else w,knowledge=k,diagram=meta['job']))
        table.append(f"| [{name}](../{family}/visitors/{name}.jsonl) | {c['right']} | {c['opposite']} | "
                     f"{c['final']} | {c['perfect']} | [{c['board']}](../clutter/joint-v1/{board.name}) | "
                     f"[{c['blank']}](../{family}/knowledge/{name}-blank.jsonl) | "
                     f"[{c['optimism']}](../{family}/knowledge/{name}-optimism.jsonl) |")
table+=['','The 108 fictional interviews have five scheduled questions. Of 540 answers, 497 have a direction '
        'confirmed by the author and two readers. Only 67 visitors have all five confirmed. A failed answer or '
        'more than 20 decisions earns no credit. Final reads the actual profile after five slots. These counts '
        'cover the requested axis only. Each diagram starts with six nodes. Knowledge scores exact answers '
        'with evidence, on an empty world or with the same open profile question. '
        '[Mixed dialogues](knowledge/README.md) and [returning after a drawing](interruptions/matched.md) are separate.',
        '', '## Time per wireVSS reply','',
        'Median seconds on 20 fictional training visitors with actual bank questions. Attempts in parentheses. '
        'Concurrent work and different survivors affect these times. All runs use exact prefix reuse.','',
        '| Archive | First | Fifth | Tenth |','|---|---:|---:|---:|']
for name,result in details['policies'].items():
    timer=result['timing']
    if timer:
        times=' | '.join(f"{r['medianMs']/1000:.2f} ({r['attempts']})" for r in timer['turns'])
        table.append(f"| [{name}](../latency/{timer['file']}) | {times} |")
table+=['','[Run identifiers, source hashes and counts](same-weights.json). '
        'The development cases helped motivate both projections. These are conditional comparisons on visible '
        'cases. Independent tests are required before recommending weights for the public demo.']
for ext,content in [('md','\n'.join(table)),('json',json.dumps(details,indent=2))]:
    target=dest/('same-weights.'+ext)
    if '--check' in sys.argv:
        assert target.read_text()==content+'\n'
    else:
        with target.open('x') as f:
            f.write(content+'\n')
