"""Offline recount from development records and the independent raw-word reader."""
from pathlib import Path
from hashlib import sha256
import json
import sys

size = int(sys.argv[1])
root = Path(__file__).resolve().parents[2]/"results/context"
folder = root/"sop-values"/f"size-{size}"
info = json.loads((folder/"manifest.json").read_text())
raw = (folder/"visible.jsonl").read_bytes()
assert sha256(raw).hexdigest() == info["raw"]
words = (root/"word-count"/f"size-{size}"/"visible.jsonl").read_bytes()
assert info["train"] in (root/"word-count"/f"size-{size}"/"manifest.json").read_text()
items = [json.loads(line) for line in raw.splitlines()]
for item, ref in zip(items, words.splitlines(), strict=True):
    ref = json.loads(ref)
    assert all(item[k] == ref[k] for k in ("input", "expected", "key", "panel"))
    assert item["word"] == ref["prediction"]
    assert item["prediction"] == (None if item["logit"] is None else 1 if item["logit"] > 0 else -1)
text = ["# Reading the same replies with two independent classifiers", "",
        f"Both use the same {info['rows']} approved training directions. The SOP fit sees counts of hashed string "
        "values on the current syntax wires. The raw-word fit also uses adjacent pairs. Neither sees the question. "
        "All replies are visible development material. Neither fit can participate in the demo. "
        "[Protocol](../../../../scripts/context/sop-values.md) · [Raw](visible.jsonl) · [Fit](manifest.json)", "",
        "| Panel | SOP right | Opposite | Missing | Raw words right | Both right | Total |",
        "|---|---:|---:|---:|---:|---:|---:|"]
for panel, n in [("scheduled",540), ("short",108), ("long",108)]:
    rows = [r for r in items if r["panel"] == panel]
    assert len(rows) == n
    hits = sum(r["prediction"] == r["expected"] for r in rows)
    errors = sum(r["prediction"] == -r["expected"] for r in rows)
    control = sum(r["word"] == r["expected"] for r in rows)
    joint = sum(r["word"] == r["prediction"] == r["expected"] for r in rows)
    text.append(f"| {panel} | {hits} | {errors} | {n-hits-errors} | {control} | {joint} | {n} |")
body = "\n".join(text)+"\n"
if "--check" in sys.argv:
    assert (folder/"README.md").read_text() == body
else:
    with (folder/"README.md").open("x") as f:
        f.write(body)
print("\n".join(text[-3:]))
