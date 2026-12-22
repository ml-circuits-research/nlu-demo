"""Recount active and blank worlds with all previous endpoint checks unchanged."""
from collections import Counter
import importlib.util
import json
from pathlib import Path
import subprocess
import sys


HERE=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('previous_pairs',HERE.parent/'profile34/compare.py')
before=importlib.util.module_from_spec(spec)
spec.loader.exec_module(before)
p,grader,effects,read_lines=before.p,before.grader,before.effects,before.read_lines
OLD=before.OUT
OUT=OLD.parent/'profile35'
PRIOR=before.AUDIT
AUDIT=PRIOR.parent/'profile35'
CODE=before.CODE.parent/'profile35'
STAGES=('partial','world')
before.OUT=grader.OUT=effects.OUT=p.RESULT=OUT
grader.SCRIPT=p.digest(HERE/'run.mjs')
p.HERE=HERE
paired=before.paired


def compatibility(name):
    checks={}
    for suffix,n in [('',168),('-controls',515)]:
        file=name+suffix+'.jsonl'
        old,now=OLD/file,OUT/file
        prior,current=read_lines(old),read_lines(now)
        assert len(prior)==len(current)==n
        for a,b in zip(prior,current,strict=True):
            assert a.pop('script')==p.digest(HERE.parent/'profile34/run.mjs')
            assert b.pop('script')==grader.SCRIPT
            assert a==b
        checks[file]=dict(exact=n,source=p.digest(old),replay=p.digest(now))
    return checks


def verify(mode,seed):
    name=f'{mode}-world-{seed}'
    current=p.data(AUDIT,name)
    old=p.data(PRIOR,f'{mode}-partial-{seed}')
    params=current['params']
    assert current['name']==name and params['fit']=='world'
    assert params['corpus']=='profile35' and params['negativePerPass']==289
    for key in ('mode','seed','arm','torch','source','inputCondition','context','menu','parent',
                'order','replay','blank','active','negativePerPass','socialWeight'):
        assert params[key]==old['params'][key]
    assert params['training']==p.digest(CODE/'fit35.py')
    assert params['encoder']==p.digest(CODE/'capture.mjs')
    assert params['classes']==p.digest(AUDIT/(mode+'-classes.json'))
    classes=p.data(AUDIT,mode+'-classes')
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


def blank_choices(folder,name):
    # Descriptive analysis added after observing rejections despite fewer closures.
    rows=[r['blank'] for r in read_lines(folder/(name+'.jsonl')) if 'blank' in r]
    assert len(rows)==144
    return dict(first=Counter(r['first']['op'] for r in rows),
                errors=Counter(r['error'] for r in rows if r.get('error')),
                firstAndError=Counter(r['first']['op']+' | '+r.get('error','') for r in rows))


def main():
    subprocess.run([sys.executable,'-B',HERE.parent/'profile34/compare.py','--check'],
                   check=True,stdout=subprocess.DEVNULL)
    previous=p.data(OLD,'report')['models']
    rows,labels,_=p.corpus()
    ctr=grader.controls()
    views,models,changes,repeat,extra={},{},{},{},{}
    assert p.data(AUDIT,'toolVSS-classes')==p.data(AUDIT,'wireVSS-classes')
    for mode in p.MODES:
        samples={arm:[] for arm in STAGES}
        repeat.update(compatibility(f'{mode}-partial-731'))
        for seed in p.SEEDS:
            old=f'{mode}-partial-{seed}'
            prior=models[old]=previous[old]
            # JSON does not retain Counter's zero default for unseen visitor events.
            samples['partial'].append({**prior,'byVisitor':{
                key:Counter(counts) for key,counts in prior['byVisitor'].items()}})
            extra[old]=blank_choices(OLD,old)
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
            extra[name]=blank_choices(OUT,name)
            samples['world'].append(item)
            t,v,c=item['totals'],item['pair']['total'],item['controls']
            print(name,v['activeClosed'],v['blankCloseFirst'],v['blankRejected'],
                  v['activeQuestionWithoutClosing'],t['opened'],t['right'],t['opposite'],t['missed'],
                  t['unsupported'],c['drawing']['pass'],c['drawing']['asked'],c['knowledge']['withEvidence'])
        changes[mode]=p.compare(samples['partial'],samples['world'])
    payload=dict(models=models,repeatedArchive=repeat,pairedWorldMinusPartial=changes,
                 exploratoryBlankChoices=extra,prior=p.digest(OLD/'report.json'),
                 profileGrader=p.digest(HERE.parent/'profile31/report.py'),
                 controlsGrader=p.digest(HERE.parent/'profile32/recount.py'),
                 pairedGrader=p.digest(HERE.parent/'profile34/compare.py'),runner=grader.SCRIPT)
    path=OUT/'report.json'
    body=json.dumps(payload,indent=2,sort_keys=True)+'\n'
    if '--check' in sys.argv:
        assert path.read_text()==body
    else:
        with path.open('x') as f:f.write(body)


if __name__=='__main__':
    main()
