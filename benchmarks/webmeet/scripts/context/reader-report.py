"""Compare the visible VSS runs with the independent reply-only baseline."""
from collections import Counter
from hashlib import sha256
import argparse
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]/"results/context"
WORDS = ROOT/"word-count"
load = lambda f: json.loads(f.read_bytes())
sha = lambda f: sha256(f.read_bytes()).hexdigest()
lines = lambda f: [json.loads(l) for l in f.read_bytes().splitlines()]
TYPES = {"consensus-v1": ["target", "agreed", "complete"], "arguments-v1": ["previous"],
         "paired-v1": ["repeated", "pending"], "history-v1": ["uniform", "distinct"],
         "tables-v1": ["tables8"], "tables-36": ["tables36"], "tables-v2": ["tables100"], "definitions-v1": ["defnone", "defasked", "defall"],
         "role-fit-v1": ["solo16","wide16"], "binding-v1": ["binding16"], "joint-100": ["joint100"], "gain-100": ["gain100"], "state-100": ["state100"], "refit-36": ["refit36"], "refit-100": ["refit100"], "finish-v1": ["finish16"], "refit-v1": ["refit16"], "abstain-v1": ["control16", "abstain16"],
         "balance-v1": ["allscore", "askedscore"],
         "interleaved-v1": ["separate", "interleaved"],
         "return-v1": ["before", "after"],
         "input-v1": ["values", "pointer"],
         "boundary-v1": ["unused8", "batch8", "both8"],
         "constant-v1": ["constant"], "combined-v1": ["repeated8", "pending8"]}
sizes = {"role-fit-v1": 16, "binding-v1": 16, "joint-100": 100, "gain-100": 100, "state-100": 100, "refit-36": 36, "refit-100": 100, "finish-v1": 16, "refit-v1": 16, "abstain-v1": 16, "interleaved-v1": 16, "tables-v1": 8, "tables-36": 36, "tables-v2": 100, "boundary-v1": 8, "combined-v1": 8}


def baseline(size, name):
    folder = WORDS/f"size-{size}"
    info = load(folder/"manifest.json")["results"][name]
    file = folder/(name+".jsonl")
    assert sha(file) == info["predictions"]
    return info, lines(file)


def control(size):
    folder = WORDS/f"size-{size}"
    manifest = load(folder/"manifest.json")
    rows = ["# Word count control", "", "Visible development or internal training checks only. "
            "The reader never sees a question, axis or previous message. It always picks a direction. "
            "Short, medium and long are measured on the actual replies. The tables-only comparisons "
            "hold out both members of each visitor pair together. [Protocol](../../../../scripts/context/word-count.md).", "",
            "| Fit | Panel | Length | Training replies | High in test | Correct | Opposite | Total |",
            "|---|---|---|---:|---:|---:|---:|---:|"]
    for name in manifest["results"]:
        meta, trials = baseline(size, name)
        for panel in sorted({r["panel"] for r in trials}):
            for size_class in ("all", "short", "medium", "long"):
                subset = [r for r in trials if r["panel"] == panel and size_class in ("all", r["length"])]
                if not subset or size_class != "all" and len(subset) == sum(t["panel"] == panel for t in trials):
                    continue
                n = len(subset)
                right = sum(t["prediction"] == t["expected"] for t in subset)
                high = sum(t["expected"] == 1 for t in subset)
                rows.append(f"| [{name}]({name}.jsonl) | {panel} | {size_class} | {meta['rows']} | "
                            f"{high} | {right} | {n-right} | {n} |")
    rows += ["", "[Fit logs and hashes](manifest.json). Visible fits use only accepted primary training directions. "
             "The internal tables use the intended directions, which can differ from the human reading of a story. "
             "Neither is an independent assessment by a real visitor."]
    return folder, {"README.md": "\n".join(rows)}


def score(items, lookup):
    c = Counter(failures=Counter())
    for key, input_hash, expected, axis, obs, error in items:
        r = lookup[key]
        assert r["input"] == input_hash and r["expected"] == expected
        c["scheduled"] += 1
        c["readerAll"] += r["prediction"] == expected
        c["expectedHigh"] += expected == 1
        if error:
            c["failures"][error] += 1
        current = [o for o in obs if o["axis"] == axis]
        assert len(current) <= 1
        if current:
            s = current[0]["score"]
            c["scored"] += 1
            c["readerSame"] += r["prediction"] == expected
            c["primaryHigh"] += s > 3
            c["primaryLow"] += s < 3
            c["correct"] += (s-3)*expected > 0
            c["opposite"] += (s-3)*expected < 0
            c["neutral"] += s == 3
        for o in obs:
            if o["axis"] != axis:
                c["extraHigh"] += o["score"] > 3
                c["extraLow"] += o["score"] < 3
                c["extraNeutral"] += o["score"] == 3
    c["missed"] = c["scheduled"]-c["scored"]
    return c


