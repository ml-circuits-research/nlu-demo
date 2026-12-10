"""Sample original Mintaka questions and prepare final-answer judging."""
import argparse
import hashlib
import json
from pathlib import Path

REVISION = "b6146ffb41562803c45df3c028b4cdad8c09dd4d"
TEST_SHA256 = "d2c94a7363d6374c67dacec3bd0ff26ab47c974d9fc5d85de91b555a89163221"
SOURCE = f"https://raw.githubusercontent.com/amazon-science/mintaka/{REVISION}/data/mintaka_test.json"


def sha(value):
    return hashlib.sha256(value).hexdigest()


def encode(value):
    return (json.dumps(value, ensure_ascii=False, separators=(",", ":")) + "\n").encode()


def sample(source, output, seed, per_complexity, exclude_panel):
    raw = source.read_bytes()
    if sha(raw) != TEST_SHA256:
        raise ValueError("Expected the pinned complete Mintaka test release")
    rows = json.loads(raw)
    excluded = set()
    for path in exclude_panel:
        excluded.update(row["id"] for row in json.loads(path.read_bytes())["cases"])
    if per_complexity < 1:
        raise ValueError("Expected a positive sample size per complexity type")
    selected = []
    for kind in sorted({row["complexityType"] for row in rows}):
        group = [row for row in rows if row["complexityType"] == kind and row["id"] not in excluded]
        group.sort(key=lambda row: sha((seed + "/" + row["id"]).encode()))
        if len(group) < per_complexity:
            raise ValueError("Insufficient unused questions for " + kind)
        selected.extend(group[:per_complexity])
    inputs = dict(partition="mintaka-test-balanced-complexity-v1", cases=[dict(
        id=row["id"], domain=row["complexityType"],
        turns=[dict(question=row["question"], role="public")]) for row in selected])
    references = {row["id"]: [dict(answer_text=row["answer"]["mention"],
        answer=row["answer"]["answer"], complexity=row["complexityType"], category=row["category"])]
        for row in selected}
    output.mkdir(parents=True, exist_ok=True)
    question_bytes, reference_bytes = encode(inputs), encode(references)
    (output / "input.json").write_bytes(question_bytes)
    (output / "references.json").write_bytes(reference_bytes)
    (output / "manifest.json").write_bytes(encode(dict(
        source=SOURCE, revision=REVISION, sourceSha256=TEST_SHA256,
        seed=seed, perComplexity=per_complexity, rows=len(selected),
        excludedPanels=[sha(path.read_bytes()) for path in exclude_panel],
        inputSha256=sha(question_bytes), referencesSha256=sha(reference_bytes))))


def prepare(panel, run_path, output):
    inputs = (panel / "input.json").read_bytes()
    references = (panel / "references.json").read_bytes()
    manifest = json.loads((panel / "manifest.json").read_bytes())
    run = json.loads(run_path.read_bytes())
    if manifest["inputSha256"] != sha(inputs) or manifest["referencesSha256"] != sha(references):
        raise ValueError("Changed frozen questions or references")
    if run["panelSha256"] != sha(inputs):
        raise ValueError("Predictions refer to another question panel")
    cases = json.loads(inputs)["cases"]
    answers = json.loads(references)
    expected = {(row["id"], 1) for row in cases}
    observed = {(row["id"], row["turn"]) for row in run["outcomes"]}
    if len(expected) != len(cases) or expected != observed or len(observed) != len(run["outcomes"]):
        raise ValueError("Missing, repeated or unexpected predictions")
    if set(answers) != {row["id"] for row in cases}:
        raise ValueError("References do not cover the panel")
    context = ("Public English single-turn complex question answering. Reference answers are guidance; "
        "accept semantically equivalent answers and independently valid alternatives. The assistant "
        "received only the original question, without annotated entities or answers.")
    source = encode(dict(data=[dict(id=row["id"], story=context,
        questions=[dict(turn_id=1, input_text=row["turns"][0]["question"])],
        answers=[dict(input_text=answers[row["id"]][0]["answer_text"])], additional_answers={})
        for row in cases]))
    (panel / "source-judge.json").write_bytes(source)
    output.write_bytes(encode(dict(datasetSha256=sha(source), sampleSha256=sha(inputs),
        release=run["host"] + ":" + run["toolkit"], predictions=[dict(
            conversation=row["id"], turn=row["turn"], answer=row["answer"])
            for row in run["outcomes"]])))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    sampling = commands.add_parser("sample")
    sampling.add_argument("source", type=Path)
    sampling.add_argument("output", type=Path)
    sampling.add_argument("--seed", default="mintaka-independent-composition-v1")
    sampling.add_argument("--per-complexity", type=int, default=25)
    sampling.add_argument("--exclude-panel", type=Path, action="append", default=[])
    judging = commands.add_parser("prepare")
    for name in ["panel", "run_path", "output"]:
        judging.add_argument(name, type=Path)
    args = vars(parser.parse_args())
    command = args.pop("command")
    (sample if command == "sample" else prepare)(**args)
