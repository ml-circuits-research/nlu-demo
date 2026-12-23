"""Post-hoc attribution on the recorded visible development sessions. No new predictions."""
from collections import Counter
from pathlib import Path
from argparse import ArgumentParser

from common import HERE, WEB, LINEAGE, SOURCES, compact, project, register, rows, sha, source, write
from training import audit as training_audit, distribution

DELIVERY = WEB / 'results/context/delivery99/blend86-pages99/wireVSS'
CASES = WEB / 'cases/context'
WEIGHTS = 'acdc41676d8abe9d8d7cc6b1192d003e8c325727df5829ad7e1ca92201ab16a9'
RULES = dict(name=True,property=True,arrow=True,size=True,lookup=True)
# Transcription of the existing journeys.mjs owner rubric only. The visitor
# wording is never classified. Anonymous creations are counts, never labels.
OWNER = {
    0: [['arrow','Client','API']], 1: [['node','Database']], 2: [['colour','Client','red']],
    3: [['node','Start'],['node','Review'],['node','Finish'],['arrow','Start','Review'],['arrow','Review','Finish']],
    4: [['arrow','Client','API']], 5: [['node','database'],['place','database','API'],['arrow','database','API']],
    12: [['node',None]]*5,13: [['node',None]]*5,14: [['node',None]]*5,15: [['node',None]]*2
}


def nodes(scene):
    return {o['id']:o['label'] for o in scene['objects'] if o['kind']=='node'}


def edges(scene):
    names=nodes(scene)
    return {o['id']:[names[o['start']],names[o['end']]] for o in scene['objects'] if o['kind']=='edge'}


def storyGoals(gold):
    result=[]
    for e in gold['effects']:
        op=e['type'].removeprefix('tool.draw-')
        goal,prior=e['goal'] or {},e['prior'] or {}
        label=prior.get('label',goal.get('label'))
        if op=='node':
            result.append(['node',label])
        elif op=='arrow':
            result.append(['arrow',goal['from'],goal['to']])
        elif op=='rename':
            result.append(['rename',label,goal['label']])
        elif op=='place':
            result.append(['place',label,e['origin']['label']])
        elif op in ('scale','set'):
            result.append([e['field'],label,e['value']])
        elif op=='delete':
            result.append(['delete',None])
        else:
            raise ValueError(op)
    return result


