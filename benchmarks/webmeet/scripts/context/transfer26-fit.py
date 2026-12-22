"""Fit independent CPU probes on identical approved pairs, never on transfer answers."""
from tabledata import tables, encode, sha, digest, simulation, results, base
from pathlib import Path
from collections import Counter
import gzip
import json
import runpy
import sys
import torch
from torch.nn.functional import binary_cross_entropy_with_logits, cross_entropy

torch.set_num_threads(1)
torch.set_num_interop_threads(1)
here = Path(__file__).resolve().parent
probes = runpy.run_path(str(here/'word-count.py'))
models = base.parents[2]/'wireVM-webmeet'
sys.path.insert(0,str(models/'tools/context'))
from fit import unpack

folder = base/'cases/context/transfer26'
out = results/'transfer26'
out.mkdir(exist_ok=True)
read = lambda path:list(map(json.loads,path.read_bytes().splitlines()))
order = read(folder/'order.jsonl')
written = {sha(r['reply']):r['reply'] for part in 'abc' for r in read(folder/(part+'.jsonl'))}
readings = sorted([r for shard in (0,1) for r in read(folder/f'syntax-{shard}-of-2.jsonl')],key=lambda r:r['i'])
assert len(readings) == len(written) == len(order) == 216
assert all(r['input'] == t['input'] and r['i'] == i for i,(r,t) in enumerate(zip(readings,order)))
assert not set(written) & {r['input'] for r in tables()}
test = [r['syntax'] for r in readings]
train = []
for group in ["consensus-v1"]+[f"tables-v1-{n:03}" for n in [8,16,36,56,76,100]]:
    path = simulation/'batches'/group
    blob = gzip.decompress((path/'records.jsonl.gz').read_bytes())
    assert digest(blob) == json.loads((path/'manifest.json').read_bytes())['sha256']
    for session in map(json.loads,blob.splitlines()):
        assert session['accepted'] and session['split']=='train'
        for t in session['turns']:
            assert sha(t['say']) not in written
            for step in t['steps']:
                a = step['call']['args']
                if a.get('axis') == 'axis.'+t['open']['axis'] and 'score' in a:
                    score = int(a['score'].split('.')[1])
                    if score != 3:
                        train.append((t['say'],1 if score>3 else -1,t['syntax']))
assert len(train)==3029 and [(t,y) for t,y,_ in train]==probes['approved'](100)[0]
values, meta = encode([s for _,_,s in train]+test)
n = len(train)
assert all(values[:n])
targets = torch.tensor([int(y>0) for _,y,_ in train],dtype=torch.float64)
log = dict(order=digest((folder/'order.jsonl').read_bytes()),input=meta,torch=torch.__version__,
           train=sha(json.dumps([(sha(t),y) for t,y,_ in train])),trainingRows=n)
pred = [dict(input=t['input']) for t in order]


def matrix(ids):
    coords = [(i,k) for i,seq in enumerate(ids) for k in (seq or [])]
    return torch.sparse_coo_tensor(torch.tensor(coords).T,torch.ones(len(coords),dtype=torch.float64),
                                   (len(ids),16384)).coalesce()


def fit(name, x, y, classes=1):
    size = x.shape[1]
    weights = torch.zeros((size+1,classes),dtype=torch.float64,requires_grad=True)
    opt = torch.optim.LBFGS([weights],line_search_fn="strong_wolfe",max_iter=500,
                            tolerance_grad=1e-8,tolerance_change=1e-11)
    def logits():
        return x @ weights[:-1]+weights[-1]

    def loss():
        opt.zero_grad()
        z = logits()[:len(y)]
        ce = (binary_cross_entropy_with_logits(z.flatten(),y,reduction='sum') if classes==1
              else cross_entropy(z,y,reduction='sum'))
        cost = ce+.5*weights[:-1].square().sum()
        cost.backward()
        return cost
    opt.step(loss)
    log[name] = dict(iterations=opt.state[weights]['n_iter'],loss=float(loss().detach()),
                     gradient=float(weights.grad.abs().max()),trainingRows=len(y))
    assert torch.isfinite(weights).all()
    for record,s,raw in zip(pred,test,logits()[len(y):].detach().tolist(),strict=True):
        record[name] = (raw[0] if classes==1 else raw) if s else None
    print(name,log[name],flush=True)


log['words'],rows = probes['fit']([(t,y) for t,y,_ in train],
    [dict(input=t['input'],text=written[t['input']]) for t in order])
for record,row in zip(pred,rows,strict=True):
    assert record['input']==row['input']
    record['words']=row['logit']
counts=matrix(values)
fit('ids',counts,targets)
for mode,suffix in [('toolVSS','sum'),('wireVSS','copied')]:
    path=models/'models'/mode/'weights/candidates/refit-100'/f'{mode}-refit100-{suffix}.zip'
    info,parameters=unpack(path)
    pin=digest(path.read_bytes())
    assert pin==json.loads(path.with_suffix('.json').read_bytes())['sha256']
    assert info['simulation']['inputSHA']==sha(json.dumps(values[:n]))
    log[mode+'Archive']=pin
    current=torch.nn.Embedding.from_pretrained(parameters['current.weight'])
    pooled=torch.stack([current(torch.tensor(v or [],dtype=torch.long)).sum(0) for v in values]).double()
    assert torch.isfinite(pooled).all()
    fit(mode+'Pooled',pooled,targets)
    std,mu=torch.std_mean(pooled[:n],dim=0,correction=0)
    fit(mode+'Standardized',(pooled-mu)/torch.where(std>0,std,1),targets)

# Same three-way features and objective as the earlier visitor-grouped reference.
accepted = [r for r in tables() if r['primary'] is not None and r['syntax']]
assert len(accepted)==4235
features,log['threeWayInput']=encode([r['syntax'] for r in accepted]+test)
fit('threeWay',matrix(features),torch.tensor([r['primary']+1 for r in accepted]),3)
log['classCounts']=dict(Counter(r['primary'] for r in accepted))
for path,body in [('probes.jsonl',''.join(json.dumps(r)+'\n' for r in pred)),
                  ('fit.json',json.dumps(log,indent=2)+'\n')]:
    with (out/path).open('x') as fp:
        fp.write(body)
