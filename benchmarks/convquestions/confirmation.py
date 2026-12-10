"""Draw one fresh ConvQuestions transfer sample from the authors' official test archive."""
from collections import Counter
from pathlib import Path
from zipfile import ZipFile
import argparse
import json
import re
import unicodedata
from panel import ARCHIVE_SHA256, CONFIRMATION_SHA256, PANEL_SHA256, REFERENCE_HASHES, encode, sha as digest

def normalized(value):
    return " ".join(unicodedata.normalize("NFKC", value).casefold().split())

def load(archive, split, checksum):
    if digest(archive.read_bytes()) != checksum:
        raise ValueError("Changed ConvQuestions archive")
    with ZipFile(archive) as data:
        return json.loads(data.read(f"{split}_set/{split}_set_ALL.json"))

def sample(development_archive, test_archive, original_panel, output):
    development = load(development_archive, "dev", ARCHIVE_SHA256)
    test = load(test_archive, "test", "a9a7d83ea4bf68bc5864db0ac8825f3e8ae880be7c7adc5fdb45e28647d4b417")
    if digest(original_panel.read_bytes()) != PANEL_SHA256:
        raise ValueError("Missing original review cohort")
    prior_ids = {row["id"] for row in json.loads(original_panel.read_bytes())["cases"]}
    prior = [row for row in development if str(row["conv_id"]) in prior_ids]
    seen_ids = {row["seed_entity"] for row in prior}
    seen_labels = {normalized(row["seed_entity_text"]) for row in prior}
    def answer_chain(row):
        return tuple(normalized(q["answer"]) for q in row["questions"])
    seen_chains = {answer_chain(row) for row in prior}
    cases, references = [], {}
    for domain in sorted({row["domain"] for row in test}):
        selected = 0
        def order(row):
            return digest(("convquestions-public-confirmation-v2/" + str(row["conv_id"])).encode())
        for row in sorted((r for r in test if r["domain"] == domain), key=order):
            label = normalized(row["seed_entity_text"])
            chain = answer_chain(row)
            seed = row["seed_entity"]
            if not re.search(r"/Q\d+$", seed) or seed in seen_ids or label in seen_labels or chain in seen_chains:
                continue
            seen_ids.add(seed)
            seen_labels.add(label)
            seen_chains.add(chain)
            key = str(row["conv_id"])
            turns = row["questions"]
            cases.append(dict(id=key, domain=domain, turns=[
                dict(question=t["question"], role="public") for t in turns
            ]))
            references[key] = [dict(answer_text=t["answer_text"], answer=t["answer"]) for t in turns]
            selected += 1
            if selected == 8:
                break
    if len(cases) != 40 or any(len(c["turns"]) != 5 for c in cases):
        raise ValueError(f"Incomplete panel: {Counter(c['domain'] for c in cases)}")
    output.mkdir(parents=True, exist_ok=True)
    panel = encode(dict(partition="convquestions-test-sample-v2", cases=cases)) + b"\n"
    reference_bytes = encode(references) + b"\n"
    if digest(panel) != CONFIRMATION_SHA256 or digest(reference_bytes) != REFERENCE_HASHES[CONFIRMATION_SHA256]:
        raise ValueError("Changed confirmation questions or references")
    for name, contents in [("input.json", panel), ("references.json", reference_bytes)]:
        (output / name).write_bytes(contents)
        print(name, digest(contents))

if __name__ == "__main__":
    args = argparse.ArgumentParser(description=__doc__)
    for field in ["development_archive", "test_archive", "original_panel", "output"]:
        args.add_argument(field, type=Path)
    sample(**vars(args.parse_args()))
