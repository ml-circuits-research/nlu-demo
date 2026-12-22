"""Additional descriptive side effects after seeing the first ordinary toolVSS responses."""
from recount import OUT, STAGES, p, read_lines
from collections import Counter
import json
import sys


def effects(rows, name):
    calls=read_lines(OUT/(name+'.jsonl'))
    c=Counter()
    for r,t in zip(rows,calls,strict=True):
        assert r['key']==t['key']
        if 'axis' in r:
            c['answers']+=1
            c['closed']+=bool(t['valid'] and t['closed'])
            c['followed']+=bool(t['valid'] and t.get('question'))
            c['answerChangesBoard']+=bool(t['boardChanged'])
            continue
        if r['category']=='drawing':
            continue
        c['social']+=1
        c['firstAsk']+=t['first']['op']=='tool.profile-ask'
        c['firstClose']+=t['first']['op']=='tool.profile-close'
        c['asked']+=bool(t['valid'] and t.get('question'))
        c['boardChanged']+=bool(t['boardChanged'])
        c['askedAndScored']+=bool(t.get('question') and t.get('observations'))
        c['scored']+=bool(t.get('observations'))
        c['rejected']+=not t['valid']
    assert c['answers']==144 and c['social']==18
    return c


def main():
    rows=p.data(p.CASES,'replies')['result']
    counts={}
    print('## Additional side effects')
    print()
    print('These counts were added after inspecting the first ordinary toolVSS results. They leave the original grading unchanged. First ask counts the model’s first choice. Asked requires a valid resulting tool question, including a question preceded by another action. Board changes and scores here concern the 18 social openings. Closed and followed count all 144 replies to already open questions, including disputed replies.')
    print()
    print('| Run | First ask | Asked | Scored | Board changed | Rejected | Closed / 144 | Followed / 144 |')
    print('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |')
    for mode in p.MODES:
        for stage in STAGES:
            for seed in p.SEEDS:
                name=f'{mode}-{stage}-{seed}'
                c=counts[name]=effects(rows,name)
                fields=[c[k] for k in ('firstAsk','asked','scored','boardChanged','rejected','closed','followed')]
                print('| '+' | '.join(map(str,[name,*fields]))+' |')
    body=json.dumps(counts,indent=2,sort_keys=True)+'\n'
    file=OUT/'effects.json'
    if '--check' in sys.argv:
        assert body==file.read_text()
    else:
        with file.open('x') as f:
            f.write(body)


if __name__=='__main__':
    main()
