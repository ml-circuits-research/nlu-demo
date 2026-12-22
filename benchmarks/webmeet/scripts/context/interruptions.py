"""Recount the paired interruption diagnostic from raw model outputs."""
from collections import Counter
from hashlib import sha256
from pathlib import Path
import json
import sys

out = Path(__file__).resolve().parents[2] / "results/context/interruptions"
root = out.parents[5]
digest = lambda p: sha256(p.read_bytes()).hexdigest()
script = digest(Path(__file__).with_suffix(".mjs"))
assert script == "8b58e7618b9f98899fd37b0a8940137a69a929b16946fd0b8d1272d6ece3c84f"
arms = {"consensus-v1": ["target"], "paired-v1": ["repeated", "pending"],
        "history-v1": ["uniform", "distinct"], "arguments-v1": ["previous"]}


def recount(path, folder, mode):
    model = root / "wireVM-webmeet/models" / mode / "weights/candidates" / folder / (path.stem+".zip")
    weights = digest(model)
    records = [json.loads(line) for line in path.read_bytes().splitlines()]
    assert len(records) == len({r["id"] for r in records}) == 108
    assert len({r["drawing"] for r in records}) == 32
    assignment = [[r["id"], r["drawing"]] for r in records]
    challenge = sha256(json.dumps(assignment, separators=(",", ":")).encode()).hexdigest()
    assert challenge == "eebd6cccf3c7787e28d6f9178076c42d8e107a0b640994e34d3bf62d545a2b7b"
    count = Counter()
    seen = {}
    for r in records:
        assert r["mode"] == mode and r["weights"] == weights
        assert r["assignment"] == challenge and r["script"] == script
        assert r["cases"] == "ea1b2c42bdf965f1dbcdb5a0e622f1b2f5eaccc69cfa1bac98577cc78fdf300c"
        correct = {}
        noop = r["initial"] == r["goal"]
        count["noChange"] += noop
        for k in ("blank", "open"):
            t = r[k]
            ok = t["invoked"] and not t["error"] and t["boardMatches"]
            correct[k] = ok
            count[k+"Right"] += ok
            count[k+"NoChangeRight"] += ok and noop
            count[k+"Strict"] += ok and t["focusMatches"] and t["pendingMatches"]
            count[k+"Rejected"] += bool(t["error"])
            count[k+"ProfileChanged"] += t["profileChanged"]
            count[k+"MissingDecision"] += not t["invoked"]
        seen.setdefault(r["drawing"], []).append(correct["blank"])
        count["gain"] += correct["open"] and not correct["blank"]
        count["loss"] += correct["blank"] and not correct["open"]
        reply = r["reply"]
        if reply is None:
            count["unreadable" if r["readerFailure"] else "lostQuestion"] += 1
            continue
        count["replies"] += 1
        count["changedBoardOnReply"] += reply["boardChanged"]
        count["followUps"] += reply["followUp"]
        score = reply["score"]
        if reply["error"] or not reply["invoked"]:
            count["replyRejected"] += 1
        elif score is None:
            count["replyOmitted"] += 1
        else:
            sign = (score > 3) - (score < 3)
            count["replyRight" if sign == r["expected"] else "replyOpposite" if sign else "replyNeutral"] += 1
    assert count["unreadable"] == 1
    assert sum(count[k] for k in ("lostQuestion", "unreadable", "replies")) == 108
    assert sum(count[k] for k in ("replyRight", "replyOpposite", "replyNeutral", "replyOmitted",
                                  "replyRejected")) == count["replies"]
    count["inconsistentBlankDrawings"] = sum(len(set(x)) > 1 for x in seen.values())
    return {"weights": weights, "raw": digest(path), "counts": count}


table = ["# Drawing during an interview", "",
         "Visible development. The [registered protocol](../../../scripts/context/interruptions.md) "
         "pairs 32 different commands with 108 first replies. Each column counts events in those same "
         "108 trials. The same board request is tested before and during the interview. "
         "The visible board must match after a committed action. Gain and loss are paired changes. "
         "Profile changes refer to the drawing turn. Correct reply direction counts all 108 scheduled "
         "replies, including one unreadable input. A reply is attempted only with the original question still open.",
         "", "| Policy | Blank | Open | Gain | Loss | Refused open | Profile changes | Reply tried | Reply right | Next question |",
         "|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|"]
data = {}
for mode, suffix in (("wireVSS", "copied"), ("toolVSS", "sum")):
    for folder, conditions in arms.items():
        for condition in conditions:
            name = f"{mode}-{condition}-{suffix}"
            data[name] = recount(out/(name+".jsonl"), folder, mode)
            c = data[name]["counts"]
            table.append(f"| [{name}]({name}.jsonl) | {c['blankRight']} | {c['openRight']} | {c['gain']} | "
                         f"{c['loss']} | {c['openRejected']} | {c['openProfileChanged']} | {c['replies']} | "
                         f"{c['replyRight']} | {c['followUps']} |")
table += ["", "One of the 32 commands has an unchanged reference drawing. [Detailed counts](report.json) "
          "include repeated no-op cases, matches with correct focus and pending state, incorrect directions, "
          "missing replies and unwanted edits during the answer. A high drawing count alone can hide a "
          "damaged interview. These are prepared interruptions, not independent visitors in natural conversations."]
for key, body in (("report.json", json.dumps(data, indent=2)), ("README.md", "\n".join(table))):
    path = out/key
    if "--check" in sys.argv:
        assert path.read_text() == body+"\n"
    else:
        with path.open("x") as f:
            f.write(body+"\n")
print("\n".join(table[5:17]))
