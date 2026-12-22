"""Offline three-way controls on training visitors, using the locked component split."""
from collections import Counter, defaultdict
from hashlib import sha256
from pathlib import Path
import json
import math
import subprocess
import sys

base = Path(__file__).resolve().parents[2]
source = base.parents[2]/"sop-llm-dataset/datasets/common/simulation"
results = base/"results/context"
out = results/"grouped-abstention"
digest = lambda b: sha256(b).hexdigest()
sha = lambda s: digest(s.encode())
plan_bytes = (results/"grouped-curve/plan.json").read_bytes()
plan_hash = digest(plan_bytes)
assert plan_hash == "6b0e87f74a92c8d29ae227c0c99dcd933c4775377fbf221e64a3ece97ccf6a44"
plan = json.loads(plan_bytes)
assert plan["split"]=="train" and len(plan["folds"])==184


def data(name):
    b = (source/name).read_bytes()
    assert digest(b)==plan["sources"][str(name)]
    return map(json.loads,b.splitlines())


people = {p["id"]:p for p in data("authors/tables-v1/roster.jsonl")}
rows, syntax = [], []
indices = defaultdict(list)
for suffix in ["008","016","036","056","076","100"]:
    folder = Path("tables/tables-v1/group-"+suffix)
    evidence = {(r["visitor"],r["id"]):r for r in data(folder/"evidence.jsonl")}
    for person in data(folder/"verified.jsonl"):
        v = person["visitor"]
        assert people[v]["split"]=="train" and v not in indices
        for a in person["answers"]:
            axis = a["id"]
            r = evidence[v,axis]
            c = r["claims"][0]
            assert c["primary"] and c["axis"]==axis and c["sheet"]==people[v]["reference"].get(axis)
            assert r["replyHash"]==sha(a["reply"])
            assert r["syntaxHash"]==(sha(a["syntax"]) if a["syntax"] else None)
            target = None
            if c["sheet"] in (1,2,4,5) and c["opusVsSheet"]==c["solVsSheet"]=="agree":
                assert c["pair"]=="agree"
                target = 1 if c["sheet"]>3 else -1
            elif c["sheet"] is None and c["pair"]=="bothAbstain":
                assert c["sol"]==c["opus"]=="abstained"
                target = 0
            indices[v].append(len(rows))
            rows.append(dict(visitor=v,axis=axis,input=r["replyHash"],syntax=r["syntaxHash"],
                             length=r["length"],target=target))
            syntax.append(a["syntax"])
assert len(rows)==5400 and len(indices)==100
assert Counter(r["target"] for r in rows)=={None:1133,0:2019,1:1210,-1:1038}
assert sum(not r["syntax"] and r["target"] is not None for r in rows)==32
index_hash = sha(json.dumps(rows))


def selected(f):
    train, held = [[i for v in f[key] for i in indices[v]] for key in ("train","held")]
    assert not {rows[i]["input"] for i in train} & {rows[i]["input"] for i in held}
    return ([i for i in train if rows[i]["target"] is not None and rows[i]["syntax"]],
            [i for i in held if rows[i]["target"] is not None])


def fit(mode, values, train, test):
    # Build the vocabulary from training rows alone. An unseen count gets only the fitted intercept.
    features = [[len(a)] if a is not None and mode=="count" else a for a in values]
    vocab = {x:j for j,x in enumerate(sorted({x for i in train for x in features[i]}))}
    n = len(train)
    usable = [i for i in test if rows[i]["syntax"]]
    coords = [(j,vocab[x]) for j,i in enumerate(train+usable) for x in features[i] if x in vocab]
    x = torch.sparse_coo_tensor(torch.tensor(coords).T,torch.ones(len(coords),dtype=torch.float64),
                                (n+len(usable),len(vocab))).coalesce()
    y = torch.tensor([rows[i]["target"]+1 for i in train])
    weights = torch.zeros((len(vocab)+1,3),dtype=torch.float64,requires_grad=True)
    opt = torch.optim.LBFGS([weights],line_search_fn="strong_wolfe",max_iter=500,
                            tolerance_grad=1e-8,tolerance_change=1e-11)

    def logits():
        return torch.sparse.mm(x,weights[:-1])+weights[-1]

    def loss():
        opt.zero_grad()
        ce = torch.nn.functional.cross_entropy(logits()[:n],y,reduction="sum")
        cost = ce+.5*weights[:-1].square().sum()
        cost.backward()
        return cost

    opt.step(loss)
    cost = float(loss().detach())
    assert torch.isfinite(weights).all()
    pred = dict(zip(usable,logits()[n:].detach().tolist(),strict=True))
    return dict(size=len(vocab),loss=cost,iterations=opt.state[weights]["n_iter"],
                gradient=float(weights.grad.abs().max()),logits=[pred.get(i) for i in test])


command = sys.argv[1]
assert command in ("audit","fit","report","check")
if command=="audit":
    print(index_hash,len(rows),len([selected(f) for f in plan["folds"]]))
    sys.exit(0)
