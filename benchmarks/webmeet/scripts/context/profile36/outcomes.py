"""Keep exact tool questions and separate first choices from full outcomes."""
from collections import Counter
from hashlib import sha256
import json


def record(spec,r,kind,blank):
    allowed=not r.get('error') and 0<r['decisions']<=20
    if not blank:
        assert allowed==r['valid']
    first=r['first']['op']
    question=r.get('question') or ''
    obs=len(r.get('observations',[]))
    board='scene' in r if blank else r['boardChanged']
    # Descriptive follow-up after seeing empty-world edits. Keep the original
    # scene digest test intact and count revision-only edits separately.
    revision_only=False
    if kind!='active' and board:
        restored={**r['scene'],'revision':0}
        encoded=json.dumps([restored,None],separators=(',',':'),ensure_ascii=False)
        revision_only=sha256(encoded.encode()).hexdigest()==r['before']
    closed=bool(r.get('closed'))
    reply=r.get('response') or ''
    effects=bool(question or obs or board or closed)
    if not allowed:outcome='rejected'
    elif question:outcome='asked'
    elif board:outcome='board'
    elif obs:outcome='scored'
    elif closed:outcome='closed'
    elif reply:outcome='replyOnly'
    else:outcome='noEffect'
    return dict(kind=kind,key=spec['key'],category=spec.get('category'),first=first,
                firstStop=first=='STOP',outcome=outcome,question=question,reply=reply,
                error=r.get('error'),board=board,scores=obs,closed=closed,revisionOnly=revision_only,
                noStateChange=allowed and not effects,decisions=r['decisions'])


def summarize(rows,traces):
    records=[]
    for spec,r in zip(rows,traces,strict=True):
        assert r['key']==spec['key'] and r['input']==spec['hash']
        if 'axis' in spec:
            records.append(record(spec,r,'active',False))
            records.append(record(spec,r['blank'],'blank',True))
        else:
            kind='node' if spec['category']=='drawing' else 'social'
            records.append(record(spec,r,kind,False))
    groups={}
    for kind,n in [('active',144),('blank',144),('social',18),('node',6)]:
        items=[r for r in records if r['kind']==kind]
        assert len(items)==n
        groups[kind]=dict(first=Counter(r['first'] for r in items),
                          outcome=Counter(r['outcome'] for r in items),
                          errors=Counter(r['error'] for r in items if r['error']),
                          questions=Counter(r['question'] for r in items if r['outcome']=='asked'),
                          firstStop=sum(r['firstStop'] for r in items),
                          noStateChange=sum(r['noStateChange'] for r in items),
                          anyScore=sum(bool(r['scores']) for r in items),
                          revisionOnly=sum(r['revisionOnly'] for r in items),
                          anyBoard=sum(r['board'] for r in items))
    return groups,records


def store(folder,records,check):
    path=folder/'outcomes.jsonl'
    body=''.join(json.dumps(item,sort_keys=True,separators=(',',':'))+'\n' for item in records)
    if check:
        assert path.read_text()==body
    else:
        with path.open('x') as f:f.write(body)
    return path