def panel(family, lengths=False):
    size = sizes.get(family, 0)
    meta, predictions = baseline(size, "visible")
    labels = {(a["panel"], a["key"]): a for a in predictions}
    group = "lengths/pairs" if lengths else ""
    directory = ROOT/group/family
    records = {}
    rows = [f"# Reply-only comparison for {family}", "",
            "Visible development. The independent logistic reader receives only reply text. "
            "Reader all is correct directions among all scheduled replies. Reader same counts the correct "
            "directions on exactly the replies for which VSS scored the requested dimension. "
            "The VSS strategy chooses the tool, dimension, score and stopping point. "
            "High and low extra observations are ungraded. Only the requested axis is labelled here.", "",
            f"[Reader results](../size-{size}/README.md) use {meta['rows']} confirmed primary directions. "
            "The corresponding training replays contain "
            f"{meta['secondaryTraining'].get('high',0)} high and {meta['secondaryTraining'].get('low',0)} low "
            "secondary observations. This is the training distribution. There is no secondary reference "
            "for the visible visitor stories.", "",
            "| Policy | Replies | Right | Opposite | Scored | Total | Reader same | Reader all | Extra high | Extra low |",
            "|---|---|---:|---:|---:|---:|---:|---:|---:|---:|"]
    for mode, suffix in (("wireVSS", "copied"), ("toolVSS", "sum")):
        if family == "definitions-v1":
            if mode == "toolVSS":
                continue
            suffix = "split"
        for arm in TYPES[family]:
            name = f"{mode}-{arm}-{suffix}"
            raw = directory/("" if lengths else "visitors")/(name+".jsonl")
            data = lines(raw)
            record = records[name] = dict(raw=sha(raw), panels={})
            if lengths:
                assert len(data) == 216
                panels = {k: [((k,r["id"]),r["input"],r["expected"],r["question"]["axis"],r["observations"],
                               r["error"]["message"] if r["error"] else None) for r in data if r["kind"] == k]
                          for k in ("short", "long")}
            else:
                m = load(raw.with_suffix(".summary.json"))
                assert len(data) == 108 and m["results"] == sha(raw)
                panels = {k: [(("scheduled",v["id"]+"/"+str(t["turn"])), t["input"], t["expected"]["direction"],
                               t["expected"]["axis"],t["observations"],t.get("error")) for v in data for t in v["turns"][:k]]
                          for k in (1,3,5)}
            for k, items in panels.items():
                stats = score(items, labels)
                assert stats["scheduled"] == 108*(1 if lengths else k)
                if not lengths:
                    ref = next(x["reply"] for x in m["prefixes"] if x["k"] == k)
                    assert (stats["correct"],stats["scored"]) == (ref["correct"],ref["scored"])
                    assert sum(stats[x] for x in ["extraHigh","extraLow","extraNeutral"]) == ref["extraScores"]
                for metric in ("correct","opposite","scored","extraHigh","extraLow"):
                    stats[metric+"PerVisitor"] = stats[metric]/108
                record["panels"][k] = stats
                rows.append(f"| [{name}](../../{raw.relative_to(ROOT)}) | {k} | {stats['correct']} | {stats['opposite']} | "
                            f"{stats['scored']} | {stats['scheduled']} | {stats['readerSame']} | {stats['readerAll']} | "
                            f"{stats['extraHigh']} | {stats['extraLow']} |")
    rows += ["", "[Full counts, per-visitor means and errors](report.json). Rejected and unreachable replies stay "
             "in the scheduled denominator. Selection of easy replies can improve conditional accuracy. "
             "The independent model cannot be used as a substitute for the joint policy."]
    return WORDS/(family+("-lengths" if lengths else "")), {"README.md": "\n".join(rows),
                    "report.json": json.dumps(dict(reference=meta, policies=records), indent=2)}


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("family")
    p.add_argument("--lengths", action="store_true")
    p.add_argument("--check", action="store_true")
    args = p.parse_args()
    folder, reports = control(int(args.family)) if args.family.isdigit() else panel(args.family, args.lengths)
    folder.mkdir(parents=True, exist_ok=True)
    for name, text in reports.items():
        if args.check:
            assert (folder/name).read_text() == text+"\n"
        else:
            with (folder/name).open("x") as f:
                f.write(text+"\n")
    print("\n".join(s for s in reports["README.md"].splitlines() if s.startswith("| [")))
