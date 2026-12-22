"""Recount archived predictions. Pair outcomes by case, resample whole visitors."""
import json,sys,random,hashlib
from collections import Counter
from pathlib import Path

base=Path(__file__).resolve().parents[3]
dest=base/'results/context/exchanges'
source=base.parents[2]/'wireVM-webmeet'
read=lambda f:json.loads(f.read_bytes())
rows=lambda f:list(map(json.loads,f.read_bytes().splitlines()))
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
ref={(r['visitor'],r['turn']):r for r in rows(base/'cases/context/verification/confirmed.jsonl')}
assert len(ref)==540 and sum(x['result']=='confirmed' for x in ref.values())==497
ledger=read(source/'tests/lineage/simulation/exchanges/training.json')
codes=['toolVSS','wireVSS']
names={1:'World',2:'Requests',3:'Conversation',4:'World + conversation',5:'World + requests'}
def panel(folder):
    d=dest/folder
    md=read(d/'training.json')
    k=md['params']
    w=md['sha256']
    assert k['totalTurns']==9822 and k['passes']==len(md['log'])==5
    assert all(t['decisions']==29871 for t in md['log'])
    assert k['trace']==ledger[k['inputCondition']]['sha256']
    assert k['menu']==ledger[k['inputCondition']]['menu']
    assert read(d/'check.jsonl')['equal']==('outputAddresses' in k)
    hashes={f.name:sha(f) for f in sorted(d.glob('*.json*'))}
    def records(name,count):
        rr=rows(d/(name+'.jsonl'))
        assert len(rr)==count and all(r['weights']==w for r in rr)
        return rr
    vmeta=read(d/'visitors.summary.json')
    assert vmeta['weights']==w and vmeta['results']==hashes['visitors.jsonl']
    c=Counter()
    effects={s:{} for s in ('direction','afterFirst','board','interruption','return','single','multi')}
    people=rows(d/'visitors.jsonl')
    assert len(people)==len(set(v['id'] for v in people))==108
    for v in people:
        i=v['id']
        assert len(v['turns'])==5
        for t in v['turns']:
            j=t['turn']
            key=ref[i,j]
            assert key['input']==t['input'] and key['axis']==t['expected']['axis']
            c[t['status']]+=1
            c['over20']+=t['decisions']>20
            if j==5:c['finished']+=t['status']=='committed'
            if key['result']!='confirmed':continue
            allowed=t['status']=='committed' and t['decisions']<=20
            def label(value):
                if not allowed or value in (None,3):return 0
                return key['author']*(1 if value>3 else -1)
            s=label(t['score'])
            c['right']+=s==1
            c['opposite']+=s==-1
            c['other']+=s==0
            c['end']+=label(v['final']['axes'].get(key['axis']))==1
            effects['direction'].setdefault(i,[]).append(int(s==1))
            if j>1:
                effects['afterFirst'].setdefault(i,[]).append(int(s==1))
                c['afterFirst']+=s==1
                c['later']+=1
    assert c['right']+c['opposite']+c['other']==497
    for t in records('diagram',300):
        c['board']+=t['pass']
        c['boardAccepted']+=t['accepted']
        c['board_'+t['group']]+=t['pass']
        effects['board'][t['id']]=[int(t['pass'])]
    for t in records('interruptions',108):
        assert t['assignment']=='eebd6cccf3c7787e28d6f9178076c42d8e107a0b640994e34d3bf62d545a2b7b'
        r=t['open']
        ok=r['invoked'] and not r['error'] and r['boardMatches']
        c['open']+=ok
        c['openProfileChanged']+=r['profileChanged']
        b=t['blank']
        c['blank']+=b['invoked'] and not b['error'] and b['boardMatches']
        reply=t['reply']
        c['lost']+=not reply and not t['readerFailure']
        score=reply and not reply['error'] and reply['invoked'] and reply['score']
        correct=bool(score and score!=3 and (1 if score>3 else -1)==t['expected'])
        c['return']+=correct
        c['oppositeReturn']+=bool(score and score!=3 and not correct)
        c['both']+=ok and correct
        effects['interruption'].setdefault(t['drawing'],[]).append(int(ok))
        effects['return'].setdefault(t['drawing'],[]).append(int(correct))
    assert len(effects['interruption'])==32
    kn=next(iter(read(d/'knowledge.json').values()))
    assert kn['weights']==w and hashes['knowledge.jsonl']==kn['sha256']
    for t,target in zip(records('knowledge',246),rows(base/'cases/conversations/knowledge.jsonl'),strict=True):
        assert t['id']==target['id']
        key='multi' if len(t['turns'])>1 else 'single'
        flags=[]
        for predicted,actual in zip(t['turns'],target['turns'],strict=True):
            assert predicted['say']==actual['say']
            expected=actual['answer']
            ok=predicted['invoked'] and predicted['status']!='refused' and predicted.get('raw')==expected
            ok=bool(ok and ('[' not in expected or (predicted['knowledge'] and predicted['sources'])))
            flags.append(ok)
            c[key+'Turns']+=ok
        c[key]+=all(flags)
        effects[key][t['id']]=[int(all(flags))]
    assert c['multi']==kn['complete']['mixed'] and c['single']==kn['complete']['single']
    assert c['multiTurns']==kn['groups']['mixed']['withEvidence']
    return {'sha256':w,'initial':k['init'],'files':hashes,'counts':dict(c)},effects

def compare(a,b):
    assert a.keys()==b.keys()
    rng=random.Random(731)
    delta=[]
    wins=losses=0
    for i in a:
        ds=[x-y for x,y in zip(a[i],b[i],strict=True)]
        wins+=ds.count(1)
        losses+=ds.count(-1)
        delta.append((sum(ds),len(ds)))
    estimates=[]
    for _ in range(4000):
        ds,ns=zip(*rng.choices(delta,k=len(delta)))
        estimates.append(100*sum(ds)/sum(ns))
    estimates.sort()
    return dict(wins=wins,losses=losses,intervalPP=[round(estimates[i],1) for i in (100,3899)])
def make(indices):
    allrows={}
    effects={}
    summaries={}
    for m in codes:
        initial=set()
        for i in indices:
            folder='-'.join([m,'input'+str(i),'sum' if m=='toolVSS' else 'copied'])
            allrows[folder],effects[m,i]=panel(folder)
            initial.add(allrows[folder]['initial'])
        assert len(initial)==1
        for a,b in [(5,1),(4,5),(4,1),(3,2),(4,3)]:
            if not {a,b}<=set(indices):continue
            summaries[f'{m} {a}-{b}']={k:compare(v,effects[m,b][k]) for k,v in effects[m,a].items()}
    return dict(split='development',arms=allrows,pairs=summaries)
if __name__=='__main__':
    if '--one' in sys.argv:
        print(json.dumps(panel(sys.argv[-1])[0]['counts']))
    else:
        group='primary' if '--primary' in sys.argv else 'five'
        report=make([1,5,4] if group=='primary' else [1,5,4,2,3])
        path=dest/(group+'.json')
        text=json.dumps(report,indent=2)+'\n'
        if '--check' in sys.argv:assert path.read_text()==text
        else:
            with path.open('x') as f:f.write(text)
        for f,r in report['arms'].items():print(f,{k:r['counts'][k] for k in ('right','opposite','afterFirst','finished','board','open','return','single','multi')})
