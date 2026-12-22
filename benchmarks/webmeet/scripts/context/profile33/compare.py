"""Keep the earlier profile grader and control graders. Supply only the experiment paths."""
from collections import Counter
from pathlib import Path
import json
import sys

HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent/'profile32'))
import recount as grader
import effects as side_effects
from recount import p,read_lines

OUT=grader.OUT.parent/'profile33'
AUDIT=grader.LEDGER.parent/'profile33'
CODE=p.CODE.parent/'profile33'
ARCH=OUT.parent/'fit31'
STAGES=('parent','control','joint')
side_effects.OUT=grader.OUT=p.RESULT=OUT
grader.SCRIPT=p.digest(HERE/'run.mjs')
p.HERE=HERE


def check_data(dev):
    rows=[p.data(AUDIT,m+'-replay') for m in p.MODES]
    assert rows[0]==rows[1]
    ledger=rows[0]
    board=p.CASES.parent/'clutter/requests.jsonl'
    questions=p.CASES.parents[1]/'conversations/knowledge.jsonl'
    from hashlib import sha256
    used={x['hash'] for x in dev}
    used.update(sha256(x['say'].encode()).hexdigest() for x in read_lines(board))
    used.update(sha256(c['turns'][0]['say'].encode()).hexdigest() for c in read_lines(questions)
                if len(c['turns'])==1)
    overlap=[dict(key=r['key'],category=r['category'],message=r['message'])
             for r in ledger['trace'] if r['message'] in used]
    return dict(training=ledger['counts'],heldOutMessages=len(used),exactOverlap=overlap,
                replay=p.digest(AUDIT/'toolVSS-replay.json'))


def verify_parent(name, parent, weights):
    # Check raw outcomes and actual calls against already published independent panel executions.
    old_board=read_lines(ARCH/parent/'diagram.jsonl')
    old_questions=read_lines(ARCH/parent/'knowledge.jsonl')
    available={'drawing':{t['id']:t for t in old_board},
               'knowledge':{t['id']:dict(weights=t['weights'],**t['turns'][0])
                            for t in old_questions if len(t['turns'])==1}}
    rows=read_lines(OUT/(name+'-controls.jsonl'))
    assert len(rows)==515
    for r in rows:
        group=r['type']
        prev=available[group][r['id']]
        assert prev['weights']==weights==r['weights']
        keys=['calls','error','invoked','decisions','profileChanged']
        if group=='drawing':
            keys+=['before','after','pending','delta']
        else:
            keys+=['raw','knowledge','sources']
            assert prev['boardChanged']==(r['before']!=r.get('after',r['before']))
        for k in keys:
            assert prev.get(k)==r.get(k),(name,r['id'],group,k)
    return {'knowledge':p.digest(ARCH/parent/'knowledge.jsonl'),'diagram':p.digest(ARCH/parent/'diagram.jsonl')}


def run(mode,stage,seed,order,views,dev,labels,expected):
    name=f'{mode}-{stage}-{seed}'
    parent=f'{mode}-input1-contrast-{seed}'
    source=p.data(p.VM/'models'/mode/'weights/candidates/fit31',parent)
    ref=source['sha256']
    train={}
    parity=None
    if stage=='parent':
        sha=ref
        parity=verify_parent(name,parent,sha)
    else:
        info=p.data(AUDIT,name)
        cfg=info['params']
        assert (cfg['mode'],cfg['fit'],cfg['seed'],cfg['parent'],cfg['source'])==(mode,stage,seed,parent,ref)
        assert cfg['inputCondition']=='input1' and cfg['replay']==p.digest(AUDIT/(mode+'-replay.json'))
        assert cfg['training']==p.digest(CODE/'fit33.py') and cfg['encoder']==p.digest(CODE/'encode33.mjs')
        assert info['delta']==p.digest(AUDIT/'delta'/(name+'.zip'))
        assert order.setdefault(seed,cfg['order'])==cfg['order']
        assert cfg['socialWeight']==(0 if stage=='control' else 289/42)
        sha=info['sha256']
        train=info['firstBeforeQuantization']
    item=p.count(name,sha,dev,labels,views)
    item.update(controls=grader.compare_controls(name,sha,expected,views),
                openingDiagnosis=grader.openings(dev,name,sha,False),priorRaw=parity,
                effects=side_effects.effects(dev,name),trainFirstChoice=train)
    return name,item


def main():
    dev,labels,_=p.corpus()
    inputs=check_data(dev)
    print('inputs',inputs['training'],'exact message overlap',len(inputs['exactOverlap']))
    expected=grader.controls()
    results,changes,order,views={},{},{},{}
    for mode in p.MODES:
        prev=None
        for stage in STAGES:
            group=[]
            for seed in p.SEEDS:
                name,item=run(mode,stage,seed,order,views,dev,labels,expected)
                group.append(item)
                results[name]=item
                t=item['totals']
                c=item['controls']
                print(name,t['opened'],t['right'],t['opposite'],t['missed'],t['unsupported'],
                      c['knowledge']['withEvidence'],c['drawing']['pass'],c['knowledge']['asked'],c['drawing']['asked'])
            if prev:
                changes[mode+'-'+stage]=p.compare(prev,group)
            prev=group
    payload=dict(models=results,pairedAgainstPrevious=changes,inputs=inputs,
                 profileGrader=p.digest(HERE.parent/'profile31/report.py'),
                 controlsGrader=p.digest(HERE.parent/'profile32/recount.py'),runner=grader.SCRIPT)
    body=json.dumps(payload,indent=2,sort_keys=True)+'\n'
    path=OUT/'report.json'
    if '--check' in sys.argv:
        assert path.read_text()==body
    else:
        with path.open('x') as f:f.write(body)


if __name__=='__main__':
    main()
