"""Frozen activations only. Submit the fit to pworker. Write every prediction once."""
import base64
from hashlib import sha256
import json
from pathlib import Path
import sys
import torch

base = Path(__file__).resolve().parents[2]/"results/context"
name = sys.argv[1]
folder = base/"state-probe"/name
reader = base/"sop-values/size-0"
words = base/"word-count/size-0"
digest = lambda b: sha256(b).hexdigest()
load = lambda path: json.loads(path.read_bytes())
lines = lambda path: [json.loads(line) for line in path.read_bytes().splitlines()]
script = digest(Path(__file__).with_suffix(".mjs").read_bytes())
weights = load(base/"consensus-v1/visitors"/(name+".summary.json"))["weights"]


def panel(source, count):
    path = folder/(source+"-0.jsonl")
    rows = lines(path)
    assert len(rows) == count == len(set((r["i"], r["j"]) for r in rows))
    assert all(r["source"] == source and r["name"] == name and r["weights"] == weights and r["code"] == script for r in rows)
    return rows, digest(path.read_bytes())


def fit(field, train, dev):
    def matrix(rows):
        raw = bytearray().join(base64.b64decode(row[field]["state"], validate=True) for row in rows)
        x = torch.frombuffer(raw, dtype=torch.float32).view(len(rows), 192).double()
        assert torch.isfinite(x).all()
        return x
    x = matrix(train)
    y = torch.tensor([int(row["expected"] > 0) for row in train], dtype=torch.float64)
    w = torch.zeros(193, dtype=torch.float64, requires_grad=True)
    opt = torch.optim.LBFGS([w], line_search_fn="strong_wolfe", max_iter=500, tolerance_grad=1e-8, tolerance_change=1e-11)

    def loss():
        opt.zero_grad()
        cost = torch.nn.functional.binary_cross_entropy_with_logits(x @ w[:-1]+w[-1], y, reduction="sum")
        cost = cost + .5*w[:-1].square().sum()
        cost.backward()
        return cost

    opt.step(loss)
    cost = loss().item()
    selected = [row for row in dev if row[field] is not None]
    with torch.no_grad():
        z = matrix(selected) @ w[:-1]+w[-1]
        assert torch.isfinite(z).all()
        logits = z.tolist()
        trained = int((((x @ w[:-1]+w[-1]) > 0) == y).sum())
    for row, value in zip(selected, logits, strict=True):
        row[field]["logit"] = value
    return dict(train=len(train), high=int(y.sum()), chosen=len(selected), trainingCorrect=trained, loss=cost,
                gradient=w.grad.abs().max().item(), iterations=opt.state[w]["n_iter"], coefficients=w.tolist())


train, h1 = panel("train", 402)
dev, h2 = panel("development", 540)
training = digest(json.dumps([(r["input"],r["expected"]) for r in train]).encode())
assert training == load(reader/"manifest.json")["train"] == load(words/"manifest.json")["results"]["visible"]["trainDigest"]
assert not {r["input"] for r in train} & {r["input"] for r in dev}
fits = {k: fit(k, train, dev) for k in ("standard", "context")}
results = []
for r, ref in zip(dev, lines(reader/"visible.jsonl")[:540], strict=True):
    assert r["input"] == ref["input"] and r["expected"] == ref["expected"]
    record = dict(i=r["i"], j=r["j"], input=r["input"], expected=r["expected"], word=ref["word"], sop=ref["prediction"],
                  status=r["status"], position=r.get("position"), score=r.get("score"))
    for k in ("standard", "context"):
        record[k] = None if r[k] is None else r[k]["logit"]
    if r["standard"]:
        record["supplied"] = [int(max(scores, key=scores.get).split(".")[1]) for scores in r["standard"]["logits"]]
    results.append(record)
raw = "".join(json.dumps(row)+"\n" for row in results)
meta = dict(name=name, weights=weights, script=script, training=training, features=dict(train=h1, development=h2),
            predictions=digest(raw.encode()), fits=fits)
with (folder/"predictions.jsonl").open("x") as f:
    f.write(raw)
with (folder/"fit.json").open("x") as f:
    f.write(json.dumps(meta, indent=2)+"\n")
print(name, [(k, v["chosen"], v["trainingCorrect"], v["gradient"]) for k,v in fits.items()])
