"""Use the same endpoint graders. The blank counterfactual has no expected positive action."""
from collections import Counter
from pathlib import Path
import json
import subprocess
import sys

HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent/'profile32'))
import recount as grader
import effects
from recount import p,read_lines

OLD=grader.OUT.parent/'profile33'
OUT=grader.OUT.parent/'profile34'
AUDIT=grader.LEDGER.parent/'profile34'
PRIOR=AUDIT.parent/'profile33'
CODE=p.CODE.parent/'profile34'
STAGES=('request','partial')
grader.OUT=effects.OUT=p.RESULT=OUT
grader.SCRIPT=p.digest(HERE/'run.mjs')
p.HERE=HERE


def paired(rows,name):
    metrics=Counter()
    people={}
    trace=read_lines(OUT/(name+'.jsonl'))
    for q,r in zip(rows,trace,strict=True):
        assert r['key']==q['key']
        if 'axis' not in q:
            assert 'blank' not in r
            continue
        empty=r['blank']
        assert empty['input']==r['input']==q['hash'] and empty['before']!=r['before']
        a,b=r['first'],empty['first']
        if r['calls']:
            assert r['calls'][0]['type']==a['op']
        if empty['calls']:
            assert empty['calls'][0]['type']==b['op']
        actual=a['op']=='tool.profile-close'
        incompatible=b['op']=='tool.profile-close'
        if actual:
            assert a['legal']['question']==1
        if incompatible:
            assert b['legal']['question']==0 and empty.get('error')=='Missing argument for question'
        blank_ok=bool(not empty.get('error') and 0<empty['decisions']<=20)
        flags=dict(answers=1,activeCloseFirst=actual,blankCloseFirst=incompatible,
                   closeBoth=actual and incompatible,closeOnlyActive=actual and not incompatible,
                   closeOnlyBlank=incompatible and not actual,neither=not actual and not incompatible,
                   blankQuestion=bool(blank_ok and empty.get('question')),
                   blankRejected=not blank_ok,blankBoardChanged='scene' in empty,
                   blankScored=bool(empty.get('observations')),activeClosed=bool(r['valid'] and r['closed']),
                   activeQuestionWithoutClosing=bool(r['valid'] and r.get('question') and not r['closed']))
        counts={k:int(v) for k,v in flags.items()}
        metrics.update(counts)
        people.setdefault(q['visitor'],Counter()).update(counts)
    assert metrics['answers']==144 and all(v['answers']==24 for v in people.values())
    return dict(total=metrics,visitors=people)


def evidence(mode):
    replay=p.data(PRIOR,mode+'-replay')
    blank=p.data(AUDIT,mode+'-blank')
    active=[t for t in replay['trace'] if t['category'] in ('direction','abstain')]
    assert len(active)==len(blank['rows'])==289
    for i,j in zip(active,blank['rows']):
        assert i['key']==j['key'] and i['message']==j['message'] and j['availableQuestions']==0
        assert i['before']!=j['before']
    return dict(replay=p.digest(PRIOR/(mode+'-replay.json')),blank=p.digest(AUDIT/(mode+'-blank.json')))


def verify(name,mode,arm,seed,files,order,weights):
    rec=p.data(AUDIT,name)
    cfg=rec['params']
    assert (cfg['mode'],cfg['fit'],cfg['seed'])==(mode,arm,seed)
    assert cfg['inputCondition']=='input1' and cfg['source']==weights
    assert cfg['replay']==files['replay'] and cfg['blank']==files['blank']
    assert cfg['training']==p.digest(CODE/'fit34.py') and cfg['encoder']==p.digest(CODE/'blank.mjs')
    assert cfg['order']==p.data(PRIOR,f'{mode}-control-{seed}')['params']['order']
    assert order.setdefault(seed,cfg['order'])==cfg['order']
    assert cfg['negativePerPass']==(0 if arm=='request' else 289)
    assert rec['delta']==p.digest(AUDIT/'delta'/(name+'.zip'))
    return rec


def main():
    subprocess.run([sys.executable,'-B',HERE.parent/'profile33/compare.py','--check'],
                   check=True,stdout=subprocess.DEVNULL)
    previous=p.data(OLD,'report')['models']
    rows,labels,_=p.corpus()
    ctr=grader.controls()
    views,order,models,changes,reference={},{},{},{},{}
    for mode in p.MODES:
        files=evidence(mode)
        samples={}
        for seed in p.SEEDS:
            parent=f'{mode}-parent-{seed}'
            prior=reference[parent]=previous[parent]
            for r in read_lines(OLD/(parent+'.jsonl')):
                assert views.setdefault(r['key'],r['before'])==r['before']
            for r in read_lines(OLD/(parent+'-controls.jsonl')):
                assert views.setdefault((r['type'],r['id']),r['before'])==r['before']
            for arm in STAGES:
                name=f'{mode}-{arm}-{seed}'
                meta=verify(name,mode,arm,seed,files,order,prior['weights'])
                sha=meta['sha256']
                item=p.count(name,sha,rows,labels,views)
                item.update(controls=grader.compare_controls(name,sha,ctr,views),
                            effects=effects.effects(rows,name),pair=paired(rows,name),
                            training=meta['firstBeforeQuantization'])
                models[name]=item
                samples.setdefault(arm,[]).append(item)
                t,v,c=item['totals'],item['pair']['total'],item['controls']
                print(name,v['activeClosed'],v['blankCloseFirst'],v['blankRejected'],
                      v['activeQuestionWithoutClosing'],t['opened'],t['right'],t['opposite'],t['missed'],
                      t['unsupported'],c['drawing']['pass'],c['drawing']['asked'],c['knowledge']['withEvidence'])
        changes[mode]=p.compare(samples['request'],samples['partial'])
    payload=dict(models=models,parent=reference,pairedPartialMinusRequest=changes,
                 prior=p.digest(OLD/'report.json'),profileGrader=p.digest(HERE.parent/'profile31/report.py'),
                 controlsGrader=p.digest(HERE.parent/'profile32/recount.py'),runner=grader.SCRIPT)
    body=json.dumps(payload,indent=2,sort_keys=True)+'\n'
    path=OUT/'report.json'
    if '--check' in sys.argv:
        assert path.read_text()==body
    else:
        with path.open('x') as f:f.write(body)


if __name__=='__main__':
    main()
