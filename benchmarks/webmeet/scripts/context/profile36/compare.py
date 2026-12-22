"""Compare the typed-domain training loss, preserving every earlier decision grader."""
import outcomes
from collections import Counter
import importlib.util
import json
from pathlib import Path
import subprocess
import sys


HERE=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('previous_classes',HERE.parent/'profile35/compare.py')
before=importlib.util.module_from_spec(spec)
spec.loader.exec_module(before)
p,grader,effects,read_lines=before.p,before.grader,before.effects,before.read_lines
OLD=before.OUT
OUT=OLD.parent/'profile36'
PRIOR=before.AUDIT
AUDIT=PRIOR.parent/'profile36'
CODE=before.CODE.parent/'profile36'
STAGES=('world','domain')
before.before.OUT=grader.OUT=effects.OUT=p.RESULT=OUT
grader.SCRIPT=p.digest(HERE/'run.mjs')
p.HERE=HERE
paired=before.paired


def evidence(mode):
    data=p.data(AUDIT,mode+'-domains')
    past=p.data(PRIOR.parent/'profile34',mode+'-blank')['rows']
    replay=p.data(PRIOR.parent/'profile33',mode+'-replay')['trace']
    positives={(r['message'],r['before']) for r in replay}
    assert len(data['rows'])==len(past)==289 and len(replay)==1605
    assert data['ops'][0] is None
    counts=Counter()
    for active,empty in zip(data['rows'],past,strict=True):
        assert all(active[k]==empty[k] for k in ('message','before','key'))
        assert (active['message'],active['before']) not in positives
        assert active['liveFirst'] in active['live']
        ids=active['blank']
        assert ids==sorted(set(ids)) and ids[0]==0 and ids[-1]<len(data['ops'])
        counts.update(ids)
    assert data['eligibleCounts']==[counts[i] for i in range(len(data['ops']))]
    return dict(domain=data['domain'],rows=len(past),exactInputAndWorldCollisions=0,
                sizes=Counter(len(r['blank']) for r in data['rows']))


def verify(mode,seed):
    name=f'{mode}-domain-{seed}'
    current=p.data(AUDIT,name)
    old=p.data(PRIOR,f'{mode}-world-{seed}')
    params=current['params']
    assert current['name']==name and params['fit']=='domain'
    assert params['corpus']=='profile36' and params['negativePerPass']==289
    for key in ('mode','seed','arm','torch','source','inputCondition','context','menu','parent',
                'order','replay','blank','active','negativePerPass','socialWeight'):
        assert params[key]==old['params'][key]
    assert params['training']==p.digest(CODE/'fit36.py')
    assert params['encoder']==p.digest(CODE/'domain.mjs')
    assert params['capture']==old['params']['encoder']
    assert params['domains']==p.digest(AUDIT/(mode+'-domains.json'))
    assert params['contract']==p.data(AUDIT,mode+'-domains')['contract']
    assert params['classes']==p.digest(PRIOR/(mode+'-classes.json'))
    classes=p.data(PRIOR,mode+'-classes')
    assert params['shape']==[classes['height'],classes['width']]
    assert params['menu']==classes['menu'] and params['contract']==classes['contract']
    assert classes['liveCheck']==345 and classes['pairedChange']==289
    assert current['firstBefore']==old['firstBefore']
    assert len(current['lossPerDecision'])==len(old['lossPerDecision'])==40
    assert current['delta']==p.digest(AUDIT/'delta'/(name+'.zip'))
    tensor=AUDIT/'world'/(name+'.bin')
    assert current['world']==p.digest(tensor)
    assert tensor.stat().st_size==classes['height']*(4+classes['width'])
    return current


def main():
    subprocess.run([sys.executable,'-B',HERE.parent/'profile35/compare.py','--check'],
                   check=True,stdout=subprocess.DEVNULL)
    previous=p.data(OLD,'report')['models']
    rows,labels,_=p.corpus()
    ctr=grader.controls()
    views,models,changes,proof,extra={},{},{},{},{}
    all_outcomes=[]
    assert p.data(AUDIT,'toolVSS-domains')==p.data(AUDIT,'wireVSS-domains')
    for mode in p.MODES:
        samples={arm:[] for arm in STAGES}
        proof[mode]=evidence(mode)
        for seed in p.SEEDS:
            old=f'{mode}-world-{seed}'
            prior=models[old]=previous[old]
            # JSON does not retain Counter's zero default for unseen visitor events.
            samples['world'].append({**prior,'byVisitor':{
                key:Counter(counts) for key,counts in prior['byVisitor'].items()}})

            for r in read_lines(OLD/(old+'.jsonl')):
                assert views.setdefault(r['key'],r['before'])==r['before']
            for r in read_lines(OLD/(old+'-controls.jsonl')):
                assert views.setdefault((r['type'],r['id']),r['before'])==r['before']
            record=verify(mode,seed)
            name,sha=record['name'],record['sha256']
            item=p.count(name,sha,rows,labels,views)
            item.update(controls=grader.compare_controls(name,sha,ctr,views),
                        effects=effects.effects(rows,name),pair=paired(rows,name),
                        training=record['firstBeforeQuantization'])
            for left,right in zip(read_lines(OLD/(old+'.jsonl')),read_lines(OUT/(name+'.jsonl')),strict=True):
                if 'blank' in left:
                    assert left['blank']['before']==right['blank']['before']
            models[name]=item
            samples['domain'].append(item)
            for label,folder in [(old,OLD),(name,OUT)]:
                source=read_lines(folder/(label+'.jsonl'))
                extra[label]=before.blank_choices(folder,label)
                groups,records=outcomes.summarize(rows,source)
                models[label]['outcomes']=groups
                all_outcomes.extend(dict(model=label,**record) for record in records)
            t,v,c=item['totals'],item['pair']['total'],item['controls']
            print(name,v['activeClosed'],v['blankCloseFirst'],v['blankRejected'],
                  v['activeQuestionWithoutClosing'],t['opened'],t['right'],t['opposite'],t['missed'],
                  t['unsupported'],c['drawing']['pass'],c['drawing']['asked'],c['knowledge']['withEvidence'])
        changes[mode]=p.compare(samples['world'],samples['domain'])
    assert len(all_outcomes)==12*312
    path=outcomes.store(OUT,all_outcomes,'--check' in sys.argv)
    payload=dict(models=models,proof=proof,pairedDomainMinusWorld=changes,outcomes=p.digest(path),
                 blankChoices=extra,prior=p.digest(OLD/'report.json'),
                 profileGrader=p.digest(HERE.parent/'profile31/report.py'),
                 controlsGrader=p.digest(HERE.parent/'profile32/recount.py'),
                 pairedGrader=p.digest(HERE.parent/'profile34/compare.py'),runner=grader.SCRIPT,
                 previousGrader=p.digest(HERE.parent/'profile35/compare.py'),outcomeGrader=p.digest(HERE/'outcomes.py'))
    path=OUT/'report.json'
    body=json.dumps(payload,indent=2,sort_keys=True)+'\n'
    if '--check' in sys.argv:
        assert path.read_text()==body
    else:
        with path.open('x') as f:f.write(body)


if __name__=='__main__':
    main()
