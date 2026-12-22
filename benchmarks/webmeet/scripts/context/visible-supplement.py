"""Add the missing identical-training control for the 16- and 36-visitor SOP checks.

Run through pworker after the original internal word-count job. Does not
modify its outputs or inputs. Assemble a new manifest beside the preserved
original, verifying that every existing prediction keeps its original hash.
"""
import json
import runpy
import sys
from pathlib import Path

module = runpy.run_path(str(Path(__file__).with_name("word-count.py")))
size = int(sys.argv[1])
assert size in (16,36)
dest = Path(__file__).resolve().parents[2]/"results/context/word-count"/f"size-{size}"
original = dest/"manifest.json"
report = json.loads(original.read_bytes())
assert report["trainingVisitors"] == size and "visible" not in report["results"]
for name, item in report["results"].items():
    assert module["digest"]((dest/(name+".jsonl")).read_text()) == item["predictions"]
train, reference = module["approved"](size)
info, rows = module["fit"](train, module["visible"]())
info["secondaryTraining"] = reference
raw = "".join(json.dumps(r, separators=(",", ":"))+"\n" for r in rows)
with (dest/"visible.jsonl").open("x") as f:
    f.write(raw)
info["predictions"] = module["digest"](raw)
report["results"]["visible"] = info
report["supplement"] = {"preserved": "internal.json", "sha256": module["digest"](original.read_text()),
                        "runner": "visible-supplement.py", "scope": "visible only"}
assert not (dest/"internal.json").exists()
original.rename(dest/"internal.json")
if (dest/"README.md").exists():
    assert not (dest/"internal.md").exists()
    (dest/"README.md").rename(dest/"internal.md")
with original.open("x") as f:
    f.write(json.dumps(report, indent=2)+"\n")
print(size, info)
