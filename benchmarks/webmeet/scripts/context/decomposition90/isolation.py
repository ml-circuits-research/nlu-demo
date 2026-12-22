"""Matched context diagnostics. Read only the two visible multi-request suites."""
from collections import Counter, defaultdict
from hashlib import sha256
from pathlib import Path
import gzip
import json
import re
import sys

here = Path(__file__).resolve().parent
root = here.parents[2]
base = root / "results/context/decomposition90"
stage = base / "order74"
run = sys.argv[1] if len(sys.argv) > 1 else "isolation91"
assert re.fullmatch(r"isolation91(?:-[a-z0-9]+)?", run)
out = stage / run
modes = "ABDC"


def digest(data):
    return sha256(data).hexdigest()


def load(path, suite):
    meta = json.loads((path / (suite + ".json")).read_bytes())
    data = gzip.decompress((path / (suite + ".jsonl.gz")).read_bytes())
    assert digest(data) == meta["raw"] and meta["suite"] == suite
    rows = [json.loads(line) for line in data.splitlines()]
    assert len(rows) == len({r["id"] for r in rows}) == 100
    return meta, rows


def group(rows, by, examine):
    groups = defaultdict(list)
    for r in rows:
        groups[r[by]].append(r)
    return {k: examine(items) for k, items in sorted(groups.items())}


def count(rows, check):
    return sum(bool(check(r)) for r in rows)


def paired(rows, test1, test2):
    joint = Counter((bool(test1(r)), bool(test2(r))) for r in rows)
    return dict(both=joint[True, True], gained=joint[False, True],
                lost=joint[True, False], neither=joint[False, False])


def score(part, key):
    s = part[key]["score"]
    local = s.get("local", {})
    return dict(hit=s["hit"], acquired=s["acquired"], already=s["before"],
                clean=s["clean"], cleanAcquired=s["acquired"] and s["clean"],
                prefixExact=s["prefixExact"], localExact=local.get("exact", False),
                localCleanExact=local.get("exact") and s["clean"], localUnavailable="local" not in s,
                localUnexpected=local.get("unexpected"), localWrongValues=local.get("wrongValues"))


def counts(rows, key):
    values = [score(r, key) for r in rows if key in r]
    return dict(n=len(values), **{k: count(values, lambda s: s[k]) for k in values[0]}) if values else {"n": 0}


def contrast(rows, key1, key2):
    return {metric: paired(rows, lambda r: score(r, key1)[metric], lambda r: score(r, key2)[metric])
            for metric in ("acquired", "cleanAcquired", "localCleanExact")}


def contrast_summary(rows):
    return dict(n=len(rows), arms={k: counts(rows, k) for k in modes},
                differences={x + y: contrast(rows, x, y) for x, y in ("AB", "BD", "DC", "AC")})


# These counts explain already observed failures in the intended-board arm.
# Tool names identify candidate calls, never a correct result. Only the grader
# determines success. A draw-set may still have the wrong property or value.
direct = {"colour": {"tool.draw-set"}, "size": {"tool.draw-set", "tool.draw-scale"},
          "rename": {"tool.draw-rename", "tool.draw-set"}, "node": {"tool.draw-node"},
          "arrow": {"tool.draw-arrow"}}


def explain(r):
    key = "A" if r["position"] == 1 else "C"
    attempt = r[key]
    s = attempt["score"]
    kind, name, *rest = r["effect"]
    step = attempt.get("step", {})
    calls = [c for c in step.get("calls", []) if c["type"] in direct[kind]]
    lookups = [c for c in step.get("receipts", []) if c["type"] == "tool.draw-find"]
    bad_lookup = any(c.get("status") != "found" or len(c.get("matches", [])) != 1 for c in lookups)
    if attempt.get("failure"):
        return "exception"
    if s["hit"]:
        return "met" if s["clean"] and s.get("local", {}).get("exact") else "metWithOtherIssue"
    if not calls:
        return "noDirectCallAfterUnresolvedLookup" if bad_lookup else "noDirectCall"
    if kind != "node":
        nodes = {o["label"]: o["id"] for o in r["intended"]["scene"]["objects"] if o["kind"] == "node"}
        addresses = [c["args"] for c in calls]
        target = nodes[name]
        if kind == "arrow":
            pair = (target, nodes[rest[0]])
            observed = [(a.get("from"), a.get("to")) for a in addresses]
            if pair not in observed:
                return "reverseEndpoints" if pair[::-1] in observed else "otherEndpoints"
        elif not any(a.get("target") == target for a in addresses):
            return "otherSubject"
        if kind == "colour" and any(o["id"] == target and o.get("background") == rest[0]
                                    for o in step["scene"]["objects"]):
            return "backgroundInsteadOfOutline"
    return "directCallRejected" if not s["clean"] else "directCallOtherResult"


