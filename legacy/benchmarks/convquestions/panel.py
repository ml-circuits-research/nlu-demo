"""Reproduce the blinded ConvQuestions review panel and prepare final-answer judging."""
import argparse
import hashlib
import json
from pathlib import Path
from zipfile import ZipFile

ARCHIVE_SHA256 = "8cb9ef96a1278f16bac4f1b44980eaee60e6a878649647e9249e57e9a764bcc4"
CONTEXT = (
    "Public English factual dialogue. Human reference answers may use different names or dates. "
    "The assistant sees original questions and its own prior replies. Accept equivalent answers, "
    "or supported useful partial information. An irrelevant quote or a question unrelated to an "
    "essential missing detail does not resolve the request."
)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def encode(data):
    return json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode()


def write_panel(output, partition, cases, references, selection):
    data = encode(dict(partition=partition, cases=cases)) + b"\n"
    answers = encode(references) + b"\n"
    output.mkdir(parents=True, exist_ok=True)
    (output / "input.json").write_bytes(data)
    (output / "references.json").write_bytes(answers)
    (output / "manifest.json").write_bytes(encode(dict(
        inputSha256=sha(data), referencesSha256=sha(answers), selection=selection
    )) + b"\n")


def sample(archive, output, seed, per_domain):
    if per_domain < 1:
        raise ValueError("Expected at least one conversation per domain")
    if sha(archive.read_bytes()) != ARCHIVE_SHA256:
        raise ValueError("Changed ConvQuestions development archive")
    with ZipFile(archive) as source:
        dialogues = json.loads(source.read("dev_set/dev_set_ALL.json"))
    cases, references = [], {}
    for domain in sorted({row["domain"] for row in dialogues}):
        def order(row):
            return sha((seed + "/" + str(row["conv_id"])).encode())
        seen = set()
        for row in sorted((r for r in dialogues if r["domain"] == domain), key=order):
            if row["seed_entity"] in seen:
                continue
            seen.add(row["seed_entity"])
            key = str(row["conv_id"])
            turns = row["questions"]
            cases.append(dict(id=key, domain=domain, turns=[
                dict(question=t["question"], role="public") for t in turns
            ]))
            references[key] = [dict(answer_text=t["answer_text"], answer=t["answer"]) for t in turns]
            if len(seen) == per_domain:
                break
        if len(seen) != per_domain:
            raise ValueError(f"Too few distinct conversations in {domain}")
    write_panel(output, "convquestions-dev-sample-v1", cases, references,
                dict(split="dev", seed=seed, perDomain=per_domain))


def prepare(output, run_path, predictions_path):
    data = (output / "input.json").read_bytes()
    panel_hash = sha(data)
    answers = (output / "references.json").read_bytes()
    manifest_path = output / "manifest.json"
    if manifest_path.exists():
        manifest = json.loads(manifest_path.read_bytes())
        if manifest["inputSha256"] != panel_hash or manifest["referencesSha256"] != sha(answers):
            raise ValueError("Panel questions or references differ from the selection manifest")
    run = json.loads(run_path.read_bytes())
    if run["panelSha256"] != panel_hash:
        raise ValueError("Predictions came from another panel")
    interrupted = sum(bool(row.get("failed")) for row in run["outcomes"])
    if interrupted and interrupted == len(run["outcomes"]):
        raise ValueError(f"{interrupted} turns stopped on runtime exceptions. Inspect and report run health before scoring.")
    if interrupted:
        print(f"Retaining all predictions including {interrupted} interrupted turns.")
    values = {(r["id"], r["turn"]): r["answer"] for r in run["outcomes"]}
    cases = json.loads(data)["cases"]
    references = json.loads(answers)
    ids = {row["id"] for row in cases}
    keys = {(row["id"], turn) for row in cases for turn in range(1, len(row["turns"]) + 1)}
    if not keys or len(ids) != len(cases) or keys != values.keys() or len(values) != len(run["outcomes"]):
        raise ValueError("Missing, duplicated or unexpected conversations or predictions")
    if ids != references.keys() or any(len(references[row["id"]]) != len(row["turns"]) for row in cases):
        raise ValueError("References do not cover the panel")
    stories, predictions = [], []
    for row in cases:
        key = row["id"]
        questions = [dict(turn_id=i, input_text=t["question"]) for i, t in enumerate(row["turns"], 1)]
        stories.append(dict(id=key, story=CONTEXT, questions=questions,
                            answers=[dict(input_text=t["answer_text"]) for t in references[key]],
                            additional_answers={}))
        predictions.extend(dict(conversation=key, turn=i, answer=values[key, i])
                           for i in range(1, len(questions) + 1))
    source = encode(dict(data=stories))
    (output / "source-judge.json").write_bytes(source)
    predictions_path.write_bytes(encode(dict(datasetSha256=sha(source), sampleSha256=panel_hash,
                                            release=run["host"] + ":" + run["toolkit"], predictions=predictions)))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    selection = commands.add_parser("sample")
    selection.add_argument("archive", type=Path)
    selection.add_argument("output", type=Path)
    selection.add_argument("--seed", default="convquestions-dialogue-review-v1")
    selection.add_argument("--per-domain", type=int, default=8)
    judging = commands.add_parser("prepare")
    for label in ("output", "run", "predictions"):
        judging.add_argument(label, type=Path)
    args = parser.parse_args()
    if args.command == "sample":
        sample(args.archive, args.output, args.seed, args.per_domain)
    else:
        prepare(args.output, args.run, args.predictions)
