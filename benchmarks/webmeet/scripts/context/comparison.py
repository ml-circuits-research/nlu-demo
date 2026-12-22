"""One report per declared development comparison. No prediction or aggregate score."""
import argparse
import json
import runpy
from pathlib import Path

shared = runpy.run_path(str(Path(__file__).with_name("consensus-report.py")))
root, recount, sha, read = (shared[k] for k in ["root", "recount", "sha", "read"])
workspace = root.parents[4]
families = {
    "role-fit-v1": ("solo16","wide16"),
    "binding-v1": ("binding16",),
    "joint-100": ("joint100",),
    "gain-100": ("gain100",),
    "state-100": ("state100",),
    "refit-36": ("refit36",), "refit-100": ("refit100",),
    "finish-v1": ("finish16",),
    "refit-v1": ("refit16",),
    "abstain-v1": ("control16", "abstain16"),
    "balance-v1": ("allscore", "askedscore"),
    "interleaved-v1": ("separate", "interleaved"),
    "return-v1": ("before", "after"),
    "input-v1": ("values", "pointer"),
    "boundary-v1": ("unused8", "batch8", "both8"),
    "constant-v1": ("constant",),
    "combined-v1": ("repeated8", "pending8"),
    "arguments-v1": ("previous",),
    "paired-v1": ("repeated", "pending"),
    "history-v1": ("uniform", "distinct"),
    "definitions-v1": ("defnone", "defasked", "defall"),
    "tables-v1": ("tables8",),
    "tables-36": ("tables36",),
    "tables-v2": ("tables100",),
}
designs = {
    "role-fit-v1": "Compare pretraining on the joint comparisons with adding one training shard of enlarged boards.",
    "binding-v1": "Train role projections inside each interleaved argument dot product on its original 9,822 turns. All operations and STOP remain model decisions.",
    "joint-100": "Use both frozen learned contributions on the same interleaved policy. Compare against each alone.",
    "gain-100": "Learn gains on all original arguments while freezing the full refit100 model.",
    "state-100": "Fit the shared state projection on 5,287 first actions and 3,029 scores. "
                 "The same state feeds operation, STOP and all argument queries at every step.",
    "refit-36": "Refit only the shared current-value projection through visitor 36. "
                "Compare to the same frozen policy before refitting and with 16 additional visitors.",
    "refit-100": "Refit only the shared current-value projection through visitor 100. "
                 "Compare the same base with no projection and all smaller refits.",
    "finish-v1": "Reweight verified next questions after observations relative to continuing with another "
                 "observation. Compare the same one-pass CPU control on the interleaved checkpoint.",
    "refit-v1": "Freeze the original interleaved weights and fit the existing current-value projection "
                "on 892 approved scores for the requested dimension. Every argument uses that projection.",
    "abstain-v1": "One identical continuation of the interleaved checkpoint per arm. The revised "
                  "training coefficients emphasize verified empty answers and exclude only known "
                  "unsupported axes from the unlabelled alternatives during training.",
    "balance-v1": "Compare target with equal total training coefficients. Half of the interview "
                  "coefficients move to all authorized scores or only scores on the open dimension. "
                  "The original objective still supervises every other action.",
    "interleaved-v1": "Use 16 training visitors and 380 interruption turns. In separate the commands "
                      "run with the matching question open outside its interview. In interleaved the "
                      "identical commands run in that interview. Resume from the resulting state.",
    "return-v1": "Pair every training reply with a different draw-only message on a prepared board. "
                 "Both arms see the same extra drawing turns with their questions open. Only after "
                 "sees the repeated answer in the state produced by that command.",
    "input-v1": "Sum learned vectors of typed string values from the current SOP reading. "
                "Add to the joint decision state or to all argument queries. Same data as target. "
                "Repeated values and message length can both affect the vector norm.",
    "boundary-v1": "Use the same eight additional interviews as tables8. In unused8 a possible extra "
                   "observation contributes only its probability on as yet unscored axes of the same turn. "
                   "In batch8 each four new replies share an optimizer update. Both8 combines these changes.",
    "constant-v1": "Compare a preceding pointer with an all-ones input to the same projection. "
                   "The control has the same parameters but can learn only a shared offset.",
    "combined-v1": "Repeat the matched interruption experiment with the first four additional visitor pairs. "
                   "The first pass is identical. In the second pass only pending8 keeps a live question.",
    "arguments-v1": "Compare independent pointers to the same target training with a learned projection "
                    "of the previous argument. The extra parameters and the use of a previous validated "
                    "argument in training are potential confounders. Inference only sees previous predictions.",
    "paired-v1": "Repeat 4,035 historical turns twice, either always without an interview or "
                 "the second time with a real bank question open. Repeat assignments were locked before training.",
    "history-v1": "Retain the original marker on closed questions or distinguish their historical readings. "
                  "The control reserves identical role embeddings. Only the latter arm uses them.",
    "definitions-v1": "Read-only experimental memory with zero, the pending, or all dimensions defined. "
                      "The three policies share a split context, position budget, microbatch schedule and initialization. "
                      "No definition arm is eligible for the public demo.",
    "tables-v1": "Add verified branches from the first four pairs of fictional visitors. Additional turns "
                 "use one optimizer step each. A difference includes the effect of more updates.",
    "tables-36": "Repeat the tables8 protocol on the first 18 pairs. Both reply distribution and "
                 "number of parameter updates can change as visitors are added.",
    "tables-v2": "Compare the same pilot with all 50 visitor pairs. Questions use the same bank as training. "
                 "The author instructions changed between groups. More data also means more parameter updates.",
}


