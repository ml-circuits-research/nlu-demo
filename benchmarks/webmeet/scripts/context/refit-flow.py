"""Additional review 25 diagnostic on original visible five-reply transcripts."""
from collections import Counter
from hashlib import sha256
import json
from pathlib import Path
import sys

root = Path(__file__).resolve().parents[2] / 'results/context'
out = root/'refit-flow'
out.mkdir(exist_ok=True)
mode, cohort = sys.argv[1:3]
assert mode in ('wireVSS','toolVSS')
group = dict(interleaved='interleaved-v1',refit16='refit-v1',refit36='refit-36',refit100='refit-100',
             state100='state-100',gain100='gain-100')
suffix = 'copied' if mode=='wireVSS' else 'sum'
files = {}
def read(arm):
    path = root/group[arm]/'visitors'/f'{mode}-{arm}-{suffix}.jsonl'
    data = path.read_bytes()
    files[arm] = dict(source=str(path.relative_to(root)),sha256=sha256(data).hexdigest())
    rows = list(map(json.loads,data.splitlines()))
    assert len(rows)==108 and all(len(v['turns'])==5 for v in rows)
    return rows

def action(t,i=0):
    return t['calls'][i]['type'] if len(t['calls'])>i else '-'

reference=read('interleaved')
current=read(cohort)
counts=Counter()
errors=Counter()
diff=Counter()
transitions=Counter()
details=[]
for x,y in zip(reference,current,strict=True):
    assert x['id']==y['id']
    counts['allFiveCommitted']+=all(t['status']=='committed' for t in y['turns'])
    same=True
    for a,b in zip(x['turns'],y['turns'],strict=True):
        assert (a['turn'],a['input'])==(b['turn'],b['input'])
        counts[b['status']]+=1
        if b['status']=='rejected':
            errors[b['error']]+=1
        if b['decisions']>20:
            counts['over20']+=1
        if b['status']=='committed' and b['closeStatus']=='answered':
            counts['answered']+=1
        pair=(a['calls'][:1],b['calls'][:1])
        both=all(t['decisions']>0 for t in (a,b))
        if both:
            key='equalHistory' if same else 'diverged'
            counts[key]+=1
            if same:
                assert a['question']==b['question']
            transitions[key+' '+action(a,1)+' to '+action(b,1)]+=1
            if action(a)!=action(b):
                counts[key+'FirstTypeChanged']+=1
            if pair[0]!=pair[1]:
                counts[key+'FirstCallChanged']+=1
            if action(a,1)!=action(b,1):
                counts[key+'SecondTypeChanged']+=1
            if same and a['calls']!=b['calls']:
                i=next(j for j in range(max(len(a['calls']),len(b['calls']))) if a['calls'][j:j+1]!=b['calls'][j:j+1])
                what='operation'
                if action(a,i)==action(b,i):
                    left,right=a['calls'][i]['args'],b['calls'][i]['args']
                    what=action(a,i)+' '+','.join(sorted(k for k in left.keys()|right.keys() if left.get(k)!=right.get(k)))
                diff[what]+=1
        wrong=action(b)=='tool.profile-close' and b['calls'][0]['args'].get('question')!=b['question']['id']
        counts['firstCloseOnOtherQuestion']+=wrong
        if wrong or b['status']=='rejected':
            details.append(dict(id=y['id'],turn=b['turn'],equalHistory=same,wrongQuestion=wrong,error=b.get('error'),
                                asked=b['question'],first=b['calls'][:1],control=a['calls'][:1]))
        same=same and a['calls']==b['calls'] and a['status']==b['status'] and a['followUp']==b['followUp'] and a['axes']==b['axes']
report=dict(mode=mode,cohort=cohort,sources=files,counts=counts,errors=errors,firstDifference=diff,
            secondOperation=transitions,failures=details)
record=json.dumps(report,indent=2,sort_keys=True)+'\n'
dest=out/f'{mode}-{cohort}.json'
if '--check' in sys.argv:assert dest.read_text()==record
else:
    with dest.open('x') as f:f.write(record)
    print(mode,cohort,dict(counts),dict(diff))
