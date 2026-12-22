"""Paired recount of the pointer pilot on the same development panels."""
from collections import Counter
from hashlib import sha256
from pathlib import Path
import importlib.util
import json
import sys
import subprocess
import pairing

HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent/'profile36'))
spec=importlib.util.spec_from_file_location('previous_domains',HERE.parent/'profile36/compare.py')
before=importlib.util.module_from_spec(spec)
spec.loader.exec_module(before)
p,grader,effects,read_lines=before.p,before.grader,before.effects,before.read_lines
OLD=before.OUT
OUT=OLD.parent/'profile37'
PRIOR=before.AUDIT
AUDIT=PRIOR.parent/'profile37'
CODE=before.CODE.parent/'profile37'
STAGES=('domain','pointer')
before.before.before.OUT=grader.OUT=effects.OUT=p.RESULT=OUT
grader.SCRIPT=p.digest(HERE/'run.mjs')
p.HERE=HERE
paired=before.paired


def evidence(mode):
    data=p.data(AUDIT,mode+'-teaching')
    legacy=p.data(p.AUDIT,mode+'-packed')
    active=[d for d in legacy['decisions'] if d.get('accepted') and d['kind']=='direction']
    replay=p.data(PRIOR.parent/'profile33',mode+'-replay')['trace']
    checked=[d for d in replay if d['category']=='direction']
    assert len(active)==len(data['rows'])==len(checked)==205
    assert legacy['scores']==data['scores']
    contract=p.data(PRIOR,mode+'-domains')
    counts=Counter()
    slots={}
    positions=Counter()
    for source,record,step in zip(active,data['rows'],checked,strict=True):
        assert record['key']==source['key']==step['key']
        assert record['request']==step['message'] and record['syntax']==step['input']
        assert record['before']==step['before']
        original=json.dumps(source['targets'],separators=(',',':')).encode()
        assert sha256(original).hexdigest()==record['legacyHash']
        counts['moved']+=record['legacyHash']!=record['targetHash']
        op,slot=record['op'],record['slot']
        call=next(t for t in source['calls'] if 'score' in t['args'])
        assert contract['ops'][op]==call['type'] and list(call['args'])[slot]=='score'
        assert call['args']['score']=='score.'+str(3+record['direction'])
        slots.setdefault(call['type'],set()).add('score')
        positions[op*len(source['targets'][0][2:])+slot]+=1
        counts['high' if record['direction']>0 else 'low']+=1
    assert counts['high']==102 and counts['low']==103
    return slots,positions,counts


def verify(mode,seed,positions):
    name=f'{mode}-pointer-{seed}'
    record=p.data(AUDIT,name)
    old=p.data(PRIOR,f'{mode}-domain-{seed}')
    cfg=record['params']
    assert record['name']==name and cfg['fit']=='pointer' and cfg['corpus']=='profile37'
    assert cfg['parent']==old['name'] and cfg['source']==old['sha256']
    for key in ('mode','seed','arm','torch','inputCondition','context','menu','contract','shape'):
        assert cfg[key]==old['params'][key]
    assert cfg['training']==p.digest(CODE/'fit37.py') and cfg['encoder']==p.digest(CODE/'encode.mjs')
    assert cfg['teaching']==p.digest(AUDIT/(mode+'-teaching.json'))
    assert record['delta']==p.digest(AUDIT/'delta'/(name+'.zip'))
    stats=record['stats']
    assert len(stats['lossByEpoch'])==40 and len(stats['trainingLogits'])==205
    assert {i:n for i,n in enumerate(stats['roleCounts']) if n}==positions
    assert all(i in positions or x==0 for i,x in enumerate(stats['gains']))
    correct=0
    for scores,r in zip(stats['trainingLogits'],p.data(AUDIT,mode+'-teaching')['rows'],strict=True):
        assert len(scores)==5
        correct+=(scores.index(max(scores))-2)*r['direction']>0
    assert stats['quantized']['correct']==correct
    parity=p.data(AUDIT,mode+'-parity')[name]
    assert parity['weights']==record['sha256'] and len(parity['cases'])==16
    for entry in parity['cases']:
        assert entry['reference']==stats['trainingLogits'][entry['index']]
        assert entry['maximum']==max(abs(a-b) for a,b in zip(entry['actual'],entry['reference'],strict=True))
        assert entry['agree']==(entry['actual'].index(max(entry['actual']))==entry['reference'].index(max(entry['reference'])))
    assert parity['equal']==sum(e['agree'] for e in parity['cases'])
    assert parity['maxAbs']==max(e['maximum'] for e in parity['cases'])
    return record


