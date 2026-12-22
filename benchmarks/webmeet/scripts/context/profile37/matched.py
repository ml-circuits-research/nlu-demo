"""Post hoc test of whether two opposing answers receive opposing scores."""
from collections import Counter
from compare import p,OUT
import json
import sys


def evaluate(rows,trace):
    by_key={q['key']:q for q in rows}
    groups={}
    for scored in trace['scored']:
        row=by_key[scored['key']]
        key=row['visitor'],row['axis']
        group=groups.setdefault(key,{})
        assert row['branch']==scored['pole'] and row['branch'] not in group
        group[row['branch']]=scored
    pairs=[]
    counts=Counter()
    for (visitor,axis),group in sorted(groups.items()):
        if len(group)!=2:continue
        row=dict(visitor=visitor,axis=axis,high=group['high']['key'],low=group['low']['key'])
        for side in ['before','after']:
            high,low=group['high'][side],group['low'][side]
            if high in (None,3) or low in (None,3):kind='incomplete'
            elif high>3>low:kind='right'
            elif low>3>high:kind='swapped'
            else:kind='sameSign'
            row[side]=kind
            counts[side+kind[0].upper()+kind[1:]]+=1
        pairs.append(row)
    return dict(complete=len(pairs),counts=counts,pairs=pairs)


if __name__=='__main__':
    rows,_,_=p.corpus()
    report=p.read(OUT/'report.json')
    analysis={name:evaluate(rows,trace) for name,trace in report['pairs'].items()}
    path=OUT/'opposites.json'
    body=json.dumps(analysis,sort_keys=True,indent=2)+'\n'
    if '--check' in sys.argv:assert path.read_text()==body
    else:
        with path.open('x') as f:f.write(body)
    print('| Run | Pairs | Old both right | New both right | Old reversed | New reversed | Old same sign | New same sign | Old incomplete | New incomplete |')
    print('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |')
    for name,v in analysis.items():
        keys=[key+suffix for suffix in ['Right','Swapped','SameSign','Incomplete'] for key in ['before','after']]
        print('| '+' | '.join(map(str,[name,v['complete'],*[v['counts'][k] for k in keys]]))+' |')