def error_counts(rows):
    return dict(sorted(Counter(explain(r) for r in rows).items()))


def arm_agreement(r, x, y):
    # Equal input encodings should lead to equal decisions and observations.
    # Full session counters can differ, so compare the actual operation and effect.
    left, right = r[x], r[y]
    assert left["input"]["encoded"] == right["input"]["encoded"]
    for field in ("failure", "phase"):
        assert left.get(field) == right.get(field)
    for field in ("calls", "error", "partial", "interrupted", "decisions", "observations", "scene", "focus"):
        assert left.get("step", {}).get(field) == right.get("step", {}).get(field), (r["id"], x, y, field)


def evaluate(suite):
    meta, logs = load(out, suite)
    assert meta["mode"] == "wireVSS" and meta["stage"] == "order74" and meta["run"] == run
    assert not meta["mismatches"]
    assert meta["runner"] == digest((here / "isolate.mjs").read_bytes())
    assert meta["grader"] == digest((here / "grade.mjs").read_bytes())
    assert meta["cases"] == digest((root / ("cases/context/decomposition90/" + suite + ".jsonl")).read_bytes())
    source = {k: meta[k] for k in ("mode", "stage", "weights", "cases", "readings", "reader", "rules", "grader", "runner", "raw", "assets")}
    source["controls"] = {}
    conditions = {}
    for name in ("whole", "circuits", "linked", "oracle"):
        descriptor, archive = load(stage / name, suite)
        assert descriptor["variant"] == name
        for k in ("stage", "weights", "cases", "readings", "reader", "rules", "grader"):
            assert descriptor[k] == meta[k]
        if name == "oracle":
            assert descriptor["raw"] == meta["oracle"] and descriptor["runner"] == meta["oracleRunner"]
        source["controls"][name] = {k: descriptor[k] for k in ("runner", "raw")}
        for row, old in zip(logs, archive):
            assert row["id"] == old["id"] and row["effects"] == old["effects"]
            if name == "oracle":
                assert not row["differences"] and row["replay"] == row["original"]
                assert row.get("failure") == old.get("failure")
                for k in ("hits", "exact", "success", "clean", "unexpected", "wrongValues"):
                    assert row[k] == old[k]
                assert [p["A"]["step"] for p in row["parts"] if p.get("A", {}).get("step")] == old["steps"]
        conditions[name] = dict(messages=len(archive), cleanExact=count(archive, lambda r: r["success"]),
                                exact=count(archive, lambda r: r["invoked"] and r["exact"]),
                                effects=sum(len(r["hits"]) for r in archive),
                                finalHits=sum(sum(r["hits"]) for r in archive),
                                unexpected=count(archive, lambda r: r["unexpected"]))
    initial, later, matched, blocked = [], [], [], []
    first_misses = []
    for row in logs:
        assert len(row["parts"]) == len(row["effects"])
        first_miss = None
        for j, (p, effect) in enumerate(zip(row["parts"], row["effects"])):
            assert p["position"] == j + 1
            p.update(id=row["id"], key=row["id"] + "/" + str(j + 1), effect=effect,
                     kind=effect[0], relation=row["relation"], final=row["hits"][j])
            (initial if j == 0 else later).append(p)
            if p.get("blocked"):
                assert row.get("failure")
                blocked.append(p["key"])
                continue
            a = p["A"]
            if not a["score"]["hit"] and first_miss is None:
                first_miss = p["position"]
            if j == 0:
                assert p["actual"] == p["intended"] and not p["transcript"]
                assert not any(k in p for k in "BDC")
                continue
            if "B" not in p:
                assert a["failure"] == row["failure"]
                continue
            inputs = {k: p[k]["input"] for k in modes}
            assert all(i["condition"] == "input4" for i in inputs.values())
            assert inputs["A"]["worldHash"] == inputs["B"]["worldHash"]
            assert inputs["A"]["request"] == inputs["B"]["request"]
            assert inputs["A"]["history"] == sum(sum(pair) for pair in p["transcript"])
            assert inputs["A"]["count"] == inputs["B"]["count"] + inputs["A"]["history"]
            assert all(inputs[k]["history"] == 0 for k in "BDC")
            assert inputs["C"]["request"] == inputs["D"]["request"]
            p["history"] = inputs["A"]["history"]
            if not p["history"]:
                arm_agreement(p, "A", "B")
            board = p["actual"]["scene"] == p["intended"]["scene"]
            focus = p["actual"]["focus"] == p["intended"]["focus"]
            p["setup"] = ("same" if focus else "focusOnly") if board else ("boardOnly" if focus else "both")
            if board and focus:
                arm_agreement(p, "D", "C")
            matched.append(p)
        first_misses.append(first_miss or "none")
    assert meta["requested"] == len(initial) + len(later) and meta["blocked"] == len(blocked)
    assert len(matched) == meta["invocations"]["C"] == meta["invocations"]["B"] == meta["invocations"]["D"]
    assert conditions["oracle"]["effects"] == meta["requested"]

    rows = initial + later
    served = [r for r in rows if r.get("A", {}).get("step")]
    ideal = initial + matched
    # Conditions use the same frozen visitor slice. Only A is sequential.
    comparisons = dict()
    for x, y in ("AB", "BD", "DC", "AC"):
        def changed(r, left=x, right=y):
            return not score(r, left)["acquired"] and score(r, right)["acquired"]
        comparisons[x + y] = dict(
            gained=[p["key"] for p in matched if changed(p)],
            lost=[p["key"] for p in matched if changed(p, y, x)])
    residual = [r for r in matched if r["setup"] != "same"]
    patterns = defaultdict(list)
    for p in matched:
        pattern = "".join("1" if score(p, k)["acquired"] else "0" for k in modes)
        patterns[pattern].append(p["key"])
    summary = dict(
        source=source, archived=conditions, requested=meta["requested"], invocations=meta["invocations"],
        exceptions=meta["exceptions"], blocked=blocked, initialOnly=counts(initial, "A"),
        allSequence=counts(rows, "A"), laterRequested=len(later), matched=contrast_summary(matched),
        byRelation=group(matched, "relation", contrast_summary),
        byOperation=group(matched, "kind", contrast_summary),
        byPosition=group(matched, "position", contrast_summary),
        byPriorState=group(matched, "setup", contrast_summary),
        changedState=contrast_summary(residual),
        nonemptyHistory=contrast_summary([p for p in matched if p["history"]]),
        firstMiss=dict(Counter(map(str, first_misses))),
        sameInputChecks=dict(emptyHistory=count(matched, lambda p: not p["history"]),
                             matchingPrior=len(matched) - len(residual)),
        sequenceAtStepVsFinal=paired(served, lambda r: r["A"]["score"]["hit"], lambda r: r["final"]),
        idealSingleParts=dict(n=len(ideal), counts=error_counts(ideal), byOperation=group(ideal, "kind", error_counts),
                              byRelation=group(ideal, "relation", error_counts),
                              byPosition=group(ideal, "position", error_counts)),
        changes=comparisons, acquiredABDC={k: len(v) for k, v in sorted(patterns.items())},
        acquiredABDCIds=dict(sorted(patterns.items())))
    print(suite, "requests", meta["requested"], "matched later", len(matched), "blocked", len(blocked),
          "exceptions", meta["exceptions"])
    print("Acquired on the matching step", {k: v["acquired"] for k, v in summary["matched"]["arms"].items()})
    for name, table in summary["matched"]["differences"].items():
        print(name, table["acquired"])
    return summary


if __name__ == "__main__":
    result = {"analysis": digest(Path(__file__).read_bytes()), "scope": "Visible development. Author cuts only.",
              "arms": dict(A="Continuing conversation", B="Same state, transcript removed",
                           D="Fresh on produced board and focus", C="Fresh on intended prior board and focus"),
              "suites": {name: evaluate(name) for name in ("independent", "dependent")}}
    with (out / "paired.json").open("x") as handle:
        json.dump(result, handle, indent=2)
        handle.write("\n")
