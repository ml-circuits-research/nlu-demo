"""Recount every conditional direction, including the missing reading."""
import json
from pathlib import Path
from hashlib import sha256
import sys

root = Path(__file__).resolve().parents[2]/"results/context"
dest = root/"history-direction"
code = Path(__file__).with_suffix(".mjs")
digest = lambda f: sha256(f.read_bytes()).hexdigest()
lines = lambda f: [json.loads(line) for line in f.read_bytes().splitlines()]
views = ["fresh", "omitted", "intact", "reversed"]
pairs = [("fresh","omitted"), ("omitted","intact"), ("intact","reversed")]
expected = {r["key"].split("/")[0]: r for r in lines(root/"word-count/size-0/visible.jsonl")
            if r["panel"] == "scheduled" and r["key"].endswith("/1")}
assert len(expected) == 108 and sum(v["expected"] for v in expected.values()) == 0
raw = {}
table = ["# Conditional score after a supplied close", "",
         "[Protocol](../../../scripts/context/history-direction.md). Development only. "
         "Scores on a supplied operation and axis do not measure performance on a full turn. "
         "Each row includes 108 scheduled first answers. The historical blocks come from other visitors.", "",
         "| Policy | Operation | Earlier exchanges | Right | Opposite | Neutral | Missing | High |",
         "|---|---|---|---:|---:|---:|---:|---:|"]
contrasts = ["## Matched comparisons", "",
             "Flips count strict reversals of sign. Gains and losses track changes of correctness. "
             "Logits and identifiers are retained for each input. [Machine-readable summary](report.json).", "",
             "| Policy | Operation | Change | Flips | Gains | Losses |",
             "|---|---|---|---:|---:|---:|"]


def direction(item, op):
    if item is None or not item["logits"]:
        return None
    logits = item["logits"][op]
    assert set(logits) == {"score."+str(x) for x in range(1, 6)}
    score = int(max(logits, key=logits.get).split(".")[1])
    return int(score > 3)-int(score < 3)


for mode, suffix in [("toolVSS","sum"), ("wireVSS","copied")]:
    base = f"{mode}-target-{suffix}"
    old = root/"pending"/base
    initial = {r["input"]: r["standard"] for r in lines(root/"state-probe"/base/"development-0.jsonl") if r["j"] == 0}
    controls = {(r["id"], r["depth"], r["variant"]): r for path in old.glob("part-*.jsonl") for r in lines(path)}
    assert len(initial) == 108 and len(controls) == 108*7
    for arm in ["target","values","pointer"]:
        name = f"{mode}-{arm}-{suffix}"
        family = "consensus-v1" if arm == "target" else "input-v1"
        archive = root.parents[4]/"wireVM-webmeet/models"/mode/"weights/candidates"/family/(name+".zip")
        weights = digest(archive)
        file = dest/(name+".jsonl")
        rows = lines(file)
        assert len(rows) == 108 and {r["id"] for r in rows} == set(expected)
        for row in rows:
            assert row["weights"] == weights and row["code"] == digest(code)
            assert (row["mode"], row["name"], row["arm"]) == (mode, name, arm)
            assert expected[row["id"]]["input"] == row["input"]
            for key in views:
                condition = {"fresh":"intact","omitted":"withoutHistory"}.get(key, key)
                old_row = controls[row["id"], 0 if key == "fresh" else 5, condition]
                assert row["axis"] == old_row["axis"] and row["input"] == old_row["input"]
                if key != "fresh":
                    assert row["earlier"] == old_row["earlier"]
                if row[key] is None:
                    assert old_row["outcome"] == "readerFailure"
                    continue
                assert row[key]["positions"] == old_row["positions"]
                assert row[key]["question"] == old_row["open"]
            if row["fresh"] is not None:
                for field in ["reading","world","question"]:
                    assert len({row[x][field] for x in views[1:]}) == 1
                assert row["reversed"]["positions"] == row["intact"]["positions"]
                assert row["reversed"]["markers"] != row["intact"]["markers"]
                if arm == "target":
                    assert row["fresh"]["logits"] == initial[row["input"]]["logits"]
        rec = raw[name] = dict(weights=weights, script=digest(code), rows=digest(file))
        for number, operation in enumerate(["observe","infer"]):
            results = rec[operation] = {}
            actual = {view:[direction(r[view],number) for r in rows] for view in views}
            y = [expected[r["id"]]["expected"] for r in rows]
            for view, values in actual.items():
                right = sum(s == ref for s,ref in zip(values,y))
                opposite = sum(s == -ref for s,ref in zip(values,y))
                vals = dict(right=right, opposite=opposite, neutral=values.count(0),
                            missing=values.count(None), high=values.count(1))
                assert right+opposite+vals["neutral"]+vals["missing"] == 108
                results[view] = vals
                table.append(f"| [{name}]({file.name}) | {operation} | {view} | "+" | ".join(map(str,vals.values()))+" |")
            for a,b in pairs:
                flips = gains = losses = 0
                for x,z,ref in zip(actual[a],actual[b],y):
                    flips += (x or 0)*(z or 0) == -1
                    gains += z == ref and x != ref
                    losses += x == ref and z != ref
                assert results[b]["right"]-results[a]["right"] == gains-losses
                results[a+"-"+b] = dict(flips=flips,gains=gains,losses=losses)
                contrasts.append(f"| {name} | {operation} | {a} → {b} | {flips} | {gains} | {losses} |")
for file, data in [("README.md","\n".join(table+[""]+contrasts)), ("report.json",json.dumps(raw,indent=2))]:
    if "--check" in sys.argv:
        assert (dest/file).read_text() == data+"\n"
    else:
        with (dest/file).open("x") as f:
            f.write(data+"\n")
