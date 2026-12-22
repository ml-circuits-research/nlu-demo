"""Recount previously graded development predictions by whitespace word count."""
from argparse import ArgumentParser
from collections import Counter
from functools import cache
from hashlib import sha256
import json
from pathlib import Path
from random import Random
from statistics import median

BASE = Path(__file__).resolve().parents[2]
ROOT = BASE.parents[2]
RESULTS = BASE / "results/context"
OUT = RESULTS / "lengths"
PLAN = "c296ad88baeb828e13e7e2a70b892e951f56364efed41ee387739a35c83e901f"
LENGTHS = ("short", "medium", "long")
K = (1, 5)
N, SEED, DRAWS = 108, 731, 10000
inputs = {}


def read(path, expected=None):
    data = path.read_bytes()
    digest = sha256(data).hexdigest()
    assert expected is None or digest == expected, path
    inputs[str(path.relative_to(ROOT))] = digest
    return data


def lines(data):
    return [json.loads(line) for line in data.splitlines()]


def bucket(n):
    return "short" if n <= 12 else "medium" if n <= 65 else "long"


def schedule():
    text = read(RESULTS / "visitors/preregistration.md", PLAN).decode()
    locks = dict(line.strip("| ").split(" | ") for line in text.splitlines()
                 if line.startswith("| ") and len(line.split(" | ")[-1].strip(" |")) == 64)

    def development(name):
        key = f"development/{name}.jsonl"
        return lines(read(ROOT / "sop-llm-dataset/datasets/profiling/interview-v6" / key, locks[key]))

    lineage = "tests/lineage/interview-cohort/counts.json"
    counts = json.loads(read(ROOT / "wireVM-webmeet" / lineage, locks[lineage]))["counts"]
    visitors = [v for part in "abc" for v in development("dev-" + part)]
    cases = development("balanced")
    assert len({v["id"] for v in visitors}) == len(cases) == N
    for person, case in zip(visitors, cases, strict=True):
        assert person["id"] == case["id"] and len(case["turns"]) == 5
        for answer, t in zip(person["answers"], case["turns"], strict=True):
            t["words"] = len(answer.split())
            t["input"] = sha256(answer.encode()).hexdigest()
            pair = counts[t["axis"]]
            t["majority"] = 1 if pair["high"] >= pair["low"] else -1
    for i in range(5):
        assert {(v["turns"][i]["axis"], v["turns"][i]["direction"]) for v in cases} == {
            (axis, d) for axis in counts for d in (-1, 1)}
    return cases


@cache
def bootstrap(pairs):
    """Same paired ratio and visitor draws as lexical-report.py, including empty samples."""
    scored, diff = map(sum, zip(*pairs))
    if not scored:
        return dict(deltaPP=None, intervalPP=None, emptyDraws=DRAWS)
    rng, draws = Random(SEED), []
    for _ in range(DRAWS):
        n, d = map(sum, zip(*rng.choices(pairs, k=N)))
        if n:
            draws.append(100*d/n)
    draws.sort()
    return dict(deltaPP=round(100*diff/scored, 2), emptyDraws=DRAWS-len(draws),
                intervalPP=[round(draws[int(p*(len(draws)-1))], 2) for p in (.025, .975)])


def balance(directions):
    counts = Counter(directions)
    low, high = counts[-1], counts[1]
    return dict(low=low, high=high, majority="high" if high > low else "low" if low > high
                else "tie" if high else None, majorityRight=max(low, high))


