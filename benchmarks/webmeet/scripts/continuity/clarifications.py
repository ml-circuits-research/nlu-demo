"""Retrospective breakdown of existing labels and grades, not a new or sealed test."""
from collections import Counter,defaultdict
import gzip,json
from run import HERE,generated,PIN
from data import groups,RESERVED

ASK='tool.dialog-ask'
LINK='tool.draw-ask-link'
PENDING='tool.dialog-pending'
COMPLETE='tool.draw-complete-link'
PICK='tool.dialog-pick'
GENERAL='tool.draw-ask'
def types(r):
    return set(r['calls'].split())&{ASK,LINK,PENDING,COMPLETE,PICK,GENERAL}

def labels(split):
    counts=Counter()
    for group in groups([split]):
        if group[0]['source'] in PIN['weak_labels']:continue
        if split=='train' and any(RESERVED.search(r['calls']) for r in group):continue
        opened={}
        for j,r in enumerate(group):
            if r['example']=='context':continue
            ops=types(r)
            counts.update(ops)
            for ask,close in [(ASK,PENDING),(LINK,COMPLETE)]:
                if ask in ops:opened[ask]=j
                if close in ops and ask in opened:
                    counts[close+'.after.'+str(j-opened.pop(ask))]+=1
    return counts

def grades(mode):
    counts=defaultdict(Counter)
    def credit(key,rows,required=None):
        c=counts[key]
        c['total']+=1
        c['correct']+=int(all(r['ok'] for r in rows))
        if required:c['choseResume']+=int(any(call['type']==required for call in rows[-1]['calls']))
    root=HERE.parents[1]/'results/continuity/full-state'
    with gzip.open(root/f'generated-{mode}.jsonl.gz') as log:
        raw=iter(map(json.loads,log))
        for group in generated():
            rows=[next(raw) for r in group]
            opened={}
            for j,(r,result) in enumerate(zip(group,rows,strict=True)):
                assert (r['session'],int(r['turn']),r['source'])==(result['session'],result['turn'],result['source'])
                if r['example']=='context':continue
                ops=types(r)
                for op in sorted(ops):credit(op,[result],op)
                for ask,close in [(ASK,PENDING),(LINK,COMPLETE)]:
                    if ask in ops:opened[ask]=j
                    if close in ops and ask in opened:
                        start=opened.pop(ask)
                        credit(close+'.withQuestion',rows[start:j+1],close)
                        credit(close+'.after.'+str(j-start),rows[start:j+1],close)
                        if j+1<len(rows) and 'tool.dialog-report' in group[j+1]['calls']:
                            prefix=group[start]['calls'].split('tool.dialog-ask ')[0].rsplit('@',1)[0]
                            assert prefix and group[j+1]['calls'].startswith(prefix)
                            credit(close+'.withNextReport',rows[start:j+2])
        assert next(raw,None) is None
    return counts

if __name__=='__main__':
    print(json.dumps({'trainEditorLabels':labels('train'),'testEditorLabels':labels('test'),
           **{mode:grades(mode) for mode in ('toolVSS','wireVSS')}},indent=2))
