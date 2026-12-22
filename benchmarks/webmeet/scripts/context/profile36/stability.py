"""Post hoc checks of shared directional decisions and repeated blank questions."""
from collections import Counter
from compare import p,OLD,OUT,read_lines
import json
import sys


def choice(spec,record):
    if not record['valid']:
        return None
    return next((v['score'] for v in record['observations'] if v['axis']==spec['axis']),None)


def examine(rows,labels,old,new):
    summary=Counter()
    cases=[]
    for spec,label,r,s in zip(rows,labels,old,new,strict=True):
        assert spec['key']==r['key']==s['key']
        if 'axis' not in spec or not label.get('supported') or label.get('reason') or label['intended']==0:
            continue
        a,b=choice(spec,r),choice(spec,s)
        both=a not in (None,3) and b not in (None,3)
        if both:
            summary['both']+=1
            summary['identical']+=a==b
            summary['sameSign']+=(a-3)*(b-3)>0
            summary['wasCorrect']+=(a-3)*label['intended']>0
            summary['nowCorrect']+=(b-3)*label['intended']>0
        elif a not in (None,3):summary['lost']+=1
        elif b not in (None,3):summary['gained']+=1
        else:summary['neither']+=1
        cases.append(dict(key=spec['key'],before=a,after=b,intended=label['intended']))
    assert len(cases)==91
    return dict(summary=summary,cases=cases)


def tables():
    source=p.read(OUT/'report.json')
    yield '| Run | Scored in both | Identical values | Same sign | Lost | Gained | Neither | Most repeated blank question | Blank scored | Social scored |'
    yield '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |'
    dev,labels,_=p.corpus()
    for mode in p.MODES:
        for seed in p.SEEDS:
            old,new=f'{mode}-world-{seed}',f'{mode}-domain-{seed}'
            check=examine(dev,labels,read_lines(OLD/(old+'.jsonl')),read_lines(OUT/(new+'.jsonl')))
            c=check['summary']
            stats=source['models'][new]['outcomes']
            prev=source['models'][old]['totals']
            curr=source['models'][new]['totals']
            assert prev['scored']==c['both']+c['lost'] and curr['scored']==c['both']+c['gained']
            cells=[new]+[c[k] for k in ('both','identical','sameSign','lost','gained','neither')]
            cells+=[max(stats['blank']['questions'].values(),default=0),
                    stats['blank']['anyScore'],stats['social']['anyScore']]
            yield '| '+' | '.join(map(str,cells))+' |'
            path=OUT/(new+'-shared.json')
            body=json.dumps(check,indent=2,sort_keys=True)+'\n'
            if '--check' in sys.argv:assert path.read_text()==body
            else:
                with path.open('x') as f:f.write(body)


if __name__=='__main__':
    print('\n'.join(tables()))