def summarize(rows):
    totals = Counter()
    scored, expected, predicted = [], [], []
    pair = [[0, 0] for _ in range(N)]
    for i, t in rows:
        direction = t["expected"]["direction"]
        expected.append(direction)
        matched = int(t["majority"] == direction)
        totals["majorityCorrectAll"] += matched
        score = t["score"]
        if t["status"] == "blocked":
            assert score is None
            totals["blocked"] += 1
        elif score is None:
            totals["noEstimate"] += 1
        else:
            assert t["status"] == "committed" and score in (1, 2, 3, 4, 5)
            sign = (score > 3) - (score < 3)
            predicted.append(sign)
            scored.append(direction)
            hit = int(sign == direction)
            totals["correct" if hit else "opposite" if sign else "balanced"] += 1
            totals["majorityCorrectScored"] += matched
            pair[i][0] += 1
            pair[i][1] += hit - matched
    assert len(rows) == totals["blocked"] + totals["noEstimate"] + len(scored)
    assert len(scored) == totals["correct"] + totals["opposite"] + totals["balanced"]
    result = {key: totals[key] for key in ("correct", "opposite", "balanced", "noEstimate",
                                            "blocked", "majorityCorrectAll", "majorityCorrectScored")}
    return dict(result, scheduled=len(rows), scored=len(scored), expected=balance(expected),
                scoredExpected=balance(scored), predictedLow=predicted.count(-1),
                predictedHigh=predicted.count(1), paired=bootstrap(tuple(map(tuple, pair))))


def analyze(path, cases):
    info = json.loads(read(path.with_suffix(".summary.json")))
    assert info["split"] == "development" and info["preregistration"] == PLAN
    traces = lines(read(path, info["results"]))
    for case, visitor in zip(cases, traces, strict=True):
        assert case["id"] == visitor["id"]
        for i, (t, ref) in enumerate(zip(visitor["turns"], case["turns"], strict=True), 1):
            assert t["turn"] == i and t["input"] == ref["input"] and t["majority"] == ref["majority"]
            assert t["expected"] == {key: ref[key] for key in ("axis", "direction", "question")}
            t["length"] = bucket(ref["words"])
    result = dict(weights=info["weights"], evaluator=info["script"], prefixes={})
    for k in K:
        reference = next(s["reply"] for s in info["prefixes"] if s["k"] == k)
        all_rows = [(i, t) for i, v in enumerate(traces) for t in v["turns"][:k]]
        groups = result["prefixes"][str(k)] = {}
        for name in LENGTHS:
            rows = [(i, t) for i, t in all_rows if t["length"] == name]
            group = groups[name] = summarize(rows)
            group["byExpected"] = {d: summarize([(i, t) for i, t in rows if t["expected"]["direction"] == sign])
                                   for d, sign in (("low", -1), ("high", 1))}
        for key in ("correct", "opposite", "balanced", "scored", "noEstimate", "blocked",
                    "scheduled", "majorityCorrectScored", "majorityCorrectAll"):
            assert sum(g[key] for g in groups.values()) == reference[key], (path, k, key)
    return result


def distribution(cases, k):
    turns = [t for v in cases for t in v["turns"][:k]]
    summary = {}
    for name in LENGTHS:
        rows = [t for t in turns if bucket(t["words"]) == name]
        ns = [t["words"] for t in rows]
        summary[name] = dict(balance(t["direction"] for t in rows), n=len(ns),
                             words=[min(ns), median(ns), max(ns)] if ns else None)
    return summary