if command=="fit":
    import torch
    torch.set_num_threads(1)
    torch.set_num_interop_threads(1)
    out.mkdir(exist_ok=True)
    encoder = Path(__file__).with_name("sop-values.mjs")
    stream = "".join(json.dumps(s)+"\n" for s in syntax)
    raw = subprocess.run(["node",encoder],input=stream,text=True,stdout=subprocess.PIPE,check=True).stdout
    config,*values = map(json.loads,raw.splitlines())
    assert len(values)==len(rows)
    assert all((x is None)==(not r["syntax"]) for x,r in zip(values,rows,strict=True))
    with (out/"inputs.json").open("x") as fp:
        json.dump(dict(rows=index_hash,plan=plan_hash,config=config,ids=sha(raw),encoder=digest(encoder.read_bytes()),
                       torch=torch.__version__,counts=[len(x) if x is not None else None for x in values]),fp)
        fp.write("\n")
    with (out/"runs.jsonl").open("x") as fp:
        for f in plan["folds"]:
            train,test = selected(f)
            result = {k:fit(k,values,train,test) for k in ("count","values")}
            fp.write(json.dumps(dict(fold=f["fold"],stage=f["stage"],train=sha(json.dumps(train)),
                                     test=test,results=result))+"\n")
            fp.flush()
            if f["stage"]=="remaining":
                print(f["fold"],flush=True)
    sys.exit(0)

meta = json.loads((out/"inputs.json").read_bytes())
assert meta["rows"]==index_hash and meta["plan"]==plan_hash
assert meta["encoder"]==digest(Path(__file__).with_name("sop-values.mjs").read_bytes())
assert all((n is None)==(not r["syntax"]) for n,r in zip(meta["counts"],rows,strict=True))
seen = defaultdict(set)
cells = defaultdict(Counter)
for f,line in zip(plan["folds"],(out/"runs.jsonl").read_bytes().splitlines(),strict=True):
    run = json.loads(line)
    train,test = selected(f)
    stage = f["stage"]
    assert f["fold"]==run["fold"] and stage==run["stage"]
    assert run["test"]==test and run["train"]==sha(json.dumps(train))
    assert not seen[stage].intersection(test)
    seen[stage].update(test)
    assert set(run["results"])=={"count","values"}
    for mode,fit_log in run["results"].items():
        assert math.isfinite(fit_log["loss"]) and math.isfinite(fit_log["gradient"])
        for i,logits in zip(test,fit_log["logits"],strict=True):
            r = rows[i]
            assert (logits is None)==(not r["syntax"])
            target = r["target"]
            if logits is None:
                label = "unreadable"
            else:
                assert len(logits)==3 and all(map(math.isfinite,logits))
                prediction = logits.index(max(logits))-1
                if target==0:
                    label = "unsupported" if prediction else "passed"
                else:
                    label = "miss" if not prediction else "right" if prediction==target else "opposite"
            for length in ("all",r["length"]):
                counts = cells[stage,mode,length]
                counts["signed" if target else "empty"]+=1
                counts[label]+=1
assert len(seen)==4 and all(len(s)==4267 for s in seen.values())
lines = ["# Abstention and direction in fictional replies","",
         "[Protocol](../../../scripts/context/grouped-abstention.md) · [Split](../grouped-curve/plan.json) · "
         "[Input hashes and sizes](inputs.json) · [Paired fits and logits](runs.jsonl)","",
         "Training split only. A reply is in a held-out visitor group for each prediction. "
         "Count receives only the number of SOP value IDs. Values receives their histogram. "
         "Signed on evidence includes opposite signs. Signed on empty is unsupported. "
         "Abstentions on directional replies are misses. Missing readings count in the reference columns only "
         "and appear separately under unreadable. No VSS action is executed.","",
         "| Train | Features | Length | Directional | Right | Opposite | Miss | Signed on evidence | Empty | Unsupported | Passed | Signed on empty | Unreadable |",
         "|---|---|---|"+"---:|"*10]
for stage in seen:
    for mode in ("count","values"):
        for length in ("all","short","medium","long"):
            c = cells[stage,mode,length]
            signed = c["right"]+c["opposite"]
            assert c["signed"]+c["empty"]==signed+c["miss"]+c["passed"]+c["unsupported"]+c["unreadable"]
            size = "94–98" if stage=="remaining" else stage
            lines.append(f"| {size} | {mode} | {length} | {c['signed']} | {c['right']} | {c['opposite']} | "
                         f"{c['miss']} | {signed/c['signed']:.1%} | {c['empty']} | {c['unsupported']} | "
                         f"{c['passed']} | {c['unsupported']/c['empty']:.1%} | {c['unreadable']} |")
report = "\n".join(lines)+"\n"
if command=="check":
    assert (out/"README.md").read_text()==report
else:
    with (out/"README.md").open("x") as fp:
        fp.write(report)
