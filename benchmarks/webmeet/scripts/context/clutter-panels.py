"""Recount all three placements and their matched short request. No model imports."""
from collections import Counter, defaultdict
from hashlib import sha256
from pathlib import Path
import argparse
import json
import subprocess
import tempfile

parser = argparse.ArgumentParser()
parser.add_argument("family", choices=["baseline","fit"])
parser.add_argument("panel", choices=["half","full"])
parser.add_argument("--check",action="store_true")
args = parser.parse_args()
base = Path("nlu-demo/benchmarks/webmeet")
root = base/"results/context/clutter"
folder = root/f"board-{args.family}-v1"
n = 12 if args.panel=="half" else 24
size = 156 if n==12 else 300
names = ["wireVSS-copied","wireVSS-relative","wireVSS-split","toolVSS-sum"]
paths = [folder/name/f"part-{i:02}.jsonl" for name in names for i in range(n)]
assert all(p.is_file() for p in paths)
prefix = folder/args.panel
digest = lambda b:sha256(b).hexdigest()


def keep(suffix,content):
    path = prefix.with_suffix(suffix)
    if args.check:
        assert path.read_bytes()==content, path
    else:
        with path.open("xb") as fp:
            fp.write(content)


def observed_jobs():
    # The launcher may leave PWORKER_JOB_ID unset. Use the terminal condition
    # line of each completed shard and the corresponding weight identifier.
    logs = defaultdict(list)
    wanted = {str(p) for p in paths}
    for log in sorted(Path(".pworker-home/logs/gpu-jobs").glob("gpu-*.log")):
        with log.open("rb") as f:
            if not f.read(180).startswith(b'{"out":"nlu-demo/benchmarks/webmeet/results/context/clutter/'):
                continue
            f.seek(0)
            headers = {}
            for line in f:
                if not line.startswith(b'{"out":') or not line.endswith(b"\n"):
                    continue
                r = json.loads(line)
                key = r["out"]
                if key not in wanted:
                    continue
                if "weightsSha256" in r:
                    headers[key] = r["weightsSha256"]
                if r.get("condition")=="64000-late":
                    logs[key].append(dict(id=log.stem,weights=headers[key],final=r,sha=digest(line)))
    assert set(logs)==wanted and all(len(v)==1 for v in logs.values())
    return {k:v[0] for k,v in logs.items()}


def official():
    with tempfile.TemporaryDirectory() as tmp:
        dest = Path(tmp)/"result.json"
        subprocess.run(["node",base/"scripts/context/clutter-report.mjs",dest,*paths],
                       check=True,stdout=subprocess.DEVNULL)
        return dest.read_bytes()


raw = official()
report = json.loads(raw)
assert len(report["arms"])==4 and report["distinctRequests"]==size
assert len(report["files"])==len(paths)
assert all(not r["partial"] for r in report["files"])
jobs = (json.loads(prefix.with_suffix(".jobs.json").read_bytes()) if args.check else observed_jobs())
assert set(jobs)==set(map(str,paths))
by_name = defaultdict(lambda:defaultdict(dict))
for p,info in zip(paths,report["files"],strict=True):
    job = jobs[str(p)]
    assert job["id"].startswith("gpu-") and job["final"]["out"]==str(p)
    assert info["file"]==str(p) and info["job"] in (None,job["id"])
    assert job["final"]["condition"]=="64000-late"
    data = p.read_bytes()
    assert digest(data)==info["sha256"]
    rows = list(map(json.loads,data.splitlines()))
    assert job["weights"]==digest(Path(info["archive"]).read_bytes())==rows[0]["weightsSha256"]
    assert job["final"]["counts"]==Counter(r["stage"] for r in rows if r["condition"]=="64000-late")
    for r in rows:
        assert r["id"] not in by_name[p.parent.name][r["condition"]]
        by_name[p.parent.name][r["condition"]][r["id"]] = r

lines = [f"# Drawing on crowded boards · {args.family} · {size} development requests","",
         "[Protocol](../../../../scripts/context/clutter-panels.md) · "
         f"[Per-condition counts and timings]({args.panel}.json) · [pworker jobs]({args.panel}.jobs.json)","",
         "The order changes, with the same identifiers, geometry and request. Early, middle and late show exact "
         "scenes including any rejected transaction as a failure. Comparable requires three model verdicts. "
         "Verdict flips count a success and a failure on the same request. Different calls can still lead to the "
         "same grade. Count each request once per size in those last two columns.","",
         "| Model | Object wires | Short | Early | Middle | Late | Comparable | Verdict flips | Different calls |",
         "|---|---:|---:|---:|---:|---:|---:|---:|---:|"]
