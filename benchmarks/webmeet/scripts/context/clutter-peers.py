"""Verify the identical schedule and count unassisted address choices with operations given."""
from pathlib import Path
from hashlib import sha256
import json
import math
import sys

root = Path(__file__).resolve().parents[2]/"results/context/clutter"
prev = root/"role-probe-v1"
out = root/"role-peers-v1"
train = root.parents[5]/"wireVM-webmeet/tests/lineage/context/boards/role-peers-v1"
read = lambda p: json.loads(p.read_bytes())
digest = lambda p: sha256(p.read_bytes()).hexdigest()
load = lambda p: list(map(json.loads,(p/"raw.jsonl").read_bytes().splitlines()))
old = read(prev/"audit.json")
assert digest(prev/"raw.jsonl")==old["raw"]
assert read(train/"training.json")["original"]==old["training"]["training.json"]
combined = []
for a,b in zip(load(prev),load(out),strict=True):
    for name in ["id","condition","operation"]:
        assert a[name]==b[name]
    for arg,x in zip(a["arguments"],b["arguments"],strict=True):
        assert x["count"]==arg["count"] and arg["slot"]==x["slot"]
        for mode in ("peers","linked"):
            p = x[mode]
            assert math.isfinite(p["best"]) and 1<=p["ties"]<=x["count"]
            assert bool(p["selected"])==(p["ties"]==1)
            arg[mode]=p
    combined.append(a)
assert len(combined)==1000
table = ["# Other arguments as additional training alternatives","",
         "Development only. The evaluator supplies the operation and the slots. "
         "The first two columns of decisions use the [original projection study](../role-probe-v1). "
         "Peers adds admissible same-call alternatives in training. Linked also preserves incoming input roles. "
         "A tie fails. Both endpoints must be correct on an arrow. No operation or scene is predicted here.","",
         "[Raw choices](raw.jsonl) · [Input and fit hashes](audit.json)","",
         "| Position | Subset | Requests | Pooled | Roles | Peers | Linked |",
         "|---|---|---:|---:|---:|---:|---:|"]
for cond in dict.fromkeys(r["condition"] for r in combined):
    rows = [r for r in combined if r["condition"]==cond]
    arrows = [r for r in rows if r["group"]=="connect"]
    assert len(rows)==250 and len(arrows)==50
    for category,examples in [("All targets",rows),("Both endpoints",arrows),("Start",arrows),
                              ("End",arrows),("Same address",arrows),("Ties",rows)]:
        fields = [cond,category,len(examples)]
        for k in ["pooled","roles","peers","linked"]:
            count = 0
            for r in examples:
                args = r["arguments"]
                predicted = [a[k]["selected"] for a in args]
                ok = [v==a["expected"] for v,a in zip(predicted,args,strict=True)]
                if category=="Start":
                    count+=ok[0]
                elif category=="End":
                    count+=ok[1]
                elif category=="Same address":
                    count+=predicted[0] is not None and predicted[0]==predicted[1]
                elif category=="Ties":
                    count+=any(x is None for x in predicted)
                else:
                    count+=bool(ok) and all(ok)
            fields.append(count)
        table.append("| "+" | ".join(map(str,fields))+" |")
info = dict(prior=old["raw"],training={p.name:digest(p) for p in sorted(train.glob("*.json"))},
            raw=digest(out/"raw.jsonl"),script=digest(Path(__file__).with_suffix(".mjs")))
assert set(info["training"])=={"peers.json","linked.json","training.json"}
for name,data in [("README.md","\n".join(table)),("audit.json",json.dumps(info,indent=2))]:
    if "--check" in sys.argv:
        assert (out/name).read_text()==data+"\n"
    else:
        with (out/name).open("x") as f:
            f.write(data+"\n")
