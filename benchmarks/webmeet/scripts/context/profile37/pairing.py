"""Compare actual calls and resulting directions. No model reads this module."""
from collections import Counter


def inspect(old,new,slots,stats,key,affected):
    calls=old.get('calls',[])
    current=new.get('calls',[])
    exposed=[i for i,t in enumerate(calls) if t['type'] in slots]
    stats['records']+=1
    stats['exposed']+=bool(exposed)
    stats['trainedCalls']+=len(exposed)
    if 'first' in old:
        assert old['first']==new['first']
        stats['firstExact']+=1
    if calls:
        assert current and calls[0]['type']==current[0]['type']
    if calls==current:
        # Compare application-level fields too. A blank counterpart is a separate run.
        def stable(record):
            return {k:v for k,v in record.items() if k not in ('name','weights','script','blank')}
        assert stable(old)==stable(new)
        stats['unchanged']+=1
        return
    # Any first divergence must be exactly a supervised argument. Subsequent
    # operations are causal predictions on potentially different prefix states.
    i=next(j for j,(a,b) in enumerate(zip(calls,current)) if a!=b)
    a,b=calls[i],current[i]
    op=a['type']
    assert i in exposed and b['type']==op and a['args'].keys()==b['args'].keys()
    fields=[k for k,v in a['args'].items() if v!=b['args'][k]]
    assert fields and set(fields)<=slots[op]
    follow=[t['type'] for t in calls[i+1:]]!=[t['type'] for t in current[i+1:]]
    stats['changed']+=1
    stats['laterOperationChanged']+=follow
    affected.append(dict(key=key,call=i,old=a,new=b,changedFields=fields,laterOperationChanged=follow))


def compare(rows,labels,left,right,ctrl_a,ctrl_b,slots):
    totals,affected={},[]
    movements={'high':Counter(),'low':Counter()}
    scored=[]
    for spec,label,a,b in zip(rows,labels,left,right,strict=True):
        key=spec['key']
        assert a['key']==key==b['key'] and a['before']==b['before']
        group='active' if 'axis' in spec else 'node' if spec['category']=='drawing' else 'social'
        inspect(a,b,slots,totals.setdefault(group,Counter()),[group,key],affected)
        if 'axis' not in spec:continue
        inspect(a['blank'],b['blank'],slots,totals.setdefault('blank',Counter()),['blank',key],affected)
        if not label['supported'] or label.get('reason') or not label['intended']:continue
        def direction(t):
            if not t['valid']:return None
            return next((o['score'] for o in t['observations'] if o['axis']==spec['axis']),None)
        x,y=direction(a),direction(b)
        side=movements[spec['branch']]
        side['total']+=1
        def result(score):
            if score in (None,3):return 'missing'
            return 'right' if (score-3)*label['intended']>0 else 'opposite'
        first,second=result(x),result(y)
        side[first+'To'+second.capitalize()]+=1
        if first!='missing' and second!='missing':
            side['both']+=1
            side['sameValue']+=x==y
            side['improved']+=first=='opposite' and second=='right'
            side['worsened']+=first=='right' and second=='opposite'
        scored.append(dict(key=key,before=x,after=y,pole=spec['branch'],old=first,new=second))
    for a,b in zip(ctrl_a,ctrl_b,strict=True):
        assert a['id']==b['id'] and a['before']==b['before'] and a['type']==b['type']
        kind=a['type']
        inspect(a,b,slots,totals.setdefault(kind,Counter()),[kind,a['id']],affected)
    assert len(scored)==91 and movements['low']['total']==47 and movements['high']['total']==44
    assert sum(v['records'] for v in totals.values())==827
    assert sum(v['firstExact'] for v in totals.values())==312
    return dict(byPanel=totals,movements=movements,scored=scored,affected=affected)
