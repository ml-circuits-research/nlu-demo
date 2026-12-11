import hashlib
import json
import sys
from collections import defaultdict
from pathlib import Path

panel_path, output = map(Path, sys.argv[1:])
panel = panel_path.read_bytes()
digest = hashlib.sha256(panel).hexdigest()
if digest != "fcc0406a77fcc79d155a09b2027ffaa120fb1d743114b1666a64bf4894a9005d":
    raise ValueError("Unexpected input panel")
seed = "p12-conversational-recovery-oracle-draw-v1"
rows = defaultdict(list)
for case in json.loads(panel)["cases"]:
    identity = case["id"]
    rows[case["domain"]].append((hashlib.sha256(f"{seed}\0{identity}".encode()).hexdigest(), identity))
with output.open("x") as file:
    json.dump({"sourcePanelSha256": digest, "seed": seed, "order": {
        key: [identity for _, identity in sorted(order)] for key, order in sorted(rows.items())
    }}, file, indent=2)
    file.write("\n")
