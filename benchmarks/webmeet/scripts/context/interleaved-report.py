"""Compare the current training arms using the locked interruption scorer."""
import json
import sys
import runpy
from pathlib import Path

check = "--check" in sys.argv
# Loading the original program also verifies every earlier raw file and its summary.
if not check:
    sys.argv.append("--check")
baseline = runpy.run_path(str(Path(__file__).with_name("interruptions.py")))
old = baseline["out"]
out = old.parent/"interleaved-v1/interruptions"
data = {}
words = {r["input"]: r for r in map(json.loads, (old.parent/"word-count/size-0/visible.jsonl").read_bytes().splitlines())
         if r["panel"] == "scheduled" and r["key"].endswith("/1")}
assert len(words) == 108
table = ["# Training with interruptions during interviews", "",
         "Same visible 108 first replies and 32 drawing requests as the [original test](../../interruptions). "
         "The independent count reader sees only the reply. It has no board or profile. "
         "The columns count separate outcomes on all 108 trials. One unreadable reply remains in the denominator.", "",
         "| Model | Board right | Follow-up | Direction right | Opposite | Missing or neutral | Reply edited board | Words right |",
         "|---|---:|---:|---:|---:|---:|---:|---:|"]
for mode, suffix in [("wireVSS", "copied"), ("toolVSS", "sum")]:
    for family, key in [("consensus-v1", "target"), ("paired-v1", "pending"), ("interleaved-v1", "separate"), ("interleaved-v1", "interleaved")]:
        name = f"{mode}-{key}-{suffix}"
        here = family == "interleaved-v1"
        file = (out if here else old)/(name+".jsonl")
        report = baseline["recount"](file, family, mode)
        rows = list(map(json.loads, file.read_bytes().splitlines()))
        assert set(words) == {r["answer"] for r in rows}
        assert all(words[r["answer"]]["expected"] == r["expected"] for r in rows)
        c = report["counts"]
        c["words"] = sum(words[r["answer"]]["prediction"] == r["expected"] for r in rows)
        c["notDirectional"] = 108 - c["replyRight"] - c["replyOpposite"]
        fields = ("openRight", "followUps", "replyRight", "replyOpposite", "notDirectional", "changedBoardOnReply", "words")
        path = file.name if here else "../../interruptions/"+file.name
        table.append(f"| [{name}]({path}) | "+" | ".join(str(c[k]) for k in fields)+" |")
        data[name] = report
table += ["", "Board matching is measured before the answer. Each arm uses its own produced state. "
          "A drawing refusal can leave an easier empty board. [Detailed counts and hashes](report.json)."]
for key, body in (("README.md", "\n".join(table)), ("report.json", json.dumps(data, indent=2))):
    if check:
        assert (out/key).read_text() == body+"\n"
    else:
        with (out/key).open("x") as f:
            f.write(body+"\n")
print("\n".join(table))