detail = ["","## Failures and program lengths","",
          "Attempted includes missing readings and unsupported cases within each measured condition. "
          "Strict treats any program with more than 20 decisions as a failure. Other errors include reader, "
          "request, inference and grading errors.","",
          "| Model | Condition | Attempted | Invoked | Exact | Wrong effect | Refused | Clarification | Capacity | Other errors | Over 20 | Strict |",
          "|---|---|"+"---:|"*10]
sizes = (256,1000,4000)
for name in names:
    arm = by_name[name]
    ids = set(arm["short"])
    assert len(ids)==size and len(arm)==16 and all(set(g)==ids for g in arm.values())
    for level in sizes:
        columns = [arm[f"{level}-{placement}"] for placement in ["early","middle","late"]]
        totals = [sum(r["pass"] for r in a.values()) for a in [arm["short"],*columns]]
        comparable = flips = changed = 0
        for key in ids:
            trio = [c[key] for c in columns]
            if not all(r["modelInvoked"] and r["stage"] in ("pass","wrong-effect","refusal","clarification") for r in trio):
                continue
            comparable+=1
            flips+=len({r["pass"] for r in trio})>1
            changed+=any(r["calls"]!=trio[0]["calls"] for r in trio[1:])
        lines.append("| "+" | ".join(map(str,[name,level,*totals,comparable,flips,changed]))+" |")
    for k,record in arm.items():
        group = list(record.values())
        counts = Counter(r["stage"] for r in group)
        if k.startswith(("16000-","64000-")):
            assert counts=={"capacity":size} and not any(r["modelInvoked"] for r in group)
            continue
        numbers = [counts[t] for t in ("pass","wrong-effect","refusal","clarification","capacity")]
        more = sum(r["decisions"]>20 for r in group)
        strict = sum(r["pass"] and r["decisions"]<=20 for r in group)
        fields = [name,k,size,sum(r["modelInvoked"] for r in group),*numbers,size-sum(numbers),more,strict]
        detail.append("| "+" | ".join(map(str,fields))+" |")
lines.extend(["",f"16,000 and 64,000 object wires exceed capacity in each of the {size} cases at every "
              "placement and for each policy. No model ran on those boards.",*detail])
if args.family=="fit":
    baseline = folder.parent/"board-baseline-v1"
    prior = json.loads((baseline/(args.panel+".json")).read_bytes())
    assert prior["experiment"]==report["experiment"]
    assert prior["distinctRequests"]==size
    lines.extend(["","## Paired change after training","",
                  f"[Baseline]({('../board-baseline-v1/'+args.panel+'.md')}) on the same requests and conditions. "
                  "Gains and losses refer to original exact-scene grading. Each comparison includes all scheduled cases.","",
                  "| Model | Condition | Before | After | Gains | Losses |",
                  "|---|---|---:|---:|---:|---:|"])
    for name in names:
        counts = defaultdict(Counter)
        for info in prior["files"]:
            path = Path(info["file"])
            if path.parent.name!=name:
                continue
            data = path.read_bytes()
            assert digest(data)==info["sha256"]
            for a in map(json.loads,data.splitlines()):
                k = a["condition"]
                if k.startswith(("16000-","64000-")):
                    continue
                b = by_name[name][k][a["id"]]
                for field in ("initialSceneSha256","syntaxSha256","caseSha256"):
                    assert a[field]==b[field]
                counts[k][a["pass"],b["pass"]]+=1
        assert len(counts)==10
        for k,c in counts.items():
            assert sum(c.values())==size
            gained,lost,same = c[False,True],c[True,False],c[True,True]
            lines.append(f"| {name} | {k} | {same+lost} | {same+gained} | {gained} | {lost} |")
keep(".json",raw)
keep(".jobs.json",(json.dumps(jobs,indent=2,sort_keys=True)+"\n").encode())
keep(".md",("\n".join(lines)+"\n").encode())
print(args.family,args.panel,len(paths),size,len({j["id"] for j in jobs.values()}),"jobs")
