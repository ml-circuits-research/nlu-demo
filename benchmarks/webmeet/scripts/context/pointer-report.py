"""Recount both probes from numeric readouts. Never credit either as a model turn."""
import argparse
import json
import hashlib
from collections import Counter
from pathlib import Path

base = Path(__file__).resolve().parents[2]/"results/context"
out = base/"pointer-probe"
root = base.parents[4]
sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
read = lambda p: [json.loads(l) for l in p.read_bytes().splitlines()]
words = {(x["panel"], x["input"]): x for x in read(base/"word-count/size-0/visible.jsonl")}
families = {"target": "consensus-v1", "previous": "arguments-v1", "constant": "constant-v1"}
heads = ("tool.profile-observe", "tool.profile-infer")
panels = ("scheduled", "short", "long")


def direction(options):
    best = max(options, key=options.get)
    score = int(best.split(".")[1])
    assert 1 <= score <= 5
    return score, (score > 3) - (score < 3)


def readout(mode, arm, suffix):
    name = f"{mode}-{arm}-{suffix}"
    p = out/(name+".jsonl")
    w = root/"wireVM-webmeet/models"/mode/"weights/candidates"/families[arm]/(name+".zip")
    model, code = sha(w), sha(Path(__file__).with_name("pointer-probe.mjs"))
    raw = read(p)
    assert len(raw) == len(set((r["id"], r["kind"]) for r in raw)) == 324
    assert all(r["mode"] == mode and r["weights"] == model and r["code"] == code for r in raw)
    data = {}
    for kind in panels:
        rows = [r for r in raw if r["kind"] == kind]
        assert len(rows) == len(set((r["axis"], r["expected"]) for r in rows)) == 108
        data[kind] = {}
        for head in heads:
            totals = Counter()
            for r in rows:
                y = r["expected"]
                word = words[kind, r["input"]]
                assert y == word["expected"]
                totals["words"] += word["prediction"] == y
                if r.get("unavailable"):
                    totals["missing"] += 1
                    continue
                scores = r["probes"][head]
                same = scores["right"] == scores["alternate"]
                if arm != "previous":
                    assert same
                best, sign = direction(scores["right"])
                other, changed = direction(scores["alternate"])
                totals["parity"] += r.get("parity", False) and r["proposal"]["type"] == head
                totals["positive"] += sign > 0
                totals["right"] += sign == y
                totals["opposite"] += sign == -y
                totals["neutral"] += not sign
                totals["differentLogits"] += not same
                totals["differentScore"] += best != other
                totals["differentSign"] += sign != changed
            assert sum(totals[k] for k in ["missing", "right", "opposite", "neutral"]) == 108
            data[kind][head] = totals
    return name, dict(weights=model, code=code, raw=sha(p), panels=data)


def report(include_control):
    arms = list(families) if include_control else ["target", "previous"]
    results = dict(readout(m, a, s) for m, s in [("wireVSS","copied"), ("toolVSS","sum")] for a in arms)
    text = ["# Direction after a supplied prefix and axis", "",
            "Offline diagnostic only. The tool bank opens the first question. The experiment supplies the close "
            "operation, the observation operation and its axis. No observation is executed. Each row includes "
            "all 108 visible inputs, even when the reading fails. Changed columns count score or sign changes "
            "when replacing only the preceding axis pointer. Parity counts live proposals for which the matching "
            "pointer logits were checked exactly. [Protocol](../../../scripts/context/pointer-probe.md).", ""]
    for head in heads:
        text += ["## "+head, "", "| Policy | Panel | Right | Opposite | Neutral | Missing | High | Score changed | Sign changed | Words | Parity |",
                 "|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|"]
        for panel in panels:
            for name, result in results.items():
                c = result["panels"][panel][head]
                counts = [c[k] for k in ("right","opposite","neutral","missing","positive","differentScore","differentSign","words","parity")]
                text.append(f"| [{name}]({name}.jsonl) | {panel} | "+" | ".join(map(str, counts))+" |")
        text.append("")
    return results, "\n".join(text)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--preliminary", action="store_true")
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    raw, text = report(not args.preliminary)
    prefix = "initial" if args.preliminary else "README"
    for p, content in [(out/(prefix+".json"), json.dumps(raw, indent=2)+"\n"), (out/(prefix+".md"), text)]:
        if args.check:
            assert p.read_text() == content
        else:
            with p.open("x") as f:
                f.write(content)
    print(text)
