"""Offline scoring of the new archive outputs with the original mass38 measure()."""
from contextlib import redirect_stdout
from hashlib import sha256
from io import StringIO
from pathlib import Path
import argparse
import json
import runpy

here = Path(__file__).resolve().parent
web = here.parents[3]
workspace = web.parents[2]
parent = web / "results/context/mass38"
source = parent / "replies"
out = parent / "replies41"
legacy = here.parent / "replies.py"


def digest(path):
    return sha256(path.read_bytes()).hexdigest()


def load_reference():
    # replies.py also checks the old official summary when imported. Require
    # that archived summary beforehand so its creation branch cannot run.
    assert digest(legacy) == "9beaf0968a5d59511381bdd01b25da93ff5e71f0d6771a3f2a08d2fb5636157b"
    expected = "7a7f594e229f2167095fa9628fbc2cb4cc231623f6226da18e86b41c98dbafe0"
    assert digest(source / "summary.json") == expected
    assert digest(source / "preparation.json") == "b56a3a0f923316df70b45eb01865e134442a38433b10d6c9e5a34d8fc357a434"
    with redirect_stdout(StringIO()):
        previous = runpy.run_path(str(legacy))
    assert digest(source / "summary.json") == expected
    return previous


def summarize(archive, reference):
    key = archive.stem
    assert archive.suffix == ".zip"
    manifest = archive.with_suffix(".json")
    meta = json.loads(manifest.read_bytes())
    assert key == meta["name"]
    path = out / (key + ".json")
    doc = json.loads(path.read_bytes())
    assert doc["key"] == key and doc["mode"] == meta["mode"]
    study, prep = doc["study"], reference["prep"]
    assert study["script"] == digest(here / "run.mjs")
    assert study["reference"] == prep["study"]["script"] == digest(here.parent / "replies.mjs")
    assert study["weights"] == meta["sha256"] == digest(archive)
    assert study["manifest"] == digest(manifest)
    assert study["preparation"] == digest(source / "preparation.json")
    assert doc["verified"] == prep["verified"]
    for name in ("replies", "syntax"):
        assert study[name] == prep["study"][name]
    for case, base in zip(doc["records"], prep["prefix"], strict=True):
        for name in ("id", "key", "axis"):
            assert case[name] == base[name]
        assert list(case["trials"]) == list(reference["conditions"])
        for condition, trial in case["trials"].items():
            for name in ("before", "context"):
                assert trial[name] == base["trials"][condition][name]
    results = {c: reference["measure"](doc["records"], c) for c in reference["conditions"]}
    return dict(weights=study["weights"], manifest=study["manifest"],
                file=path.name, sha256=digest(path), results=results)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("stage", help="Output group name and default mass38 stage.")
    parser.add_argument("archives", nargs="*", type=Path, help="Optional explicit candidate ZIPs.")
    args = parser.parse_args()
    assert args.stage and all(c.isalnum() or c in "-_" for c in args.stage)
    models = workspace / "wireVM-webmeet/models"
    candidates = args.archives or [
        models / mode / "weights/candidates/mass38" / f"{mode}-mass38-{args.stage}-731.zip"
        for mode in ("toolVSS", "wireVSS")]
    reference = load_reference()
    entries = {}
    for archive in candidates:
        assert archive.stem not in entries
        entries[archive.stem] = summarize(archive, reference)
    summary = dict(labels=reference["report"]["labels"], fixtures=reference["prep"]["verified"],
                   reference=digest(legacy), driver=digest(here / "run.mjs"),
                   scorer=digest(Path(__file__)), stages=entries)
    path = out / (args.stage + ".json")
    if path.exists():
        assert json.loads(path.read_bytes()) == summary
    else:
        with path.open("x") as stream:
            stream.write(json.dumps(summary, indent=2) + "\n")
    print(path)
    for key, entry in entries.items():
        for condition, counts in entry["results"].items():
            print(key, condition, counts)


if __name__ == "__main__":
    main()
