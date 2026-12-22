"""Recount the independent Chromium sample and check called policies and starting states."""
import argparse
import json
from pathlib import Path
from statistics import median
from hashlib import sha256

p = argparse.ArgumentParser()
p.add_argument("family",choices=["baseline","fit"])
p.add_argument("--check",action="store_true")
args = p.parse_args()
folder = Path("nlu-demo/benchmarks/webmeet/results/context/clutter")/f"board-{args.family}-v1"/"browser"
digest = lambda f: sha256(f.read_bytes()).hexdigest()
table = [f"# Browser sample · {args.family}","","[Method](../../../../../scripts/context/clutter-browser.md). "
         "Six fixed visible requests per size. Time includes preparation of the request and prediction in Chromium. "
         "Per decision is total prediction time divided by decisions. Memory is the largest sampled sum of renderer "
         "RSS, including loaded assets. The trials share one browser per archive and compete with other jobs. "
         "A request with the wrong effect may complete quickly.","",
         "| Policy | Condition | Exact | Errors | Decisions | Median ms | Max ms | ms per decision | Peak MiB | Sampling errors |",
         "|---|---|---:|---:|---:|---:|---:|---:|---:|---:|"]
common = None
audit = {}
for name in ["toolVSS-sum","wireVSS-split","wireVSS-relative","wireVSS-copied"]:
    plan,meta,raw = [folder/(name+t) for t in [".plan.json",".files.json",".jsonl"]]
    files = json.loads(meta.read_bytes())
    summary = json.loads(plan.read_bytes())
    assert summary["name"]==name and summary["family"]==args.family
    assert summary["script"]==digest(Path(__file__).with_suffix(".mjs"))
    assert digest(Path(summary["archive"]))==files["files"][summary["archive"]]==summary["weights"]
    assert summary["cacheSha256"]==digest(folder.parents[1]/"reader.jsonl")
    assert summary["manifest"]==files["files"]["nlu-demo/docs/model-comparison/manifest.json"]
    if common is None:
        common=summary["trials"]
    assert common==summary["trials"] and len(common)==24
    rows = list(map(json.loads,raw.read_bytes().splitlines()))
    for c,r in zip(common,rows,strict=True):
        assert all(c[k]==r[k] for k in c)
        assert r["decisions"]>0 and (not r["pass"] or not r["error"])
        assert 0<=r["predictMs"]<=r["elapsedMs"] and r["memory"]["samples"]>=1
    audit[name] = {f.name:digest(f) for f in (raw,plan,meta)}
    for level in ["short","256-middle","1000-middle","4000-middle"]:
        group = [r for r in rows if r["condition"]==level]
        assert len(group)==6
        total = sum(r["decisions"] for r in group)
        duration = [r["elapsedMs"] for r in group]
        average = sum(r["predictMs"] for r in group)/total
        peak = max(r["memory"]["peak"] for r in group)/2**20
        values = [f"[{name}]({name}.jsonl)",level,sum(r["pass"] for r in group),
                  sum(bool(r["error"]) for r in group),total,f"{median(duration):.1f}",f"{max(duration):.1f}",
                  f"{average:.1f}",f"{peak:.1f}",sum(len(r["memory"]["errors"]) for r in group)]
        table.append("| "+" | ".join(map(str,values))+" |")
for name,text in [("README.md","\n".join(table)),("audit.json",json.dumps(audit,indent=2))]:
    if args.check:
        assert (folder/name).read_text()==text+"\n"
    else:
        with (folder/name).open("x") as f:
            f.write(text+"\n")
