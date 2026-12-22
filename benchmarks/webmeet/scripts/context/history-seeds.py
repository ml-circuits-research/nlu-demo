"""Compare the five fixed initialization pairs. No model selection."""
from hashlib import sha256
from pathlib import Path
from statistics import median
from collections import Counter, defaultdict
import json
import sys

root = Path(__file__).resolve().parents[2]/"results/context"
target = root/"history-seeds-v1"
weights = root.parents[4]/"wireVM-webmeet/models"
seeds = range(731, 736)
load = lambda path: json.loads(path.read_bytes())
sha = lambda path: sha256(path.read_bytes()).hexdigest()
lines = lambda path: [json.loads(row) for row in path.read_bytes().splitlines()]
metrics = ("answer6", "answer10", "answer15", "direction", "profile")
identities = {}


def measure(seed, mode, arm, context):
    name = "-".join((mode, arm, context))
    pending = (root if seed == 731 else target/str(seed))/"pending"/name
    visitors = (root/"history-v1" if seed == 731 else target/str(seed))/"visitors"/(name+".jsonl")
    base = weights/mode/"weights/candidates"
    arc = (base/"history-v1" if seed == 731 else base/"history-seeds-v1"/str(seed))/(name+".zip")
    meta = load(arc.with_suffix(".json"))
    params, checksum = meta["params"], meta["sha256"]
    assert sha(arc) == checksum and params.get("initialization", 731) == seed
    assert params["arm"] == arm and params["seed"] == 731
    summary = load(pending/"summary.json")
    assert summary["weights"] == checksum
    rows = [r for p in sorted(pending.glob("part-*.jsonl")) for r in lines(p)]
    assert len(rows) == 756
    counts = Counter()
    keys = set()
    for r in rows:
        assert r["weights"] == checksum and r["code"] == summary["code"]
        key = (r["id"], r["depth"], r["variant"])
        assert key not in keys
        keys.add(key)
        trial = [r["input"], r["axis"], r["earlier"], r["open"]]
        assert identities.setdefault(key, trial) == trial
        if r["variant"] == "intact":
            counts[r["depth"]+1] += int(r["outcome"] == "open")
    for depth, n in counts.items():
        assert n == summary["counts"][str(depth)+"-intact"].get("open", 0)
    info = load(visitors.with_suffix(".summary.json"))
    assert info["weights"] == checksum and info["results"] == sha(visitors)
    last = info["prefixes"][-1]
    people = lines(visitors)
    assert len(people) == len({v["id"] for v in people}) == 108
    direction = profile = 0
    for person in people:
        turns = person["turns"]
        assert len(turns) == 5
        for t in turns:
            key = ("visitor", person["id"], t["turn"])
            trial = [t["input"], t["expected"]]
            assert identities.setdefault(key, trial) == trial
            if t["status"] != "committed":
                continue
            sign = t["expected"]["direction"]
            score = t["score"]
            final = turns[-1]["axes"].get(t["expected"]["axis"])
            direction += int(score is not None and (score-3)*sign > 0)
            profile += int(final is not None and (final-3)*sign > 0)
    assert direction == last["reply"]["correct"] and profile == last["snapshot"]["correct"]
    return dict(weights=checksum, init=params["init"], answer6=counts[6], answer10=counts[10],
                answer15=counts[15], direction=direction, profile=profile, scored=last["reply"]["scored"],
                completed=last["completed"], visitorDigest=info["results"])


report = {}
table = ["# Separating closed and current question readings", "",
         "Development only. Seed 731 was inspected before registering the four replications. "
         "Within each seed the starting tensors match exactly, including the unused role embeddings. "
         "Parameter initialization varies across seeds. The optimizer batch order stays fixed. "
         "The same visitors appear in every fit, so the repetitions measure training variation only.", "",
         "Columns 6, 10 and 15 count correct first pointers on 108 replies to prepared questions. "
         "Direction and final direction count correct estimates on the 540 scheduled steps of a separate "
         "five-reply test, with rejected, missed and blocked steps left in the denominator. "
         "Finished counts interviews reaching the fifth reply.", ""]
for mode, variant in (("wireVSS", "copied"), ("toolVSS", "sum")):
    table += ["## "+mode, "", "| Seed | Marker | 6 | 10 | 15 | Direction | Final direction | Finished |",
              "|---:|---|---:|---:|---:|---:|---:|---:|"]
    results = {}
    changes = defaultdict(list)
    for seed in seeds:
        pair = {}
        for arm in ("uniform", "distinct"):
            t = measure(seed, mode, arm, variant)
            pair[arm] = t
            base = "../history-v1" if seed == 731 else str(seed)
            link = f"{base}/visitors/{mode}-{arm}-{variant}.jsonl"
            table.append(f"| {seed} | [{arm}]({link}) | "+" | ".join(
                str(t[k]) for k in (*metrics, "completed"))+" |")
        assert pair["uniform"]["init"] == pair["distinct"]["init"]
        results[seed] = pair
        for k in metrics:
            changes[k].append(pair["distinct"][k]-pair["uniform"][k])
    assert len({pair["uniform"]["init"] for pair in results.values()}) == len(seeds)
    table += ["", "Paired change in correct counts, distinct minus uniform.", "",
              "| Measure | Minimum | Median | Maximum | Improved seeds |", "|---|---:|---:|---:|---:|"]
    for k, d in changes.items():
        table.append(f"| {k} | {min(d)} | {median(d)} | {max(d)} | {sum(x>0 for x in d)} / 5 |")
    table += [""]
    report[mode] = dict(results=results, differences=changes)
table += ["[Raw differences and hashes](report.json). Pending decisions are in each seed's pending directory, "
          "with [the original controls here](../pending/). A correct pointer says nothing about whether "
          "the following estimate is supported by the reply."]
for name, text in (("README.md", "\n".join(table)), ("report.json", json.dumps(report, indent=2))):
    if "--check" in sys.argv:
        assert (target/name).read_text() == text+"\n"
    else:
        with (target/name).open("x") as out:
            out.write(text+"\n")
print("\n".join(line for line in table if " / 5 |" in line))
