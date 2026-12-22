"""Check the paired orders and count internal scores without running models."""
import hashlib
import sys
import json
from pathlib import Path

base=Path(__file__).resolve().parents[2]/"results/context/paired-tfidf"
n=int(sys.argv[1])
sizes={16:[4,8],36:[4,8,16,32],100:[4,8,16,32,64]}[n]
folder=base/f"size-{n}"
raw=(folder/"runs.jsonl").read_bytes()
runs=list(map(json.loads,raw.splitlines()))
assert [(r["repeat"],r["size"]) for r in runs]==[(i,k) for i in range(10) for k in sizes]
roster=base.parents[5]/"sop-llm-dataset/datasets/common/simulation/authors/tables-v1/roster.jsonl"
pairs={v["id"]:v["pair"] for v in map(json.loads,roster.read_bytes().splitlines())}
for i in range(10):
    sample=[r for r in runs if r["repeat"]==i]
    first,last=sample[0],sample[-1]
    for r in sample:
        assert r["test"]==first["test"] and r["train"]==last["train"][:r["size"]]
        assert len(set(r["test"]))==4 and len(set(r["train"]))==r["size"]
        train={pairs[v] for v in r["train"]}
        dev={pairs[v] for v in r["test"]}
        assert len(train)*2==r["size"] and len(dev)==2 and not train&dev
        assert [t["input"] for t in r["predictions"]]==[t["input"] for t in first["predictions"]]
        assert all(t["visitor"] in r["test"] and t["prediction"]==(1 if t["logit"]>0 else -1) for t in r["predictions"])
text=["# Paired internal reading curve","",
      "Ten repetitions. Four held-out visitors per repetition. The same visitors can appear repeatedly. "
      "The assigned visitor sheet supplies the labels. No interview or execution is being graded. "
      "[Method](../../../../scripts/context/paired-tfidf.md) · [Splits and predictions](runs.jsonl)","",
      "| Training visitors | Reply length | Correct | Opposite | Trials | Unique replies | Unique visitors | High labels |",
      "|---:|---|---:|---:|---:|---:|---:|---:|"]
for k in sizes:
    for kind in ("all","short","medium","long"):
        rows=[t for r in runs if r["size"]==k for t in r["predictions"] if kind=="all" or kind==t["length"]]
        correct=sum(t["prediction"]==t["expected"] for t in rows)
        unique=len({t["input"] for t in rows})
        people=len({t["visitor"] for t in rows})
        high=sum(t["expected"]==1 for t in rows)
        text.append(f"| {k} | {kind} | {correct} | {len(rows)-correct} | {len(rows)} | {unique} | {people} | {high} |")
text+=["","Raw SHA-256 `"+hashlib.sha256(raw).hexdigest()+"`"]
path=folder/"README.md"
body="\n".join(text)+"\n"
if "--check" in sys.argv:assert path.read_text()==body
else:
    with path.open("x") as f:f.write(body)
print("\n".join(t for t in text if " | all | " in t))
