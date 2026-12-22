"""Recount all four arms in matched order. No seed, question or checkpoint selection."""
from pathlib import Path
import sys,json
scripts=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(scripts/'order32'))
import summary
common=summary.common
dest=common.web/'results/context/balanced34'
audit=common.repo/'tests/lineage/simulation/balanced34'
direct=common.read(dest/'direct.json')
output=dict(runs={},deltas={})
t=['# New requests for naming and editing objects','',
   'The 300 development commands were visible throughout. Each starts from the same six-node board as in the earlier studies. The first and last cells include the cross-domain controls. A dash indicates an unmeasured control. [Locked comparison](https://github.com/ml-circuits-research/wireVM-webmeet/tree/main/tests/lineage/simulation/balanced34) · [Raw counts](summary.json) · [Per-command decisions](direct.json) · [pworker jobs](jobs.json)','',
   'Repeat resamples the earlier one-step training examples. Scene adds the new requests instead. Existing keeps the earlier argument weights. Expanded trains those weights with the additional requests. New node creation has no existing object argument. Its supervision affects the policy continuation.','']
for mode,ctx in [('toolVSS','sum'),('wireVSS','copied')]:
    p=mode+'-input1-'+ctx
    h=common.original[p]['sha256']
    ref=common.records(common.base/p,'diagram',300,h)
    prior=common.records(common.base/p,'interruptions',108,h)
    arms={}
    schedule={}
    backbones={}
    projections={}
    t+=['## '+mode,'']+common.table(['Model','Board / 300','Single / 250','Two edits / 50','Rename / 50','Arrow / 50','Unwanted creation / 300','Knowledge / 215','Mixed / 31','Return and board / 108'])
    for cell in ('repeat-existing','repeat-expanded','scene-existing','scene-expanded'):
        arm,pointer=cell.split('-')
        arms[cell]=[]
        controls=cell in ('repeat-existing','scene-expanded')
        for seed in common.seeds:
            name=f'{mode}-balanced34-{cell}-{seed}'
            folder=dest/name
            meta=common.read(audit/(name+'.json'))
            parent=common.read(audit/(meta['source']+'.json'))
            params=meta['params']
            assert meta['mode']==mode and params['seed']==seed and params['corpus']==arm
            assert params['pointer']==pointer and params['continued']==parent['sha256']
            assert params['source']==h and params['projection']=='linked'
            assert backbones.setdefault((arm,seed),meta['unchanged'])==meta['unchanged']
            assert projections.setdefault(pointer,meta['argument'])==meta['argument']
            assert schedule.setdefault(seed,params['schedule'])==params['schedule']
            assert common.read(folder/'check.jsonl')['weights']==meta['sha256']
            cases=direct[name]
            groups=dict(all=cases,single=[q for q in cases if q['group']!='pair'])
            for group in ('pair','rename','connect'):
                groups[group]=[q for q in cases if q['group']==group]
            common.direct[name]=groups['single']
            arms[cell].append(groups)
            rows=common.records(folder,'diagram',300,meta['sha256'])
            for r,q,d in zip(rows,ref,cases,strict=True):
                common.same(r,q,['id','group','mode','condition','script','cache','syntax','before','fixtureSha256','casesSha256','deltaSha256'])
                assert r['id']==d['id'] and r['pass']==d['exact']
                if r['pass']:assert r['invoked'] and r['accepted'] and r['effect'] and not r['pending'] and not r['profileChanged']
            counts={k:sum(q['exact'] for q in rows) for k,rows in groups.items()}
            counts.update(unwantedCreation=sum(r['created'] for r in cases))
            report=dict(weights=meta['sha256'],counts=counts,raw=common.sha(folder/'diagram.jsonl'))
            other=['–']*3
            if controls:
                c=common.score(folder,meta['sha256'],ref,prior)
                assert c['counts']['exact']==counts['all']
                report['controls']=c
                other=[c['knowledge']['single'],c['knowledge']['mixed'],c['interruptions']['returnAndBoard']]
            output['runs'][name]=report
            t.append(common.line([f'[{cell} {seed}]({name}/diagram.jsonl)',counts['all'],counts['single'],counts['pair'],counts['rename'],counts['connect'],counts['unwantedCreation'],*other]))
    assert len(set(projections.values()))==2
    t+=['','Differences in percentage points, paired bootstrap over commands and three matched training orders. Wins and losses count whole boards by seed.','']
    for a,b in [('scene-existing','repeat-existing'),('scene-expanded','repeat-existing'),
                ('repeat-expanded','repeat-existing'),('scene-expanded','scene-existing')]:
        changes={k:summary.paired(arms,a,b,k) for k in ('all','single','rename','pair','connect')}
        output['deltas'][mode+' '+a+' vs '+b]=changes
        r=changes['all']
        wins=', '.join(str(q['won'])+'/'+str(q['lost']) for q in r['seeds'])
        t.append(f"* {a} versus {b} at {r['percentagePoints']} pp, 95% interval {r['interval']}. Wins/losses {wins}.")
    t+=['']
t+=['## What could flatter this result','',
    'The same public commands informed earlier design decisions. They exclude creation, vertical references, long descriptions and history. The unwanted creation count measures attempts during edits. A decrease could mean that the model now struggles to add nodes. A separate test must check that. The three orders share one parent policy and one argument fit per pointer.','']
common.output(dest/'summary.json',json.dumps(output,indent=2)+'\n')
common.output(dest/'README.md','\n'.join(t))
