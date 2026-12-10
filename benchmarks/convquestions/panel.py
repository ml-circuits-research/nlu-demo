"""Reproduce the blinded ConvQuestions review panel and prepare final-answer judging."""
import argparse
import hashlib
import json
from pathlib import Path
from zipfile import ZipFile

ARCHIVE_SHA256 = "8cb9ef96a1278f16bac4f1b44980eaee60e6a878649647e9249e57e9a764bcc4"
PANEL_SHA256 = "bb79286d8361bfb653945c8e9ff6a7df8ff6304d87a5bd44d67b355159616e22"
CONFIRMATION_SHA256 = "cb90d3c5507cbaeb9a809b70771bc347e1d87d33fdf75e769895be5ee2a00800"
REFERENCE_HASHES = {
    PANEL_SHA256: "1c85e6ea86a90dde23196ab00b3d21364ecd28284e0a7ea21d5a3d7feaae1673",
    CONFIRMATION_SHA256: "babacc9ff75be4fa91e9e9e1f2692b7fb7ceccfbaec0d9d59b9610e037b3bf5d",
}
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


def sample(archive, output):
    if sha(archive.read_bytes()) != ARCHIVE_SHA256:
        raise ValueError("Changed ConvQuestions development archive")
    with ZipFile(archive) as source:
        dialogues = json.loads(source.read("dev_set/dev_set_ALL.json"))
    cases, references = [], {}
    for domain in sorted({row["domain"] for row in dialogues}):
        def order(row):
            return sha(("convquestions-dialogue-review-v1/" + str(row["conv_id"])).encode())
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
            if len(seen) == 8:
                break
    panel = encode(dict(partition="convquestions-dev-sample-v1", cases=cases)) + b"\n"
    if sha(panel) != PANEL_SHA256:
        raise ValueError("Changed dialogue selection")
    output.mkdir(parents=True, exist_ok=True)
    (output / "input.json").write_bytes(panel)
    (output / "references.json").write_bytes(encode(references) + b"\n")


def prepare(output, run_path, predictions_path):
    data = (output / "input.json").read_bytes()
    panel_hash = sha(data)
    if panel_hash not in REFERENCE_HASHES:
        raise ValueError("Changed panel file")
    run = json.loads(run_path.read_bytes())
    if run["panelSha256"] != panel_hash:
        raise ValueError("Predictions came from another panel")
    interrupted = sum(bool(row.get("failed")) for row in run["outcomes"])
    if interrupted and interrupted == len(run["outcomes"]):
        raise ValueError(f"{interrupted} turns stopped on runtime exceptions. Inspect and report run health before scoring.")
    if interrupted:
        print(f"Retaining all predictions including {interrupted} interrupted turns.")
    values = {(r["id"], r["turn"]): r["answer"] for r in run["outcomes"]}
    if len(values) != 200 or len(run["outcomes"]) != 200:
        raise ValueError("Expected 200 distinct turn predictions")
    references = json.loads((output / "references.json").read_bytes())
    if sha((output / "references.json").read_bytes()) != REFERENCE_HASHES[panel_hash]:
        raise ValueError("Changed reference answers")
    stories, predictions = [], []
    for row in json.loads(data)["cases"]:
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
    judging = commands.add_parser("prepare")
    for label in ("output", "run", "predictions"):
        judging.add_argument(label, type=Path)
    args = parser.parse_args()
    if args.command == "sample":
        sample(args.archive, args.output)
    else:
        prepare(args.output, args.run, args.predictions)
