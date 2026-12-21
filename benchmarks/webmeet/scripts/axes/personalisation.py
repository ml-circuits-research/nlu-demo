"""Compare saved profiles with their visitor and with every other development visitor.

No inference, text inspection, score adjustment or training. The model has already
selected the axes. Report both a hypothetical population preference on those same
axes and the exact permutation distribution for the visitor identities.
"""
from pathlib import Path
from collections import Counter
from itertools import permutations
from hashlib import sha256
import json
import sys

def direction(score):
    return (score>3)-(score<3)

def read(folder):
    for f in sorted(folder.glob('agent-*.jsonl')):
        for line in f.read_text().splitlines():
            yield json.loads(line)

def diagnose(path,ref,prior):
    traces=[json.loads(line) for line in path.read_text().splitlines()]
    ids=[t['id'] for t in traces]
    assert sorted(ids)==sorted(ref)
    answer={'file':path.name,'sha256':sha256(path.read_bytes()).hexdigest(),
            'model':traces[0]['model']['sha256'],'ids':ids,'prefixes':{}}
    for r in (1,2,3,5):
        estimates=[t['records'][r-1]['state']['axes'] for t in traces]
        counts=[len(e) for e in estimates]
        hits=[[sum(direction(ref[v][axis])==direction(value) for axis,value in e.items())
               for v in ids] for e in estimates]
        prior_hits=sum(prior[axis]==direction(ref[v][axis]) for v,e in zip(ids,estimates) for axis in e)
        observed=sum(row[j] for j,row in enumerate(hits))
        others=sum(map(sum,hits))-observed
        distribution=Counter(sum(hits[i][j] for i,j in enumerate(order)) for order in permutations(range(len(ids))))
        answer['prefixes'][r]=dict(scored=sum(counts),scoredPerVisitor=counts,
            matched=observed,trainingMajorityHits=prior_hits,otherMatches=others,
            otherComparisons=sum(counts)*(len(ids)-1),matrix=hits,
            permutations=sum(distribution.values()),histogram=distribution,
            atLeastAsMany=sum(n for k,n in distribution.items() if k>=observed))
    return answer

if __name__=='__main__':
    root=Path(__file__).resolve().parents[5]
    corpus=root/'sop-llm-dataset/datasets/profiling'
    split=json.loads((root/'wireVM-webmeet/models/splits.json').read_bytes())['interview']
    visitors=list(read(corpus/'interview-v1'))
    train=set(split['train'])
    if '--additional' in sys.argv:
        visitors.extend(read(corpus/'interview-v4'))
        train.update(split['additionalTrain'])
    training=[v['reference'] for v in visitors if v['id'] in train]
    ref={v['id']:v['reference'] for v in visitors if v['id'] in split['development']}
    assert len(training)==len(train) and not train.intersection(ref)
    # Ties in the modal direction use the first occurrence in training order.
    majority={k:Counter(direction(v[k]) for v in training).most_common(1)[0][0] for k in training[0]}
    folder=Path(sys.argv[1])
    output={'training':sorted(train),'majority':majority}
    for mode in ('toolVSS','wireVSS'):
        output[mode]=diagnose(folder/(mode+'.jsonl'),ref,majority)
        t=output[mode]['prefixes'][5]
        print(folder.parent.name,mode,t['matched'],t['scored'],t['trainingMajorityHits'],t['otherMatches'],t['otherComparisons'],t['atLeastAsMany'],t['permutations'])
    with (folder/'personalisation.json').open('x') as f:
        json.dump(output,f,indent=2)
        f.write('\n')
