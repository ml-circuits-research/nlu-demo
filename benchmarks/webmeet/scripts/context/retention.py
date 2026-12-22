"""Post-hoc audit of the lifetime of requested estimates. Never modifies stored state."""
from collections import Counter
from hashlib import sha256
from pathlib import Path
from statistics import mean
import json
import sys

root = Path(__file__).resolve().parents[2]/"results/context"
family = sys.argv[1]
folder = root/family/"visitors"
out = root/"retention"/family
out.mkdir(parents=True, exist_ok=True)
check = "--check" in sys.argv
assert family in {"abstain-v1","boundary-v1","combined-v1","input-v1","interleaved-v1","balance-v1","return-v1","consensus-v1","tables-v1","finish-v1","split-control","latency-v1","role-fit-v1","binding-v1","joint-100","gain-100","state-100","refit-36","refit-100","refit-v1","tables-36","tables-v2"}
expected = {"boundary-v1":6,"consensus-v1":6,"tables-v1":2,"split-control":1,"latency-v1":1,"role-fit-v1":4,"binding-v1":2,"joint-100":2,"gain-100":2,"state-100":2,"refit-36":2,"refit-100":2,"finish-v1":2,"refit-v1":2,"tables-36":2,"tables-v2":2}.get(family,4)
sources = sorted(folder.glob("*.summary.json"))
assert len(sources) == expected
report = {}
table = [f"# How requested directions change · {family}", "",
         "Post-hoc development analysis of previously recorded five-answer interviews. "
         "Each visitor has five distinct requested axes. A reply is graded on the score of its own requested axis. "
         "Final uses the recorded profile after the fifth slot. Active scores for a dimension are averaged by the executor. "
         "The exercise measures agreement with the intended direction of the original answer. Another story may genuinely "
         "provide evidence for a different direction. Secondary observations have no independent reference in this panel.", "",
         "| Policy | Reply right | Retained | Became neutral | Became opposite | Lost score | Gained | Final right |",
         "|---|---:|---:|---:|---:|---:|---:|---:|"]
timing = ["## Other observations on the same dimension", "",
          "Restrict to correct requested directions that are no longer correct at the final slot. "
          "Before and after refer to the original question. Count only observations still active at the end. "
          "Earlier and later observations can coexist. [Full transitions and hashes](report.json).", "",
          "| Policy | Lost | Only earlier | Only later | Both | Neither | Earlier or later inferred |",
          "|---|---:|---:|---:|---:|---:|---:|"]


def outcome(x, direction):
    if x is None:
        return "missing"
    return "neutral" if x == 3 else "right" if (x-3)*direction > 0 else "opposite"


for source in sources:
    info = json.loads(source.read_bytes())
    name = source.name.removesuffix(".summary.json")
    file = source.with_name(name+".jsonl")
    raw = file.read_bytes()
    assert sha256(raw).hexdigest() == info["results"]
    final = info["prefixes"][-1]
    assert final["k"] == 5
    times, changes, details = Counter(), Counter(), []
    for v in map(json.loads, raw.splitlines()):
        assert len(v["turns"]) == len({t["expected"]["axis"] for t in v["turns"]}) == 5
        assert v["turns"][-1]["axes"] == v["final"]["axes"]
        for j, t in enumerate(v["turns"], 1):
            axis, d = t["expected"]["axis"], t["expected"]["direction"]
            scores = [r for r in v["final"]["observations"] if r["axis"] == axis]
            value = v["final"]["axes"].get(axis)
            assert value == (mean(r["score"] for r in scores) if scores else None)
            source_key = outcome(t["score"], d)
            final_key = outcome(value if t["status"] == "committed" else None, d)
            changes[source_key+"-"+final_key] += 1
            if source_key == "right" and final_key != "right":
                before = any(r["turn"] < j for r in scores)
                after = any(r["turn"] > j for r in scores)
                times["both" if before and after else "earlier" if before else "later" if after else "neither"] += 1
                times["inferred"] += any(r["turn"] != j and r["basis"] == "inferred" for r in scores)
                details.append([v["id"],j,axis,t["score"],value,[[r["turn"],r["score"],r["basis"]] for r in scores]])
    assert sum(changes.values()) == 540
    right = final["reply"]["correct"]
    same, neutral, wrong, missing = [changes["right-"+k] for k in ["right","neutral","opposite","missing"]]
    gains = sum(changes[k+"-right"] for k in ["neutral","opposite","missing"])
    assert same + neutral + wrong + missing == right
    assert same + gains == final["snapshot"]["correct"]
    assert right - same == len(details)
    ref = f"[{name}](../../{family}/visitors/{name}.jsonl)"
    table.append(f"| {ref} | {right} | {same} | {neutral} | {wrong} | {missing} | {gains} | {same+gains} |")
    timing.append(f"| {ref} | {right-same} | "+" | ".join(str(times[k]) for k in ["earlier","later","both","neither","inferred"])+" |")
    report[name] = dict(raw=info["results"],weights=info["weights"],changes=changes,times=times,
                        exampleFields=["visitor","slot","dimension","reply","final","active (slot, score, basis)"],losses=details)
for path, data in [(out/"README.md","\n".join(table+[""]+timing)),(out/"report.json",json.dumps(report,indent=2))]:
    if check:
        assert path.read_text() == data+"\n"
    else:
        with path.open("x") as f:
            f.write(data+"\n")
