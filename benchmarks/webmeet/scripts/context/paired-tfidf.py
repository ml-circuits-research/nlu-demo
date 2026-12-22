"""Internal control, with the reader settings in R22.5. No VSS code or inference."""
from collections import Counter, defaultdict
from pathlib import Path
import json
import math
import random
import runpy
import sys
import torch

shared = runpy.run_path(str(Path(__file__).with_name("word-count.py")))
source = shared["SIM"]
read, lines, digest = (shared[k] for k in ["read","lines","digest"])
n = int(sys.argv[1])
sizes = {16:[4,8],36:[4,8,16,32],100:[4,8,16,32,64]}[n]
out = Path(__file__).resolve().parents[2]/"results/context/paired-tfidf"/f"size-{n}"
out.mkdir(parents=True)
sheets = lines(read(source/"authors/tables-v1/roster.jsonl","46d56076307dee36feb6984dd84e0dc43ba8e9da25e3ecb4daaad657c5de5e6d"))
index = {r["id"]:r for r in sheets}
by_pair = defaultdict(list)
observations = {}
for k in shared["GROUPS"]:
    if k>n:
        break
    path = source/f"tables/tables-v1/group-{k:03}/verified.jsonl"
    for r in lines(read(path)):
        i = r["visitor"]
        person = index[i]
        assert person["split"]=="train" and i not in observations
        by_pair[person["pair"]].append(i)
        observations[i]=[]
        for item in r["answers"]:
            score = person["reference"].get(item["id"])
            if score not in (1,2,4,5):
                continue
            observations[i].append((dict(visitor=i,axis=item["id"],input=digest(item["reply"]),
                                         length=shared["bucket"](len(item["reply"].split())),expected=1 if score>3 else -1),
                                    shared["vectorize"](item["reply"])))
assert len(observations)==n and all(len(pair)==2 for pair in by_pair.values())


def fit(train_ids, test_ids):
    train = [r for v in train_ids for r in observations[v]]
    test = [r for v in test_ids for r in observations[v]]
    assert not set(train_ids)&set(test_ids)
    assert not {r["input"] for r,_ in train}&{r["input"] for r,_ in test}
    df = Counter(t for _, x in train for t in x)
    lookup = {t:(i,1+math.log((len(train)+1)/(m+1))) for i,(t,m) in enumerate(df.items())}

    def vectorize(rows):
        ix, values = [], []
        for i,(_,raw) in enumerate(rows):
            a = [(lookup[t][0], (1+math.log(count))*lookup[t][1]) for t,count in raw.items() if t in lookup]
            norm = math.sqrt(sum(x*x for _,x in a))
            ix.extend((i,j) for j,_ in a)
            values.extend(x/norm for _,x in a)
        return torch.sparse_coo_tensor(torch.tensor(ix,dtype=torch.long).reshape(-1,2).t(),
            torch.tensor(values,dtype=torch.float64),(len(rows),len(df))).coalesce()
    x = vectorize(train)
    y = torch.tensor([int(r["expected"]>0) for r,_ in train],dtype=torch.float64)
    assert 0<y.sum()<len(train)
    b = torch.where(y.bool(),len(train)/(2*y.sum()),len(train)/(2*(len(train)-y.sum())))
    w = torch.zeros(len(df)+1,dtype=torch.float64,requires_grad=True)
    opt = torch.optim.LBFGS([w],line_search_fn="strong_wolfe",max_iter=500,tolerance_grad=1e-8,tolerance_change=1e-11)

    def logit(m):
        return torch.sparse.mm(m,w[:-1,None]).flatten()+w[-1]

    def objective():
        opt.zero_grad()
        loss = torch.nn.functional.binary_cross_entropy_with_logits(logit(x),y,weight=b,reduction="sum")
        loss = loss + .5*w[:-1].square().sum()/10
        loss.backward()
        return loss
    opt.step(objective)
    loss = objective().item()
    with torch.no_grad():
        logits=logit(vectorize(test))
        assert torch.isfinite(logits).all()
    predictions = [{**r,"logit":z,"prediction":1 if z>0 else -1} for (r,_),z in zip(test,logits.tolist(),strict=True)]
    return dict(train=train_ids,test=test_ids,terms=len(df),loss=loss,iterations=opt.state[w]["n_iter"],
                gradient=w.grad.abs().max().item(),rows=len(train),high=int(y.sum()),predictions=predictions)


torch.set_num_threads(1)
rng=random.Random(731)
with (out/"runs.jsonl").open("x") as f:
    for repeat in range(10):
        pairs=list(by_pair)
        rng.shuffle(pairs)
        people=[i for pair in pairs for i in by_pair[pair]]
        for size in sizes:
            result=fit(people[:size],people[-4:])
            f.write(json.dumps(dict(repeat=repeat,size=size,**result))+"\n")
            f.flush()
        print(n,repeat,flush=True)
