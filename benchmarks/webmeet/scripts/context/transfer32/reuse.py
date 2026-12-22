"""Post-hoc support check for repeated addresses, using only stored labels and calls."""
from pathlib import Path
from base64 import b64decode
from hashlib import sha256
import copy
import json
import struct
import sys

web=Path(__file__).resolve().parents[3]
repo=web.parents[2]/'wireVM-webmeet'
results=web/'results/context'
out=results/'transfer32/reuse.json'


def rows(path):
    return list(map(json.loads,path.read_bytes().splitlines()))


def inspect():
    analysis={'scope':'Post-hoc diagnosis only. The locked grades are unchanged. No causal claim.',
              'labels':{},'coefficients':{},'interruptionLosses':{}}
    for tranche in ('base','expanded'):
        path=repo/'tests/lineage/simulation/roles32'/tranche/f'toolVSS-{tranche}-731.slots.jsonl'
        raw=rows(path)
        entry=analysis['labels'][tranche]=dict(sha256=sha256(path.read_bytes()).hexdigest())
        for context in ('current','prior'):
            available=[q for q in raw if set(q[context]).intersection([q['good'],*q['peers']])]
            entry[context]=dict(available=len(available),reused=sum(q['good'] in q[context] for q in available))
    for mode in ('toolVSS','wireVSS'):
        name=mode+'-transfer32-expanded-linked'
        source=repo/'models'/mode/'weights/candidates/transfer32'/(name+'.json')
        cfg=json.loads(source.read_bytes())
        assert cfg['params']['slots']==analysis['labels']['expanded']['sha256']
        tensor=cfg['binding']
        coordinate=[-1,-1,0,2]
        i=tensor['coordinates'].index(coordinate)
        value=struct.unpack_from('<f',b64decode(tensor['float32le']),4*i)[0]
        analysis['coefficients'][mode]=dict(coordinate=coordinate,sharedPrior=value,digest=cfg['params']['coefficients'])
        for seed in (731,732,733):
            old=rows(results/'roles32'/f'{mode}-roles32-expanded-linked-{seed}'/'interruptions.jsonl')
            new=rows(results/'transfer32'/f'{name}-{seed}'/'interruptions.jsonl')
            assert len(old)==len(new)==108
            failures=[]
            changed=[]
            for original,after in zip(old,new,strict=True):
                assert original['id']==after['id'] and original['goal']==after['goal']
                x=original['open']
                y=after['open']
                if not x['boardMatches'] or x['error'] or (y['boardMatches'] and not y['error']):continue
                failures.append(original['id'])
                if len(x['calls'])!=2 or len(y['calls'])!=2:continue
                a,b=x['calls']
                prev=a['args'].get('target')
                if prev is None or prev!=b['args'].get('target'):continue
                modified=copy.deepcopy(y['calls'])
                if 'target' not in modified[1]['args'] or modified[1]['args']['target']==prev:continue
                modified[1]['args']['target']=prev
                if modified==x['calls']:changed.append(original['id'])
            analysis['interruptionLosses'][f'{mode}-{seed}']=dict(
                boardLoss=failures,onlyDifferenceSecondTargetNoLongerRepeated=changed)
    return analysis


if __name__=='__main__':
    data=inspect()
    if '--check' in sys.argv:
        assert data==json.loads(out.read_bytes())
    else:
        with out.open('x') as f:
            json.dump(data,f,indent=2)
            f.write('\n')
    print(data['labels'])
    for k,d in data['interruptionLosses'].items():
        print(k,len(d['boardLoss']),len(d['onlyDifferenceSecondTargetNoLongerRepeated']))
