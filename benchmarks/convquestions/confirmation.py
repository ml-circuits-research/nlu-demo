"""Draw one fresh ConvQuestions transfer sample from the authors' official test archive."""
from pathlib import Path
from zipfile import ZipFile
import argparse
import json
import re
import unicodedata
from panel import ARCHIVE_SHA256, write_panel, sha as digest

def normalized(value):
    return " ".join(unicodedata.normalize("NFKC", value).casefold().split())

def load(archive, split, checksum):
    if digest(archive.read_bytes()) != checksum:
        raise ValueError("Changed ConvQuestions archive")
    with ZipFile(archive) as data:
        return json.loads(data.read(f"{split}_set/{split}_set_ALL.json"))

def sample(development_archive, test_archive, original_panel, output, seed, per_domain, exclude_test_panel):
    if per_domain < 1:
        raise ValueError("Expected at least one conversation per domain")
    development = load(development_archive, "dev", ARCHIVE_SHA256)
    test = load(test_archive, "test", "a9a7d83ea4bf68bc5864db0ac8825f3e8ae880be7c7adc5fdb45e28647d4b417")
    prior, excluded = [], []
    for archive_rows, path in [(development, original_panel), *((test, path) for path in exclude_test_panel)]:
        contents = path.read_bytes()
        ids = {row["id"] for row in json.loads(contents)["cases"]}
        rows = [row for row in archive_rows if str(row["conv_id"]) in ids]
        if not rows or len(rows) != len(ids):
            raise ValueError(f"Unknown conversations in {path}")
        prior.extend(rows)
        excluded.append(digest(contents))
    seen_ids = {row["seed_entity"] for row in prior}
    seen_labels = {normalized(row["seed_entity_text"]) for row in prior}
    def answer_chain(row):
        return tuple(normalized(q["answer"]) for q in row["questions"])
    seen_chains = {answer_chain(row) for row in prior}
    cases, references = [], {}
    for domain in sorted({row["domain"] for row in test}):
        selected = 0
        def order(row):
            return digest((seed + "/" + str(row["conv_id"])).encode())
        for row in sorted((r for r in test if r["domain"] == domain), key=order):
            label = normalized(row["seed_entity_text"])
            chain = answer_chain(row)
            entity = row["seed_entity"]
            if not re.search(r"/Q\d+$", entity) or entity in seen_ids or label in seen_labels or chain in seen_chains:
                continue
            seen_ids.add(entity)
            seen_labels.add(label)
            seen_chains.add(chain)
            key = str(row["conv_id"])
            turns = row["questions"]
            cases.append(dict(id=key, domain=domain, turns=[
                dict(question=t["question"], role="public") for t in turns
            ]))
            references[key] = [dict(answer_text=t["answer_text"], answer=t["answer"]) for t in turns]
            selected += 1
            if selected == per_domain:
                break
        if selected != per_domain:
            raise ValueError(f"Too few distinct conversations in {domain}")
    write_panel(output, "convquestions-test-sample-v2", cases, references,
                dict(split="test", seed=seed, perDomain=per_domain, excludedPanels=excluded))

if __name__ == "__main__":
    args = argparse.ArgumentParser(description=__doc__)
    for field in ["development_archive", "test_archive", "original_panel", "output"]:
        args.add_argument(field, type=Path)
    args.add_argument("--seed", default="convquestions-public-confirmation-v2")
    args.add_argument("--per-domain", type=int, default=8)
    args.add_argument("--exclude-test-panel", type=Path, action="append", default=[])
    sample(**vars(args.parse_args()))
