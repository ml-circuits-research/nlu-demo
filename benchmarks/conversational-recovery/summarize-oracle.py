import collections
import json
import sys
from pathlib import Path

directory=Path(sys.argv[1])
read=lambda name: json.loads((directory/name).read_text())
sample=read("oracle-sample.json")["sample"]
order=[case["id"] for case in sample]+["user-repeated-multiplication"]
authored=read("typo-baseline.json")
root_trace=authored["events"]
def stages(events):
    return [row for e in events if e.get("stage")==3 for row in (
        lambda value:value if isinstance(value,list) else [value])(json.loads(e["detail"]))]
def arm_summary(row):
    acts=[e["activity"] for e in row["executionEnvelope"]["events"] if "activity" in e]
    debug=[]
    for activity in acts:
        if not activity["method"].startswith("native.") or not activity.get("detail"): continue
        try:detail=json.loads(activity["detail"])
        except ValueError:continue
        debug.append((activity,detail))
    return {"reply":row["answer"],"citationTitles":[c.get("title") for c in row.get("sources",[])],
            "elapsedMs":row.get("ms"),"status":[s.get("status") for s in row["stages"]],
            "projectionStatus":[{"method":a["method"],"status":a.get("outcome"),"detail":a.get("detail")}
                   for a in acts if a["method"]=="projectSemantic" and a["state"]=="finished"],
            "goals":row.get("interpretation",{}).get("description",{}).get("circuits",[]),
            "projection":[s.get("projection") for s in row["stages"] if s.get("projection")],
            "wanted":[d["objective"]["goal"] for _,d in debug if d.get("objective",{}).get("goal")][:1],
            "blockers":[s.get("blockers") for s in row["stages"] if s.get("blockers")],
            "nativeResults":[{"outcome":a.get("outcome"),"detail":d} for a,d in debug
                             if a["method"]=="native.execution_result"],
            "calls":[a.get("tool") for a in acts if a["kind"]=="tool" and a["state"]=="finished"],
            "search":[d["search"] for _,d in debug if d.get("search")],
            "injectionAttempts":len(row["executionEnvelope"].get("oracleAttempts",[]))}
output={}
for arm in ("default","configured"):
    actual={r["id"]:r for r in read(arm+"-activity-replay.json")["outcomes"]}
    oracle={r["id"]:r for r in read(arm+"-oracle.json")["outcomes"]}
    actual_results=authored if arm=="default" else None
    if actual_results:
        final=next(e for e in reversed(root_trace) if isinstance(e.get("answer"),str))
        actual[order[-1]]={**final,"ms":actual_results["elapsedMs"],"stages":stages(root_trace),
                    "executionEnvelope":{"events":root_trace}}
    out=[{"id":cid,"A":arm_summary(actual[cid]) if cid in actual else None,
         "B":arm_summary(oracle[cid])} for cid in order]
    output[arm]=out
    print(arm,"B terminal states",dict(collections.Counter((r["B"]["status"] or ["unreported"])[-1] for r in out)))
with (directory/"oracle-comparison.json").open("x") as file:
    json.dump(output,file,indent=2);file.write("\n")
