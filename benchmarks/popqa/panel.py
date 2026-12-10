"""Draw relation-balanced questions while keeping answer aliases in a sidecar."""
import argparse
import csv
import hashlib
import json
import random
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("source", type=Path)
parser.add_argument("output", type=Path)
parser.add_argument("--seed", type=int, required=True)
parser.add_argument("--per-relation", type=int, default=15)
parser.add_argument("--exclude-subjects", type=Path, action="append", default=[])
parser.add_argument("--partition", required=True)
parser.add_argument("--allow-small-groups", action="store_true")
args = parser.parse_args()
if args.per_relation < 1:
    parser.error("--per-relation must be positive")

excluded = set()
for path in args.exclude_subjects:
    excluded.update(row["subjectUri"] for row in json.loads(path.read_text()).values())
seen = set(excluded)
groups = {}
with args.source.open() as handle:
    for row in csv.DictReader(handle, delimiter="\t"):
        groups.setdefault(row["prop"], []).append(row)

rng = random.Random(args.seed)
cases, references, selected = [], {}, {}
for relation, rows in sorted(groups.items()):
    rng.shuffle(rows)
    picked = 0
    for row in rows:
        if row["s_uri"] in seen:
            continue
        seen.add(row["s_uri"])
        key = row["id"]
        if key in references:
            raise ValueError("Repeated source question ID")
        cases.append({"id": key, "turns": [{"question": row["question"]}]})
        references[key] = {
            "subject": row["subj"], "subjectUri": row["s_uri"],
            "relation": relation, "answers": json.loads(row["possible_answers"]),
        }
        picked += 1
        if picked == args.per_relation:
            break
    selected[relation] = picked
    if picked != args.per_relation and not args.allow_small_groups:
        raise ValueError("Too few distinct subjects for " + relation)
rng.shuffle(cases)
data = (json.dumps({"partition": args.partition, "cases": cases},
                   separators=(",", ":")) + "\n").encode()
args.output.mkdir(parents=True, exist_ok=False)
(args.output / "input.json").write_bytes(data)
(args.output / "references.json").write_text(json.dumps(references) + "\n")
(args.output / "selection.json").write_text(json.dumps({
    "seed": args.seed, "perRelation": args.per_relation,
    "excludedSubjects": len(excluded), "questions": len(cases), "selectedPerRelation": selected,
    "inputSha256": hashlib.sha256(data).hexdigest(),
    "sourceSha256": hashlib.sha256(args.source.read_bytes()).hexdigest(),
}) + "\n")
print(len(cases), "questions")
