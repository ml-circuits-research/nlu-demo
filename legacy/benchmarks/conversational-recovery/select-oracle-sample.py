import hashlib
import json
import sys
from pathlib import Path

baseline, reviewed_path = map(Path, sys.argv[1:])
work = Path(__file__).parent
read = lambda path: json.loads(path.read_bytes())
digest = lambda path: hashlib.sha256(path.read_bytes()).hexdigest()
rank = read(work / "oracle-rank.json")
assert rank["sourcePanelSha256"] == digest(baseline / "input.json")
grades = {row["id"]: row["grade"] for row in read(baseline / "machine-review.json")["rows"]
          if row["arm"] == "default"}
for change in read(reviewed_path)["changes"]:
    if "default" in change["arms"]:
        assert grades[change["id"]] == change["from"]
        grades[change["id"]] = change["to"]
assert len(grades) == 225
eligible = {key: [ident for ident in order if grades[ident] not in ("acceptable", "partial")]
            for key, order in rank["order"].items()}
chosen = [ident for ids in eligible.values() for ident in ids[:3]]
extras = sorted((ident for ids in eligible.values() for ident in ids[3:]),
                key=lambda ident: hashlib.sha256((rank["seed"]+"\0"+ident).encode()).hexdigest())[:3]
chosen += extras
assert len(set(chosen)) == 30
cases = {case["id"]:case for case in read(baseline / "input.json")["cases"]}
with (work / "oracle-sample.json").open("x") as file:
    json.dump({"inputSha256":rank["sourcePanelSha256"], "rankingSha256":digest(work/"oracle-rank.json"),
               "gradeSourceSha256":digest(baseline/"machine-review.json"),"overridesSha256":digest(reviewed_path),
               "eligibility":"default arm final grade neither acceptable nor useful partial",
               "selection":"three lowest original hash ranks per domain, then three lowest remaining overall",
               "sample":[cases[ident] for ident in chosen]},file,indent=2)
    file.write("\n")
