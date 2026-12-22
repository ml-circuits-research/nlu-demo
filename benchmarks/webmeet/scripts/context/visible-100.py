"""Reproduce the completed visible fit only. Keep the rejected internal curve unchanged."""
from collections import defaultdict
from pathlib import Path
from hashlib import sha256
import json
import runpy
import torch

module = runpy.run_path(str(Path(__file__).with_name("word-count.py")))
out = Path(__file__).resolve().parents[2]/"results/context/word-count/size-100"
source = module["SIM"]
torch.set_num_threads(1)
train, secondary = module["approved"](100)
test = module["visible"]()
assert len(train)==3029 and len(test)==756
meta, predictions = module["fit"](train,test)
meta["secondaryTraining"] = secondary
raw = "".join(json.dumps(row,separators=(",",":"))+"\n" for row in predictions)
assert (out/"visible.jsonl").read_bytes()==raw.encode()
meta["predictions"] = module["digest"](raw)
conflicts = {}
by_hash = defaultdict(list)
roster = {r["id"]:r for r in module["lines"](module["read"](source/"authors/tables-v1/roster.jsonl"))}
for suffix in module["GROUPS"]:
    p = source/f"tables/tables-v1/group-{suffix:03}/verified.jsonl"
    for r in module["lines"](p.read_bytes()):
        person = roster[r["visitor"]]
        for a in r["answers"]:
            if person["reference"].get(a["id"]) in [1,2,4,5]:
                by_hash[module["digest"](a["reply"])].append([person["id"],a["id"]])
for size, internal, held in module["internal"](100):
    overlaps = {module["digest"](t) for t,_ in internal} & {r["input"] for r in held}
    conflicts[size] = {s:by_hash[s] for s in sorted(overlaps)}
assert conflicts[4] and not any(out.glob("tables-*.jsonl"))
info = dict(trainingVisitors=100, inputs=module["inputs"], torch=torch.__version__,
            results={"visible":meta}, runner=Path(__file__).name,
            original=dict(run="gpu-0589a5d4f136",visible="complete",internal="stopped on train/test text overlap",
                          overlaps=conflicts,script=sha256(Path(__file__).with_name("word-count.py").read_bytes()).hexdigest()))
with (out/"manifest.json").open("x") as f:
    json.dump(info,f,indent=2)
    f.write("\n")
print("Verified original visible predictions and recorded rejected internal splits",flush=True)