def candidates(family):
    for mode, suffix in [("wireVSS", "copied"), ("toolVSS", "sum")]:
        if family == "definitions-v1":
            if mode == "toolVSS":
                continue
            suffix = "split"
        controls = []
        if family.startswith("tables") or family in ("arguments-v1","constant-v1","input-v1","balance-v1"):
            controls.append(("consensus-v1", "target"))
            if family in ("tables-36", "tables-v2"):
                controls.append(("tables-v1", "tables8"))
        if family=="joint-100":
            controls.extend([("interleaved-v1","interleaved"),("gain-100","gain100"),("role-fit-v1","wide16")])
        if family in ("state-100","gain-100"):
            controls.extend([("interleaved-v1","interleaved"),("refit-100","refit100")])
        if family in ("refit-36","refit-100"):
            controls.extend([("interleaved-v1","interleaved"),("refit-v1","refit16")])
            if family=="refit-100":
                controls.append(("refit-36","refit36"))
        if family == "finish-v1":
            controls.append(("abstain-v1","control16"))
        if family=="role-fit-v1":
            controls.extend([("interleaved-v1","interleaved"),("binding-v1","binding16")])
        if family in ("refit-v1","abstain-v1","binding-v1"):
            controls.append(("interleaved-v1", "interleaved"))
        if family == "boundary-v1":
            controls.append(("tables-v1", "tables8"))
        if family == "constant-v1":
            controls.append(("arguments-v1", "previous"))
        if family == "combined-v1":
            controls.extend([("tables-v1", "tables8"), ("paired-v1", "repeated"), ("paired-v1", "pending")])
        yield mode, [(group, mode+"-"+name+"-"+suffix)
                     for group, name in controls+[(family, key) for key in families[family]]]


def output(path, text, check):
    if check:
        assert path.read_text() == text
    else:
        with path.open("x") as f:
            f.write(text)