def main():
    subprocess.run([sys.executable,'-B',HERE.parent/'profile36/compare.py','--check'],
                   check=True,stdout=subprocess.DEVNULL)
    previous=p.data(OLD,'report')['models']
    rows,labels,_=p.corpus()
    ctr=grader.controls()
    views,models,changes,proof,pairs,order={},{},{},{},{},{}
    for mode in p.MODES:
        slots,positions,proof[mode]=evidence(mode)
        samples={arm:[] for arm in STAGES}
        for seed in p.SEEDS:
            old=f'{mode}-domain-{seed}'
            prior=models[old]=previous[old]
            samples['domain'].append({**prior,'byVisitor':{
                key:Counter(counts) for key,counts in prior['byVisitor'].items()}})
            a=read_lines(OLD/(old+'.jsonl'))
            ctrl_a=read_lines(OLD/(old+'-controls.jsonl'))
            for r in a:assert views.setdefault(r['key'],r['before'])==r['before']
            for r in ctrl_a:assert views.setdefault((r['type'],r['id']),r['before'])==r['before']
            record=verify(mode,seed,positions)
            assert order.setdefault(seed,record['params']['order'])==record['params']['order']
            name,sha=record['name'],record['sha256']
            b=read_lines(OUT/(name+'.jsonl'))
            ctrl_b=read_lines(OUT/(name+'-controls.jsonl'))
            pairs[name]=pairing.compare(rows,labels,a,b,ctrl_a,ctrl_b,slots)
            item=p.count(name,sha,rows,labels,views)
            groups,_=before.outcomes.summarize(rows,b)
            item.update(controls=grader.compare_controls(name,sha,ctr,views),
                        effects=effects.effects(rows,name),pair=paired(rows,name),
                        training=record['stats']['quantized'],outcomes=groups)
            models[name]=item
            samples['pointer'].append(item)
            t,v,c=item['totals'],item['pair']['total'],item['controls']
            print(name,v['activeClosed'],v['blankCloseFirst'],v['blankRejected'],
                  v['activeQuestionWithoutClosing'],t['opened'],t['right'],t['opposite'],t['missed'],
                  t['unsupported'],c['drawing']['pass'],c['drawing']['asked'],c['knowledge']['withEvidence'])
        changes[mode]=p.compare(samples['domain'],samples['pointer'])
    payload=dict(models=models,proof=proof,pairedPointerMinusDomain=changes,pairs=pairs,
                 prior=p.digest(OLD/'report.json'),runner=grader.SCRIPT,
                 pairing=p.digest(HERE/'pairing.py'),previousGrader=p.digest(HERE.parent/'profile36/compare.py'),
                 profileGrader=p.digest(HERE.parent/'profile31/report.py'),
                 controlsGrader=p.digest(HERE.parent/'profile32/recount.py'),
                 pairedGrader=p.digest(HERE.parent/'profile34/compare.py'))
    path=OUT/'report.json'
    body=json.dumps(payload,indent=2,sort_keys=True)+'\n'
    if '--check' in sys.argv:assert path.read_text()==body
    else:
        with path.open('x') as f:f.write(body)


if __name__=='__main__':main()