def render(data):
    lines = ["# Reply length on visible development interviews", "",
             "The 108 first replies span 24–49 words. Across the 540 scheduled slots, the range is 18–49 words. "
             "**Every reply is medium.** This cohort cannot show whether short or long replies change performance. "
             "Low and high occur equally often in the schedule. Coverage can still differ by direction.", "",
             "Words are whitespace-separated. Short means 1–12 words, medium 13–65 and long 66 or more. "
             "The five-slot total includes the first reply and every blocked slot.", "",
             "| Slots | Length | Scheduled | Low | High | Majority | Min / median / max words |",
             "|---|---|---:|---:|---:|---|---|"]
    for k, groups in data["distribution"].items():
        for name, g in groups.items():
            words = " / ".join(f"{x:g}" for x in g["words"]) if g["words"] else "—"
            lines.append(f'| {k} | {name} | {g["n"]} | {g["low"]} | {g["high"]} | {g["majority"] or "—"} | {words} |')
    lines.extend(["", "Only the intended dimension on each reply counts here. Missing includes failed attempts. "
                  "Blocked means an earlier failure or absent follow-up prevented the attempt. A score of three is "
                  "balanced and earns no directional credit. Empty buckets have no estimates.", "",
                  "Train counts correct predictions from the original per-axis training majority, high on ties, "
                  "on exactly the same scored replies. Bucket counts the larger of low and high labels among those "
                  "replies, a descriptive hindsight comparison. Both use the scored denominator. "
                  "Low / high columns give actual counts, with balanced scores separate.", "",
                  "Δ is accuracy minus Train in percentage points. The paired percentile interval uses 10,000 "
                  "resamples of 108 whole visitors with replacement, seed 731, excluding draws without scores. "
                  "Intervals describe these visitors and omit variation across fits and model selection.", ""])
    for k in ("1", "5"):
        for length, dist in data["distribution"][k].items():
            if not dist["n"]:
                continue
            caption = "First reply" if k == "1" else "All five scheduled replies"
            lines.extend([f"## {caption} · {length}", "",
                          "| Policy | Scored | Right | Opposite | Balanced | Missing | Blocked | Expected low / high scored | Predicted low / high | Train | Bucket | Δ pp | 95% interval | Empty draws |",
                          "|---|" + "---:|"*13])
            by_direction = []
            for name, policy in data["policies"].items():
                family, arm = name.split("/")
                s = policy["prefixes"][k][length]
                link = f"[{name}](../{family}/visitors/{arm}.jsonl)"
                b, ci = s["scoredExpected"], s["paired"]
                pair = f'{b["low"]} / {b["high"]}'
                pred = f'{s["predictedLow"]} / {s["predictedHigh"]}'
                delta = "—" if not s["scored"] else f'{ci["deltaPP"]:+.2f}'
                interval = " to ".join(f"{x:+.2f}" for x in ci["intervalPP"]) if s["scored"] else "—"
                cols = [link, s["scored"], s["correct"], s["opposite"], s["balanced"], s["noEstimate"],
                        s["blocked"], pair, pred, s["majorityCorrectScored"], b["majorityRight"], delta,
                        interval, ci["emptyDraws"]]
                lines.append("| " + " | ".join(map(str, cols)) + " |")
                counts = [name]
                for d in ("low", "high"):
                    g = s["byExpected"][d]
                    counts.append(" / ".join(str(g[t]) for t in ("correct", "opposite", "balanced", "noEstimate", "blocked")))
                by_direction.append("| " + " | ".join(counts) + " |")
            lines.extend(["", "Counts by intended direction follow the order right / opposite / balanced / missing / blocked.", "",
                          "| Policy | Low | High |", "|---|---:|---:|", *by_direction, ""])
    extra = " ".join(data["groups"][2:])
    command = ("python3 scripts/context/lengths.py --verify " + extra).strip()
    lines.extend(["[Full counts, direction-specific paired intervals and SHA-256 input hashes](report.json) "
                  "include empty buckets. Reproduce from `nlu-demo/benchmarks/webmeet` with `" + command + "`."])
    return "\n".join(lines) + "\n"


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--verify", action="store_true")
    parser.add_argument("extra", nargs="*", help="Also include consensus-v1, paired-v1, tables-v1 or definitions.")
    args = parser.parse_args()
    groups = ["lexical-v1", "mixed-v1"]
    for name in args.extra:
        if name not in ("consensus-v1", "paired-v1", "tables-v1", "definitions", "definitions-v1"):
            parser.error("Unknown development group " + name)
        if name not in groups:
            groups.append(name)
    cases = schedule()
    policies = {}
    for family in groups:
        folder = RESULTS / family / "visitors"
        paths = sorted(folder.glob("*.jsonl"))
        assert paths and len(paths) == len(list(folder.glob("*.summary.json"))), folder
        if family in ("lexical-v1", "mixed-v1"):
            assert len(paths) == 6
        for path in paths:
            policies[family + "/" + path.stem] = analyze(path, cases)
    data = dict(groups=groups, seed=SEED, draws=DRAWS, inputs=inputs,
                distribution={str(k): distribution(cases, k) for k in K}, policies=policies)
    if not args.verify:
        OUT.mkdir(exist_ok=True)
    for name, text in (("report.json", json.dumps(data, indent=2) + "\n"), ("README.md", render(data))):
        if args.verify:
            assert (OUT / name).read_bytes() == text.encode(), name
        else:
            (OUT / name).write_text(text)
    print("Verified" if args.verify else "Wrote", len(policies), "policies", data["distribution"])


if __name__ == "__main__":
    main()
