import collections
import hashlib
import json
import math
import sys
from pathlib import Path

frozen_dir, directory = map(Path, sys.argv[1:])
read = lambda path: json.loads(path.read_text())
fingerprint = lambda path: hashlib.file_digest(path.open("rb"), "sha256").hexdigest()

def percentile(rows,p):
    return sorted(row["ms"] for row in rows)[math.ceil(len(rows)*p)-1]

report={}
for arm in ("default","configured"):
    path=directory/(arm+"-activity-replay.json")
    frozen=read(frozen_dir/(arm+".json"))["outcomes"]
    rows=read(path)["outcomes"]
    coverage=collections.Counter()
    messages=collections.Counter()
    reasons=collections.Counter()
    terminal=collections.Counter()
    budgets=collections.Counter()
    for row in rows:
        present=set()
        stages=row["stages"]
        if any(stage.get("projection") for stage in stages):present.add("projection")
        if any(stage.get("blockers") for stage in stages):present.add("blockers")
        if any(stage.get("request") for stage in stages):present.add("effectiveRequest")
        if row["readings"]:present.add("emittedReading")
        if row["interpretation"].get("attempts"):present.add("readerAttempts")
        if row["interpretation"].get("description",{}).get("circuits"):present.add("selectedCircuits")
        terminal[stages[-1].get("status","not-emitted") if stages else "not-emitted"]+=1
        for event in row["executionEnvelope"]["events"]:
            activity=event.get("activity") or {}
            if activity.get("state")!="finished":continue
            method=activity["method"]
            messages[method]+=1
            if method.startswith("native.") and isinstance(activity.get("detail"),str):
                try:detail=json.loads(activity["detail"])
                except ValueError:continue
                present.update(key for key in ("objective","planSop","observationSop","search","failure","usage") if detail.get(key))
                if detail.get("objective",{}).get("missing"):present.add("missingObligations")
                for key in (detail.get("search") or {}):budgets[key]+=1
                if "…" in activity["detail"]:present.add("boundedDebug")
                if activity.get("outcome")=="budget":present.add("budgetOutcome")
        coverage.update(present)
    report[arm]={"cases":len(rows),"rawSha256":fingerprint(path),
                 "coverageCases":dict(sorted(coverage.items())),
                 "eventCounts":dict(sorted(messages.items())),
                 "exposedSearchKeys":dict(sorted(budgets.items())),
                 "finalStageStatus":dict(sorted(terminal.items())),
                 "frozenMs":{"p50":percentile(frozen,.50),"p95":percentile(frozen,.95)},
                 "activityRepeatMs":{"p50":percentile(rows,.50),"p95":percentile(rows,.95)},
                 "parity":read(directory/(arm+"-activity-replay-parity.json"))}
report["limitations"]=["No emitted candidate-rejection record is reconstructed from silence.",
                       "Consumed roles and information loss require semantic audit; projection metadata only when emitted.",
                       "Native debug truncates nested/objective previews; trace captures exact exposed bytes.",
                       "Time comparison is diagnostic; these separate processes can experience scheduling and cache differences."]
out=directory/"activity-coverage.json"
with out.open("x") as file:json.dump(report,file,indent=2);file.write("\n")
