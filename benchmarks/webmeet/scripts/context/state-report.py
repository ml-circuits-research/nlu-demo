"""Recount the frozen-state comparison without any model invocation."""
from pathlib import Path
from hashlib import sha256
import json
import sys

base = Path(__file__).resolve().parents[2]/"results/context"
root = base/"state-probe"
read = lambda p: json.loads(p.read_bytes())
rows = lambda p: [json.loads(x) for x in p.read_bytes().splitlines()]
digest = lambda p: sha256(p.read_bytes()).hexdigest()
sign = lambda x: (x > 3) - (x < 3)
text = ["# Direction in the frozen policy state","",
        "[Protocol](../../../scripts/context/state-probe.md). Visible development only. "
        "Both linear fits use 402 confirmed training directions. All models and readers see the same replies "
        "within each row group. The probes never supply scores to the executor.",""]
summary = {}
for name in ["wireVSS-target-copied","toolVSS-target-sum"]:
    folder = root/name
    info = read(folder/"fit.json")
    cases = rows(folder/"predictions.jsonl")
    assert info["predictions"] == digest(folder/"predictions.jsonl")
    assert info["features"] == {k: digest(folder/(k+"-0.jsonl")) for k in ("train", "development")}
    original = [r for v in rows(base/"consensus-v1/visitors"/(name+".jsonl")) for r in v["turns"]]
    for r, t in zip(cases, original, strict=True):
        assert r["score"] == t["score"] and r["input"] == t["input"] and r["status"] == t["status"]
        assert (r["context"] is not None) == (t["score"] is not None)
    assert len(cases) == 540
    panels = {"All scheduled": cases, "Committed requested axis": [r for r in cases if r["context"] is not None]}
    results = {}
    text += ["## "+name,"","[Numeric features on training replies]("+name+"/train-0.jsonl) · "
             "[Development features]("+name+"/development-0.jsonl) · [Predictions]("+name+"/predictions.jsonl) · "
             "[Fit]("+name+"/fit.json)","",
             "| Panel | Reader | Right | Opposite | Neutral | Missing | Total |",
             "|---|---|---:|---:|---:|---:|---:|"]
    for panel, subset in panels.items():
        methods = {
            "Words":lambda r: r["word"], "SOP literals":lambda r: r["sop"],
            "State after supplied close":lambda r: None if r["standard"] is None else 1 if r["standard"]>0 else -1,
            "Observe with axis supplied":lambda r: sign(r["supplied"][0]) if "supplied" in r else None,
            "Infer with axis supplied":lambda r: sign(r["supplied"][1]) if "supplied" in r else None,
            "Policy in conversation":lambda r: None if r["score"] is None else sign(r["score"])}
        if panel != "All scheduled":
            methods["State in conversation"] = lambda r: 1 if r["context"]>0 else -1
        results[panel] = {}
        for label, predict in methods.items():
            signs = [predict(r) for r in subset]
            correct = sum(d == r["expected"] for d,r in zip(signs,subset))
            opposite = sum(d == -r["expected"] for d,r in zip(signs,subset))
            results[panel][label] = dict(right=correct,opposite=opposite,neutral=signs.count(0),missing=signs.count(None),n=len(subset))
            assert sum(list(results[panel][label].values())[:4])==len(subset)
            text.append(f"| {panel} | {label} | {correct} | {opposite} | {signs.count(0)} | {signs.count(None)} | {len(subset)} |")
    text.append("")
    summary[name] = results
text += ["A supplied close and the requested axis remove decisions made in a real interview. The committed subset "
         "is selected by the policy. A linear readout does not bound what a nonlinear readout could learn. "
         "A state from a training prefix can contain cues about the annotation order."]
for file, content in [("README.md","\n".join(text)),("report.json",json.dumps(summary, indent=2))]:
    if "--check" in sys.argv:
        assert (root/file).read_text()==content+"\n"
    else:
        with (root/file).open("x") as f:
            f.write(content+"\n")
print("\n".join(text))
