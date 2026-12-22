"""Development only. Independently recount each arm and matched length effect."""
import argparse
import json
from pathlib import Path
from lengths import (ROOT, BASE, OUT, SEED, N, DRAWS, sha256, read, lines, schedule,
                     summarize, bootstrap, bucket, inputs)

PAIRS = OUT / "pairs"
CASES = "37c7dde241be134dbcab89533cdb42b803b9f229e84a49ffab743d94e3cb86e2"
ARMS = {"lexical-v1": ["frozen"], "consensus-v1": ["agreed", "target", "complete"],
        "paired-v1": ["repeated", "pending"], "history-v1": ["uniform", "distinct"], "tables-v1": ["tables8"],
        "role-fit-v1": ["solo16","wide16"], "binding-v1": ["binding16"], "joint-100": ["joint100"], "gain-100": ["gain100"], "state-100": ["state100"], "refit-36": ["refit36"], "refit-100": ["refit100"], "finish-v1": ["finish16"], "refit-v1": ["refit16"], "abstain-v1": ["control16", "abstain16"],
        "balance-v1": ["allscore", "askedscore"],
        "interleaved-v1": ["separate", "interleaved"],
        "return-v1": ["before", "after"],
        "input-v1": ["values", "pointer"],
        "boundary-v1": ["unused8", "batch8", "both8"],
        "constant-v1": ["constant"], "combined-v1": ["repeated8", "pending8"],
        "arguments-v1": ["previous"], "tables-36": ["tables36"], "tables-v2": ["tables100"], "definitions-v1": ["defnone", "defasked", "defall"]}


