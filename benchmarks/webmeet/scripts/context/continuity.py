"""Freeze complete historical development episodes before any scoring."""
import csv
import gzip
import hashlib
import json
import os
from collections import Counter, defaultdict
from pathlib import Path

script = Path(__file__).resolve()
data = Path(os.environ.get("SOP_LLM_DATASET", script.parents[5] / "sop-llm-dataset"))
out = script.parents[2] / "results/context/continuity"
seed = 731


def digest(b):
    return hashlib.sha256(b).hexdigest()


def rank(key):
    return digest(json.dumps([seed, key], separators=(",", ":")).encode())


# Global order and turn zero identify episodes, even if a source reuses an ID.
records = []
files = {}
for family in ("diagram", "profiling"):
    root = data / "datasets" / family / "assistant/editor-circuits-v1"
    for part in sorted(root.glob("*/dev/*.csv.gz")):
        filename = str(part.relative_to(data))
        files[filename] = digest(part.read_bytes())
        with gzip.open(part, "rt", encoding="utf-8", newline="") as stream:
            for row in csv.DictReader(stream):
                assert row["split"] == "dev" and row["source"] == part.parents[1].name
                records.append(dict(row, path=filename))
assert files and len({row["order"] for row in records}) == len(records)
episodes = []
for row in sorted(records, key=lambda r: int(r["order"])):
    if int(row["turn"]) == 0:
        assert row["initial_world"]
        episodes.append([])
    current = episodes[-1]
    assert int(row["turn"]) == len(current)
    if current:
        assert (row["session"], row["source"]) == (current[0]["session"], current[0]["source"])
    current.append(row)

pools = defaultdict(list)
for turns in episodes:
    source = turns[0]["source"]
    if source in {"webmeet-drawing", "webmeet-diagram"}:
        continue  # Historical editor edition excludes these grammar labels.
    ops = sorted({token for r in turns for token in r["calls"].split() if token.startswith("tool.")})
    assert ops
    if all(t.startswith("tool.draw-") for t in ops):
        group = "draw"
    elif all(t.startswith("tool.dialog-") and t != "tool.dialog-reply" for t in ops):
        group = "facts"
    else:
        continue
    pools[group].append(dict(group=group, source=source, session=turns[0]["session"],
                             first=int(turns[0]["order"]), operations=ops, turns=turns))

selected = []
counts = {}
for group in ("draw", "facts"):
    by_source = defaultdict(lambda: defaultdict(list))
    for sample in pools[group]:
        by_source[sample["source"]][tuple(sample["operations"])].append(sample)
    # Rotate sources first, and signatures inside each source, without replacement.
    queues = {}
    for source, signatures in by_source.items():
        bins = []
        for signature, bucket in sorted(signatures.items(), key=lambda p: rank([group, source, p[0]])):
            bins.append(sorted(bucket, key=lambda s: rank([group, source, s["first"]])))
        queues[source] = [b[i] for i in range(max(map(len, bins))) for b in bins if i < len(b)]
    order = sorted(queues, key=lambda s: rank([group, s]))
    panel = [queues[s][i] for i in range(32) for s in order if i < len(queues[s])][:32]
    assert len(panel) == 32
    selected.extend(panel)
    counts[group] = dict(sessions=len(panel), eligible=len(pools[group]), turns=sum(len(s["turns"]) for s in panel),
                         sources=Counter(s["source"] for s in panel),
                         operations=Counter(op for s in panel for op in s["operations"]))

cases = "".join(json.dumps(s, ensure_ascii=False, separators=(",", ":")) + "\n" for s in selected).encode()
protocol = dict(split="dev", seed=seed, casesSha256=digest(cases),
                selectorSha256=digest(script.read_bytes()), scorerSha256=digest(script.with_suffix(".mjs").read_bytes()),
                selection="First 32 full episodes per pure call module in seeded round-robin order by source and distinct operation set. Ties use SHA-256 rank. Exclude mixed, misc and legacy WebMeet grammar labels.",
                reader="Use the stored historical syntax on every turn, with no new reader inference.",
                scoring="Archived strict success on each turn. Compare independent real VM trajectories. Rejections count as failures.",
                counts=counts, developmentShards=files)
out.mkdir(parents=True, exist_ok=True)
with (out / "cases.jsonl").open("xb") as f:
    f.write(cases)
with (out / "registration.json").open("x", encoding="utf-8") as f:
    json.dump(protocol, f, ensure_ascii=False, indent=2)
    f.write("\n")
print(json.dumps(counts))
print("cases", digest(cases))