def examples():
    proof=rows(CASES/'stories35/proof.jsonl',source(CASES/'stories35/check.json')['proof'])
    messages=rows(CASES/'stories35/messages.jsonl')
    texts={t['id']:t['say'] for s in messages for t in s['turns']}
    owner=source(WEB/'cases/model-only/controls.json')
    maps=LINEAGE/'stability97'
    meta=source(maps/'cuts.json')
    cuts={row['id']:row['maps']['boundary92'] for row in rows(maps/'cuts.jsonl.gz',raw=meta['raw'])}
    for suite in ('stories','owner','controls','independent','dependent'):
        head=source(DELIVERY/(suite+'.json'))
        assert head['weights']==WEIGHTS and head['splitter']=='boundary92'
        assert head['interpreter']==RULES
        actual=rows(DELIVERY/(suite+'.jsonl.gz'),raw=head['raw'])
        assert len(actual)==head['n']
        previous=None
        if suite in ('stories','owner'):
            code=WEB/'scripts/context/delivery99'
            register(code/'record.mjs',head['code'])
            grade=source(DELIVERY/(suite+'-grade.json'))
            register(code/'journeys.mjs',grade['script'])
            register(DELIVERY/(suite+'.json'),grade['source'])
            register(CASES/'stories35/messages.jsonl' if suite=='stories' else WEB/'cases/model-only/controls.json',head['cases'])
        else:
            cases=rows(CASES/'decomposition90'/(suite+'.jsonl'),head['cases'])
            reader=rows(WEB/f'results/context/decomposition90/reader/{suite}.jsonl.gz',raw=meta['readings'][suite]['raw'])
            assert head['cases']==meta['readings'][suite]['cases']
        for i,r in enumerate(actual):
            key=r['id']
            first,old,goals,score,method=False,{},[],None,None
            if suite=='stories':
                ref=proof[i]
                assert texts[key]==r['say'] and ref['id']==key==grade['turns'][i]['id']
                first=grade['turns'][i]['first']
                assert r['before']==(ref['before']['scene'] if first else previous)
                previous=r['scene']
                old=nodes(ref['before']['scene'])
                goals=storyGoals(ref)
                hits=grade['turns'][i]['moves']
                score=grade['turns'][i]['pass']
                method='story'
            elif suite=='owner':
                assert owner[key]['messages']==[r['say']] and grade['turns'][i]['id']==key
                old=nodes(r['before'])
                goals=OWNER[key]
                hits=None
                score=grade['turns'][i]['pass']
                method='owner'
            else:
                assert key==cases[i]['id']==reader[i]['id']
                assert r['say']==''.join(cases[i]['parts'])
                assert r['effects']==cases[i]['effects']
                assert r['input']==[reader[i]['whole']['syntax']]
                goals=r['effects']
                old=nodes(r['before'])
                hits=r['hits']
                score=r['success']
                method='decomposition'
            assert hits is None or len(goals)==len(hits)
            ordered=reader[i]['whole']['sourceOrder'] if method=='decomposition' else None
            folded=suite=='owner' and key==5
            labels=[dict(label=e[1],fold=folded) for e in goals if e[0]=='node' and e[1] is not None]
            query=dict(id=key,say=r['say'],syntax=r['input'][0],ordered=ordered,labels=labels,
                       program=r['program'],receipts=r.get('receipts',[]),decisions=r['decisions'],cuts=cuts.get(key))
            metaRow=dict(suite=suite,id=key,first=first,passRecorded=score,fold=folded,goals=goals,
                         hitsRecorded=hits,expectedBefore=old,query=query,observation=r)
            yield metaRow