def compare(family, check):
    reports = {}
    lines = ["# Development comparison for "+family, "", designs[family], "",
             "Same visible 108 visitor assignments. The first question is supplied. The policy has to "
             "close each question, score the reply and ask again. The question tool is constrained to the "
             "scheduled bank entry for coverage. A blocked reply remains in the denominator. "
             "Each model decides its own operations, arguments and stopping point.", "",
             "## Per-reply direction and state", "",
             "Correct direction on the requested dimension, at the first reply and across all five replies. "
             "Scored includes neutral estimates. Majority is a constant training majority per dimension "
             "on the same scored subset. Final counts correct directions still present in the profile "
             "at the fifth slot on committed turns. Unlabelled extra scores are not graded.", "",
             "| Policy | First / 108 | Right / 540 | Scored | Majority | Missing | Blocked | Extra | Final / 540 |",
             "|---|---:|---:|---:|---:|---:|---:|---:|---:|"]
    procedure = ["", "## Interaction and controls", "",
                 "Finished counts interviews whose fifth reply committed. Asked counts follow-up questions, "
                 "including any asked after the last reply. Draw and stored facts use a separate continuity "
                 "test without a pending profile question. Stored facts do not measure knowledge.", "",
                 "| Policy | Finished / 108 | Asked | Rejected | Paired questions / 32 | Draw / 32 | Stored / 141 |",
                 "|---|---:|---:|---:|---:|---:|---:|"]
    for mode, group in candidates(family):
        ref = None
        initial = set()
        for folder, name in group:
            r, ref = recount(folder, name, ref)
            archive = workspace / "wireVM-webmeet/models" / mode / "weights/candidates" / folder / (name+".zip")
            meta = read(archive.with_suffix(".json"))
            assert sha(archive) == meta["sha256"] == r["weights"]
            if family in ("history-v1", "definitions-v1"):
                initial.add((meta["params"]["init"], meta["params"]["trainingRecords"]))
                assert len(initial) == 1
            reports[name] = r
            first, final = r["profile"][0], r["profile"][-1]
            reply, process = final["reply"], final["process"]
            assert reply["scheduled"] == 540
            relative = "../"+folder+"/"
            lines.append(f"| [{name}]({relative}visitors/{name}.jsonl) | {first['reply']['correct']} | "
                         f"{reply['correct']} | {reply['scored']} | {reply['majorityCorrectScored']} | "
                         f"{reply['noEstimate']} | {reply['blocked']} | {reply['extraScores']} | "
                         f"{final['snapshot']['correct']} |")
            procedure.append(f"| [{name}]({relative}continuity/{name}.jsonl) | {final['completed']} | "
                             f"{process['asked']} | {process['rejections']} | "
                             f"[{r['shortAnswers']['directionCorrect']}]({relative}questions/{name}.json) | "
                             f"{r['continuity'].get('draw', 0)} | {r['continuity'].get('facts', 0)} |")
    lines += procedure + ["", "[Recount](report.json) includes paired differences relative to the first row "
                          "of each model family on jointly scored and scheduled replies. Intervals use 10,000 "
                          "resamples of whole visitors with seed 731. The same examples are reused in development. "
                          "Neither choosing a smaller scored subset nor asking more questions alone establishes "
                          "that profiles are more accurate."]
    for file, content in [("README.md", "\n".join(lines)), ("report.json", json.dumps(reports, indent=2))]:
        output(root / family / file, content+"\n", check)
    print("\n".join(s for s in lines if s.startswith("| [")))


def knowledge(family, check):
    results = {}
    lines = ["# Knowledge and interruptions", "",
             "Visible cases. Each pair starts with a blank world or the same open optimism question. "
             "Count exact raw responses with evidence where requested. Each session starts afresh. "
             "The 124 mixed turns include non-knowledge dialogue. A profile change on a mixed turn "
             "does not by itself establish an error.", "",
             "| Policy | Start | Single / 215 | Mixed / 124 | Whole mixed sessions / 31 | Refusals | Profile changes |",
             "|---|---|---:|---:|---:|---:|---:|"]
    if family == "consensus-v1":
        group = [(mode, [(family, f"{mode}-{arm}-{suffix}") for arm in ("agreed", "target", "complete")])
                 for mode, suffix in [("wireVSS", "copied"), ("toolVSS", "sum")]]
    else:
        group = candidates(family)
    for mode, names in group:
        for folder, name in names:
            path = root/folder/"knowledge"/(name+".json")
            cases = read(path)
            assert len(cases) == 2
            for file, r in cases.items():
                raw = path.parent / Path(file).name
                assert r["sha256"] == sha(raw)
                assert r["mode"] == mode
                assert r["weights"] == read(root/folder/"visitors"/(name+".summary.json"))["weights"]
                s, m = [r["groups"][k] for k in ("single", "mixed")]
                assert (s["turns"], m["turns"]) == (215, 124)
                key = (name, r["fixture"] or "blank")
                assert key[1] in ("blank", "optimism") and key not in results
                results[key] = r
                lines.append(f"| [{name}](../../{folder}/knowledge/{raw.name}) | {key[1]} | "
                             f"{s['withEvidence']} | {m['withEvidence']} | {r['complete']['mixed']} | "
                             f"{s['refused']+m['refused']} | {s['profileChanged']+m['profileChanged']} |")
    output(root/family/"knowledge/README.md", "\n".join(lines)+"\n", check)
    print("\n".join(lines[7:]))


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("family", choices=[*families, "consensus-v1"])
    p.add_argument("--knowledge", action="store_true")
    p.add_argument("--check", action="store_true")
    a = p.parse_args()
    if a.knowledge:
        assert a.family != "definitions-v1"
        knowledge(a.family, a.check)
    else:
        assert a.family != "consensus-v1", "Use consensus-report.py"
        compare(a.family, a.check)
