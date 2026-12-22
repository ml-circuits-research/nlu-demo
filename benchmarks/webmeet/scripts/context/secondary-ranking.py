"""Independent axis-ranking control with no policy integration."""
from tabledata import tables, encode, plan, results, sha
import json
import sys

rows = tables()
out = results/'secondary-ranking'
test_people = {f'table-{i:03}' for i in range(17,37)}
excluded = {v for c in plan['components'] if set(c)&test_people for v in c}
people = {r['visitor'] for r in rows}
stages = {16:{f'table-{i:03}' for i in range(1,17)},76:people-excluded}
axes = sorted({r['axis'] for r in rows})
test = [i for i,r in enumerate(rows) if r['visitor'] in test_people]
assert len(axes)==54 and len(test)==1080
assert sum(len(rows[i]['secondary']) for i in test) == 673
for count,group in stages.items():
    assert len(group)==count and not (excluded & group)
    assert not {r['input'] for r in rows if r['visitor'] in group} & {rows[i]['input'] for i in test}


def fit(mode, group, values):
    train = [i for i,r in enumerate(rows) if r['visitor'] in group and r['secondary'] and r['syntax']]
    features = {'prior':lambda i:[], 'question':lambda i:[rows[i]['axis']], 'reply':lambda i:values[i] or []}[mode]
    columns = {k:j+1 for j,k in enumerate(sorted(set(k for i in train for k in features(i))))}
    coords = [(j,0) for j in range(len(train+test))]
    coords.extend((j,columns[k]) for j,i in enumerate(train+test) for k in features(i) if k in columns)
    x = torch.sparse_coo_tensor(torch.tensor(coords).T,torch.ones(len(coords),dtype=torch.float64),
                                (len(train+test),len(columns)+1)).coalesce()
    target = torch.tensor([[int(a in rows[i]['secondary']) for a in axes] for i in train],dtype=torch.float64)
    w = torch.zeros((x.shape[1],54),dtype=torch.float64,requires_grad=True)
    opt = torch.optim.LBFGS([w],line_search_fn='strong_wolfe',max_iter=500,
                            tolerance_grad=1e-8,tolerance_change=1e-11,history_size=10)
    def closure():
        opt.zero_grad()
        z = torch.sparse.mm(x,w)[:len(train)]
        loss = -(target*z.log_softmax(dim=1)).sum()+.5*w.square().sum()
        loss.backward()
        return loss

    opt.step(closure)
    info = dict(mode=mode,visitors=sorted(group),claims=int(target.sum()),train=sha(json.dumps(train)),
                loss=float(closure().detach()),iterations=opt.state[w]['n_iter'],gradient=float(w.grad.abs().max()))
    assert torch.isfinite(w).all()
    order = torch.sparse.mm(x,w)[len(train):].detach().argsort(descending=True,stable=True).tolist()
    predictions = []
    for i,order_i in zip(test,order,strict=True):
        r = rows[i]
        ranking = [axes[k] for k in order_i if axes[k]!=r['axis']] if r['syntax'] else []
        rank = next((n+1 for n,a in enumerate(ranking) if a in r['secondary']),None)
        predictions.append([r['input'],ranking[0] if ranking else None,rank])
    return dict(info=info, predictions=predictions)


modes = ['prior','question','reply']
command = sys.argv[1]
if command=='fit':
    import torch
    torch.set_num_threads(1)
    torch.set_num_interop_threads(1)
    values,meta = encode([r['syntax'] for r in rows])
    out.mkdir(exist_ok=False)
    for count,group in stages.items():
        for mode in modes:
            run = fit(mode,group,values)
            run['meta']=meta
            with (out/f'{count}-{mode}.json').open('x') as f:
                json.dump(run,f)
                f.write('\n')
            print(count,mode,run['info']['iterations'],flush=True)
    sys.exit(0)
assert command in ['report','check']
table = ['# Conditional choice of another dimension','',
    '[Protocol](../../../scripts/context/secondary-ranking.md). The same 1,080 replies from visitors 17–36 of the training set. '
    'Only rows with at least one approved additional label enter the top choice and mean reciprocal rank denominators. '
    'Missing syntax earns zero. All predictions are retained. The models are forced to name one additional axis. '
    'These results cannot be read as VSS accuracy.','',
    '| Training visitors | Features | Length | Replies | With label | First choice correct | Mean reciprocal rank |',
    '|---|---|---|---:|---:|---:|---:|']
for count,group in stages.items():
    for mode in modes:
        path=out/f'{count}-{mode}.json'
        data=json.loads(path.read_bytes())
        assert data['info']['visitors']==sorted(group)
        for length in ['all','short','medium','long']:
            reciprocal=[]
            n=0
            for i,(key,first,rank) in zip(test,data['predictions'],strict=True):
                r=rows[i]
                assert key==r['input'] and first!=r['axis'] and (first in r['secondary'])==(rank==1)
                if length=='all' or r['length']==length:
                    n+=1
                    if r['secondary']:
                        reciprocal.append(1/rank if rank else 0)
            mean=f'{sum(reciprocal)/len(reciprocal):.4f}' if reciprocal else '—'
            table.append(f'| {count} | [{mode}]({path.name}) | {length} | {n} | {len(reciprocal)} | {reciprocal.count(1)} | {mean} |')
text='\n'.join(table)+'\n'
if command=='report':
    with (out/'README.md').open('x') as f:
        f.write(text)
else:
    assert (out/'README.md').read_text()==text