def explain(item,projection):
    r=item.pop('observation')
    item.pop('query')
    before,after=nodes(r['before']),nodes(r['scene'])
    oldEdges,newEdges=edges(r['before']),edges(r['scene'])
    goals=item['goals']
    def norm(value):
        return value.casefold() if item['fold'] and isinstance(value,str) else value
    normset=lambda values:{norm(v) for v in values}
    old=normset(before.values())
    present=normset(after.values())
    expected=normset(item['expectedBefore'].values())
    desired=[e[1] for e in goals if e[0]=='node']
    added=[label for key,label in after.items() if key not in before]
    made=normset(added)
    renamed={norm(e[2]):norm(e[1]) for e in goals if e[0]=='rename'}
    # The original expected label of a renamed target matters as well.
    def missing(label):
        name=norm(label)
        if name in present:
            return None
        if name in normset(desired):
            return 'newNode'
        if name in renamed and renamed[name] in old:
            return 'rename'
        if renamed.get(name,name) in expected and renamed.get(name,name) not in old:
            return 'prior'
        return 'other'
    current=dict(before)
    named=[v for v in desired if v is not None]
    seenHints=[]
    receipts=r.get('receipts',[])
    complete=[v for v in receipts if v['status']!='incomplete']
    events=[]
    relevantTargets={}
    for e in goals:
        if e[0] not in ('node','arrow') and e[1]:
            relevantTargets.setdefault(e[0],set()).add(norm(e[1]))
            if e[0]=='rename':
                for p in goals:
                    if p[1]==e[1] and p[0] not in ('node','rename','arrow'):
                        relevantTargets.setdefault(p[0],set()).add(norm(e[2]))
    for position,(c,t) in enumerate(zip(projection['calls'],complete,strict=True),1):
        op=c['type'].removeprefix('tool.draw-')
        args=c['args']
        evidence=t.get('resolution',{})
        hint=evidence.get('hint',{})
        resolved=evidence.get('resolved',{})
        event=dict(position=position,part=c['part'],op=op,args=args,status=t['status'])
        if evidence:
            event.update(decision=evidence['decision'],overrode=evidence.get('overrode',False),
                         reason=evidence.get('reason'),hint=hint,resolved=resolved)
        if t.get('issue'):
            event['issue']=t['issue']
        if op=='node':
            value=c['values'].get('name')
            seenHints.append(value)
            if 'name' in hint:
                assert hint['name']==value
            final=resolved.get('name',value)
            event.update(proposed=value,appliedName=final if t['status']=='changed' else None)
            if t['status']=='changed':
                ids=[x for x in t['rows'] if x in after and x not in current]
                if len(ids)==1:
                    current[ids[0]]=final
                    event['created']=ids[0]
        if op=='find':
            event['matches']=[current.get(k,k) for k in t.get('matches',[])]
        if op=='arrow':
            event['pair']=[current.get(args[key],args[key]) for key in ('from','to')]
        if 'target' in args:
            subject=current.get(args['target'])
            event['subject']=subject
            family=(args.get('property','').removeprefix('p.') if op=='set'
                    else 'size' if op=='scale' else op)
            candidates=relevantTargets.get(family)
            if subject and candidates:
                event['targetResult']=('intendedLabel' if norm(subject) in candidates else
                    'wrongPresent' if normset(current.values())&candidates else 'expectedAbsent')
                event['expectedLabels']=sorted(candidates)
            if op=='rename' and t['status']=='changed':
                current[args['target']]=resolved.get('name',c['values'].get('name'))
        events.append(event)
    chosen=normset(seenHints)
    applied=normset(e['appliedName'] for e in events if e['op']=='node' and e['appliedName'] is not None)
    names=projection.pop('labels')
    projection.pop('calls')
    for proof in names:
        key=norm(proof['label'])
        proof['applied']=key in applied
        proof['visible']=key in made
        proof['reason']=('selected' if key in chosen else 'noSOPSpan' if not proof['spans'] else
                         'availableUnselected' if proof['available']=='yes' else 'pointer'+proof['available'].title())
    arrowGoals=[]
    for i,e in enumerate(goals):
        if e[0]!='arrow':
            continue
        pair=[norm(v) for v in e[1:]]
        gaps=[missing(v) for v in e[1:]]
        additions=[[norm(v) for v in rel] for key,rel in newEdges.items() if key not in oldEdges]
        hit=(pair in additions or (item['fold'] and pair[::-1] in additions))
        if item['hitsRecorded'] is not None:
            hit=item['hitsRecorded'][i]
        reason=('hit' if hit else 'prior' if 'prior' in gaps else 'newNode' if 'newNode' in gaps else
                'rename' if 'rename' in gaps else 'missingOther' if any(gaps) else
                'reversed' if pair[::-1] in additions else
                'noArrowCall' if not any(v['op']=='arrow' for v in events) else 'endpointsPresent')
        arrowGoals.append(dict(pair=e[1:],gaps=gaps,reason=reason))
    extra=[v for v in added if norm(v) not in normset(named)] if None not in desired else added[len(desired):]
    lowerBound=max(0,len(named)-len(seenHints))
    wrong=min(len(named),len(seenHints))-len(normset(named)&chosen)
    assert wrong>=0
    missingBefore=sorted(expected-old)
    requiredPrior=set()
    for e in goals:
        if e[0]=='node':
            continue
        for v in (e[1:] if e[0] in ('arrow','place') else [e[1]]):
            value=renamed.get(norm(v),norm(v))
            if value in expected:
                requiredPrior.add(value)
    return dict(**item,clean=r['clean'],status=r['status'],decisions=r['decisions'],text=r['say'],
        input=sha(r['input'][0].encode()),before=before,after=after,arrowsBefore=oldEdges,arrowsAfter=newEdges,
        omittedPrior=missingBefore,priorNeededMissing=sorted(requiredPrior-old),names=names,creationRequests=len(desired),
        shortestNamedCallDeficit=lowerBound,remainingNameGap=wrong,extra=extra,added=added,
        calls=events,incomplete=[t for t in receipts if t['status']=='incomplete'],edgeGoals=arrowGoals,syntax=projection)


