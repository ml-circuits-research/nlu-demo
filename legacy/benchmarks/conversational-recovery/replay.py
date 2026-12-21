import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys

baseline, arm = Path(sys.argv[1]), sys.argv[2]
work = Path(__file__).parent
freeze = json.loads((baseline / "freeze.json").read_bytes())
assert arm in ("default", "configured")
for name, fingerprint in freeze["sealedSmallFiles"].items():
    assert hashlib.sha256(Path(name).read_bytes()).hexdigest() == fingerprint, name
for folder, expected in freeze["sourcePins"].items():
    argv = ["git", "-C", str(baseline / folder)]
    assert subprocess.check_output(argv + ["rev-parse", "HEAD"], text=True).strip() == expected
    subprocess.run(argv + ["diff", "--quiet"], check=True)
env = {key: value for key, value in os.environ.items() if not key.startswith("SOP_")}
env.update(freeze["arms"][arm]["environment"])
output = work / (arm + "-activity-replay.json")
command = ["node", str(work / "run.mjs"), str(baseline / "input.json"),
           str(baseline / "nlu-demo"), str(baseline / "goal-to-tool"), str(output),
           "3", "tolerant", freeze["arms"][arm]["variant"]]
with (work / (arm + "-activity-replay.log")).open("x") as log:
    subprocess.run(command, env=env, stdout=log, stderr=subprocess.STDOUT, check=True)
result = json.loads(output.read_bytes())
assert result["panelSha256"] == freeze["inputSha256"] and len(result["outcomes"]) == 225
frozen = json.loads((baseline / (arm + ".json")).read_bytes())
rows = []
for left, right in zip(frozen["outcomes"],result["outcomes"],strict=True):
    assert left["id"] == right["id"]
    changed = [key for key in ("answer","sources","failed","handlers","readings") if left[key] != right[key]]
    if changed:
        rows.append({"id":right["id"],"changes":changed})
with (work / (arm + "-activity-replay-parity.json")).open("x") as file:
    json.dump({"compared":225,"changed":rows},file,indent=2)
    file.write("\n")
