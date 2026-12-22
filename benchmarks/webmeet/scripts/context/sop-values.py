"""Offline diagnostic on the existing hash of SOP string literals."""
import gzip
import json
import subprocess
import sys
from pathlib import Path
from hashlib import sha256
import torch

base = Path(__file__).resolve().parents[2]
data = base.parents[2]/"sop-llm-dataset/datasets"
logs = base/"results/context"
size = int(sys.argv[1])
assert size in (0, 8, 16, 36, 100)
dest = logs/"sop-values"/f"size-{size}"
dest.mkdir(parents=True, exist_ok=False)
lines = lambda b: [json.loads(s) for s in b.splitlines()]
digest = lambda b: sha256(b).hexdigest()
inputs = []
directions = []
schedule = []
train = []
for group in ["consensus-v1"]+[f"tables-v1-{n:03}" for n in [8,16,36,56,76,100] if n <= size]:
    p = data/"common/simulation/batches"/group
    raw = gzip.decompress((p/"records.jsonl.gz").read_bytes())
    assert digest(raw) == json.loads((p/"manifest.json").read_text())["sha256"]
    for record in lines(raw):
        assert record["accepted"] and record["split"] == "train"
        for turn in record["turns"]:
            for step in turn["steps"]:
                a = step["call"]["args"]
                if a.get("axis") != "axis."+turn["open"]["axis"] or "score" not in a:
                    continue
                score = int(a["score"].split(".")[1])
                if score == 3:
                    continue
                inputs.append(turn["syntax"])
                train.append((digest(turn["say"].encode()), 1 if score > 3 else -1))
                directions.append(int(score > 3))
                break
word = logs/"word-count"/f"size-{size}"
manifest = json.loads((word/"manifest.json").read_text())
assert digest(json.dumps(train).encode()) in json.dumps(manifest)
n = len(inputs)
a = (data/"profiling/interview-v6/development/readings/rvss.jsonl").read_bytes()
b = (logs/"lengths/pairs/readings.jsonl").read_bytes()
assert digest(a) == "9e9d92e06b51ad492a6b672c9c6a271df92a6fb043853c5e923cb53fcabab90b"
assert digest(b) == "2621a8a86060ff02788b3e7d1a8fb2ca7c430311219665121c2ff536c90a4a3e"
for reading, ref in zip(lines(a)+lines(b), lines((word/"visible.jsonl").read_bytes()), strict=True):
    assert reading["input"] == ref["input"] and ref["input"] not in dict(train)
    inputs.append(reading["syntax"])
    schedule.append(ref)
stream = "".join(json.dumps(s)+"\n" for s in inputs)
result = subprocess.run(["node", Path(__file__).with_suffix(".mjs")], input=stream, text=True, stdout=subprocess.PIPE, check=True)
config, *ids = lines(result.stdout)
assert len(ids) == n + 756 and all(ids[:n])
width = config["bins"]
index = torch.tensor([(i, k) for i, row in enumerate(ids) for k in row or []], dtype=torch.long).t()
values = torch.ones(index.shape[1], dtype=torch.float64)
x = torch.sparse_coo_tensor(index, values, (len(ids), width)).coalesce()
y = torch.tensor(directions, dtype=torch.float64)
w = torch.zeros(width+1, dtype=torch.float64, requires_grad=True)
opt = torch.optim.LBFGS([w], line_search_fn="strong_wolfe", max_iter=500, tolerance_grad=1e-8, tolerance_change=1e-11)


def scores():
    return torch.sparse.mm(x, w[:-1, None]).flatten()+w[-1]


def loss():
    opt.zero_grad()
    l = torch.nn.functional.binary_cross_entropy_with_logits(scores()[:n], y, reduction="sum") + .5*w[:-1].square().sum()
    l.backward()
    return l


opt.step(loss)
cost = loss().item()
assert torch.isfinite(w).all()
with torch.no_grad():
    logits = scores()[n:].tolist()
with (dest/"visible.jsonl").open("x") as output:
    for ref, row, z in zip(schedule, ids[n:], logits, strict=True):
        pred = None if row is None else 1 if z > 0 else -1
        output.write(json.dumps(dict(panel=ref["panel"], key=ref["key"], input=ref["input"], expected=ref["expected"],
                                     count=0 if row is None else len(row), logit=None if row is None else z,
                                     prediction=pred, word=ref["prediction"]))+"\n")
info = dict(size=size, rows=n, high=sum(directions), bins=width, loss=cost, train=digest(json.dumps(train).encode()),
            gradient=w.grad.abs().max().item(), inputs=digest(stream.encode()), ids=digest(result.stdout.encode()),
            iterations=opt.state[w]["n_iter"], raw=digest((dest/"visible.jsonl").read_bytes()))
(dest/"manifest.json").write_text(json.dumps(info, indent=2)+"\n")
print(info)