def summarize(data):
    names=[n for row in data for n in row['names']]
    events=[e for row in data for e in row['calls']]
    demand=[r for r in data if r['creationRequests']]
    counts=Counter(e['op'] for e in events)
    entries=[r for r in data if not r['before']]
    node=lambda row:sum(c['op']=='node' for c in row['calls'])
    arrows=[e for r in data for e in r['edgeGoals']]
    return dict(turns=len(data),passedRecorded=sum(r['passRecorded'] for r in data),
        enteringEmpty=len(entries),priorGraphMissing=sum(bool(t['omittedPrior']) for t in data),
        missingRequiredPrior=sum(bool(t['priorNeededMissing']) for t in data),creationTurns=len(demand),
        namesRequested=len(names),anonymousRequested=sum(r['creationRequests'] for r in data)-len(names),
        proposalsOnCreationTurns=sum(node(t) for t in demand),
        underCountTurns=sum(node(t)<t['creationRequests'] for t in demand),
        specifiedNamesMissingByCount=sum(t['shortestNamedCallDeficit'] for t in data),
        missingDespiteRemainingSlots=sum(t['remainingNameGap'] for t in data),
        exactSOPField=sum(t['exactField'] for t in names),inSourcePositions=sum(bool(t['spans']) for t in names),
        offered=Counter(t['available'] for t in names),offeredInCreatingPart=Counter(t['inCreation'] for t in names),
        selected=sum(bool(t['selected']) for t in names),
        namesApplied=sum(t['applied'] for t in names),namesVisible=sum(t['visible'] for t in names),
        gainedByNameResolution=sum(not t['selected'] and t['applied'] for t in names),
        selectedNotApplied=sum(bool(t['selected']) and not t['applied'] for t in names),
        extras=sum(len(t['extra']) for t in data),extraTurns=sum(bool(t['extra']) for t in data),
        unintendedCreationTurns=sum(bool(t['added']) and not t['creationRequests'] for t in data),
        lookup=Counter(t['status'] for t in events if t['op']=='find'),
        targets=Counter(t['targetResult'] for t in events if 'targetResult' in t),
        proposedOperations=counts,arrowRequired=len(arrows),arrowReason=Counter(t['reason'] for t in arrows),
        openingProgram=Counter(' '.join(c['op'] for c in r['calls']) for r in data if r['first']),
        words=distribution([t['syntax'] for t in data],'words'),
        units=distribution([t['syntax'] for t in data],'units'),
        split=sum(t['syntax']['split'] for t in data),ambiguousGrouping=sum(t['syntax']['options']>1 for t in data))


def main():
    parser=ArgumentParser()
    parser.add_argument('--out',type=Path,default=WEB/'results/context/creation101')
    out=parser.parse_args().out
    out.mkdir(parents=True,exist_ok=True)
    register(HERE/'audit.py')
    register(HERE/'common.py')
    tasks=list(examples())
    mapped=project([t['query'] for t in tasks])
    turns=[explain(t,p) for t,p in zip(tasks,mapped,strict=True)]
    tests={k:[t for t in turns if t['suite']==k] for k in ('stories','owner','controls','independent','dependent')}
    tests.update(storyOpenings=[t for t in tests['stories'] if t['first']],
                 storyFollowups=[t for t in tests['stories'] if not t['first']],
                 ownerBlank=[t for t in tests['owner'] if not t['before']],
                 decomposition=[t for t in turns if t['suite'] in ('controls','independent','dependent')])
    report={k:summarize(v) for k,v in tests.items()}
    training,archive=training_audit()
    sourceDigests=dict(sorted(SOURCES.items()))
    artifacts={name:write(out,name,values) for name,values in [
        ('sources.json',sourceDigests),('turns.jsonl.gz',turns),('training.jsonl.gz',archive),
        ('training.json',training),('development.json',report)]}
    receipt=dict(usage='previously visible development results only',policy='wireVSS blend86',
        sha256=WEIGHTS,partition='boundary92',parameters=RULES,recordedTurns=len(turns),
        inputs=len(sourceDigests),files=artifacts)
    write(out,'receipt.json',receipt)
    print(compact(receipt))


if __name__=='__main__':
    main()