def recount(folder, name, cases, syntax, readings):
    rows = lines(read(PAIRS / folder / (name + ".jsonl")))
    assert len(rows) == 2*N
    mode = name.split("-")[0]
    info = ROOT / "wireVM-webmeet/models" / mode / "weights/candidates" / folder / (name + ".json")
    meta = json.loads(read(info))
    read(info.with_suffix(".zip"), meta["sha256"])
    scores, hits = {}, {}
    for kind, shift in (("short", 0), ("long", 1)):
        seen, correct = [], []
        follow = extra = errors = decisions = 0
        for i, c in enumerate(cases):
            j = 2*i + shift
            r, s = rows[j], syntax[j]
            assert r["mode"] == mode and r["weights"] == meta["sha256"]
            assert r["casesSha256"] == CASES and r["readings"] == readings
            assert r["split"] == "development" and r["expected"] == c["direction"]
            assert r["question"]["axis"] == c["axis"] and r["question"]["prompt"] == c["question"]
            assert r["words"] == len(c[kind].split()) and bucket(r["words"]) == kind
            assert s["id"] == c["id"] == r["id"] and s["kind"] == r["kind"] == kind
            assert r["input"] == s["input"] == sha256(c[kind].encode()).hexdigest()
            assert s["reader"] == r["reader"] and r["called"] == bool(s["syntax"])
            decisions += int(r["decisions"] > 0)
            errors += int(not s["syntax"])
            if r["error"]:
                assert not r["observations"]
            else:
                assert r["decisions"] > 0 and r["called"]
                follow += int(bool(r["followUp"]))
            obs = {o["axis"]: o["score"] for o in r["observations"]}
            assert len(obs) == len(r["observations"])
            score = obs.pop(c["axis"], None)
            extra += len(obs)
            correct.append(int(score is not None and (score-3)*c["direction"] > 0))
            seen.append((i, dict(expected=c, majority=c["majority"], score=score,
                                 status="blocked" if r["error"] else "committed")))
        hits[kind] = correct
        scores[kind] = dict(summarize(seen), readerErrors=errors, modelDecisionsMade=decisions,
                            followUp=follow, extraObservations=extra)
        assert sum(correct) == scores[kind]["correct"]
    a, b = hits["short"], hits["long"]
    return dict(weights=meta["sha256"], **scores,
                bothCorrect=sum(i*j for i, j in zip(a, b, strict=True)),
                shortOnly=sum(i > j for i, j in zip(a, b, strict=True)),
                longOnly=sum(i < j for i, j in zip(a, b, strict=True)),
                longMinusShort=bootstrap(tuple((1, j-i) for i, j in zip(a, b, strict=True))))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("folder", choices=ARMS)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    cases = lines(read(BASE / "cases/context/lengths/paired.jsonl", CASES))
    for c, original in zip(cases, schedule(), strict=True):
        t = original["turns"][0]
        assert c["id"] == original["id"] and (c["axis"], c["direction"]) == (t["axis"], t["direction"])
        c["majority"] = t["majority"]
    raw = read(PAIRS / "readings.jsonl")
    syntax = lines(raw)
    assert len(syntax) == 2*N
    scores = {}
    for mode in ("wireVSS", "toolVSS"):
        suffix = "-copied" if mode == "wireVSS" else "-sum"
        if args.folder == "lexical-v1":
            suffix = ""
        if args.folder == "definitions-v1":
            if mode != "wireVSS":
                continue
            suffix = "-split"
        for arm in ARMS[args.folder]:
            name = mode + "-" + arm + suffix
            scores[name] = recount(args.folder, name, cases, syntax, sha256(raw).hexdigest())
    report = dict(split="development", family=args.folder, seed=SEED, resamples=DRAWS,
                  visitorPairs=N, inputs=inputs, results=scores)
    table = ["# Short and long replies, " + args.folder, "",
             "Visible development data. Every row starts with the same 108 single questions. "
             "Each short and long reply in a pair has the same intended direction. "
             "Both start with a fresh world. A missing estimate and a rejected transaction "
             "both count against the full denominator. Additional axes are ungraded.", "",
             "The majority column counts how many of the same scored replies a constant "
             "training majority per axis would get right. The last column counts follow-up questions.",
             "", "| Policy | Length | Right | Opposite | Neutral | Omitted | Blocked | Majority | Extra | Asks |",
             "|---|---|---:|---:|---:|---:|---:|---:|---:|---:|"]
    for name, data in scores.items():
        for k in ("short", "long"):
            t = data[k]
            table.append(f"| [{name}]({name}.jsonl) | {k} | {t['correct']} | {t['opposite']} | "
                         f"{t['balanced']} | {t['noEstimate']} | {t['blocked']} | {t['majorityCorrectScored']} | "
                         f"{t['extraObservations']} | {t['followUp']} |")
    table += ["", "## Matched change", "",
              "Percentage point change in correct direction across all scheduled replies, long minus short. "
              "The interval is the central 95% of 10,000 paired resamples with seed 731. "
              "It treats pairs as independent. The prompts repeat for each direction and the "
              "same author wrote all replies. Longer answers may also carry more evidence. "
              "This comparison cannot isolate token count or establish real-world accuracy.", "",
              "| Policy | Both right | Only short | Only long | Change | Interval |", "|---|---:|---:|---:|---:|---|"]
    for name, data in scores.items():
        t = data["longMinusShort"]
        table.append(f"| {name} | {data['bothCorrect']} | {data['shortOnly']} | {data['longOnly']} | "
                     f"{t['deltaPP']} | {t['intervalPP']} |")
    table += ["", "[Input pairs](../../../../../cases/context/lengths/) · [Readings](../readings.jsonl) · "
              "[Recount and hashes](report.json)"]
    for file, data in [("report.json", json.dumps(report, indent=2)), ("README.md", "\n".join(table))]:
        path = PAIRS / args.folder / file
        if args.check:
            assert path.read_text() == data + "\n"
        else:
            with path.open("x") as f:
                f.write(data + "\n")
    print("\n".join(line for line in table if line.startswith("| [")))


if __name__ == "__main__":
    main()
