"""Standalone R21.3 development reference. No imports from runtime or model code."""
import argparse
from collections import Counter
import gzip
from hashlib import sha256
import json
from pathlib import Path
import re
import torch
from lengths import ROOT, BASE, RESULTS, schedule, bucket, read, inputs, lines

DATA = ROOT/"sop-llm-dataset/datasets"
SIM = DATA/"common/simulation"
STAGES = {8: [4], 16: [4, 8], 36: [4, 8, 16], 100: [4, 8, 16, 32, 64]}
GROUPS = [8, 16, 36, 56, 76, 100]
digest = lambda s: sha256(s.encode()).hexdigest()
token = re.compile(r"(?u)\b\w\w+\b")


def vectorize(text):
    words = token.findall(text.lower())
    counts = Counter((k,) for k in words)
    counts.update(zip(words, words[1:]))
    return counts


def fit(train, test):
    vocab = {}
    train_keys = {digest(t) for t, y in train}
    assert not train_keys.intersection(r["input"] for r in test)
    features = [vectorize(t) for t, y in train]
    for f in features:
        for k in f:
            vocab.setdefault(k, len(vocab))

    def matrix(rows):
        indices, values = [], []
        for i, f in enumerate(rows):
            for k, n in f.items():
                if k in vocab:
                    indices.append((i, vocab[k]))
                    values.append(n)
        return torch.sparse_coo_tensor(torch.tensor(indices, dtype=torch.long).reshape(-1, 2).t(),
                                       torch.tensor(values, dtype=torch.float64),
                                       (len(rows), len(vocab))).coalesce()

    x = matrix(features)
    y = torch.tensor([int(d > 0) for _, d in train], dtype=torch.float64)
    assert 0 < y.sum() < len(y)
    w = torch.zeros(len(vocab)+1, dtype=torch.float64, requires_grad=True)
    optimizer = torch.optim.LBFGS([w], line_search_fn="strong_wolfe", max_iter=500,
                                  tolerance_grad=1e-8, tolerance_change=1e-11)

    def logits(m):
        return torch.sparse.mm(m, w[:-1, None]).flatten()+w[-1]

    def closure():
        optimizer.zero_grad()
        l = torch.nn.functional.binary_cross_entropy_with_logits(logits(x), y, reduction="sum")
        l = l+.5*w[:-1].square().sum()
        l.backward()
        return l

    optimizer.step(closure)
    loss = float(closure().detach())
    with torch.no_grad():
        z = logits(matrix([vectorize(r["text"]) for r in test]))
        assert torch.isfinite(z).all()
    predictions = [{**{k: v for k, v in r.items() if k != "text"},
                    "logit": value, "prediction": 1 if value > 0 else -1}
                   for r, value in zip(test, z.tolist(), strict=True)]
    meta = dict(rows=len(train), high=int(y.sum()), vocabulary=len(vocab), loss=loss,
                iterations=optimizer.state[w]["n_iter"], maxGradient=float(w.grad.abs().max()),
                trainDigest=digest(json.dumps([(digest(t), d) for t, d in train])))
    return meta, predictions


def example(name, key, text, direction):
    assert direction in (-1, 1)
    return dict(panel=name, key=key, text=text, input=digest(text), expected=direction,
                length=bucket(len(text.split())))


def visible():
    rows = []
    people = schedule()
    replies = [v for k in "abc" for v in lines(read(DATA/f"profiling/interview-v6/development/dev-{k}.jsonl"))]
    for v, case in zip(replies, people, strict=True):
        for i, (text, t) in enumerate(zip(v["answers"], case["turns"], strict=True)):
            assert digest(text) == t["input"]
            rows.append(example("scheduled", v["id"]+"/"+str(i+1), text, t["direction"]))
    pairs = lines(read(BASE/"cases/context/lengths/paired.jsonl",
                       "37c7dde241be134dbcab89533cdb42b803b9f229e84a49ffab743d94e3cb86e2"))
    for c in pairs:
        for kind in ("short", "long"):
            rows.append(example(kind, c["id"], c[kind], c["direction"]))
    assert len(rows) == 756
    return rows


def approved(n):
    training, secondary = [], Counter()
    for name in ["consensus-v1"]+[f"tables-v1-{i:03}" for i in GROUPS if i <= n]:
        path = SIM/"batches"/name
        log = gzip.decompress(read(path/"records.jsonl.gz"))
        assert sha256(log).hexdigest() == json.loads(read(path/"manifest.json"))["sha256"]
        for s in lines(log):
            assert s["split"] == "train" and s["accepted"]
            for t in s["turns"]:
                votes = {}
                for step in t["steps"]:
                    c = step["call"]
                    if c["type"] in ("tool.profile-infer", "tool.profile-observe"):
                        axis = c["args"]["axis"].removeprefix("axis.")
                        assert axis not in votes
                        votes[axis] = int(c["args"]["score"].removeprefix("score."))
                primary = votes.pop(t["open"]["axis"], 3)
                if primary != 3:
                    training.append((t["say"], 1 if primary > 3 else -1))
                secondary.update("high" if a > 3 else "low" if a < 3 else "neutral" for a in votes.values())
    return training, dict(secondary)


def internal(n):
    roster = lines(read(SIM/"authors/tables-v1/roster.jsonl",
                        "46d56076307dee36feb6984dd84e0dc43ba8e9da25e3ecb4daaad657c5de5e6d"))
    profiles = {v["id"]: v for v in roster}
    result, pairs = {}, {}
    for i in GROUPS:
        if i > n:
            break
        path = SIM/f"tables/tables-v1/group-{i:03}/verified.jsonl"
        for row in lines(read(path)):
            v = profiles[row["visitor"]]
            k = int(v["id"].split("-")[1])
            assert v["split"] == "train" and k not in result
            result[k] = []
            pairs[k] = v["pair"]
            for item in row["answers"]:
                value = v["reference"].get(item["id"])
                if value in (1, 2, 4, 5):
                    result[k].append(example("tables", v["id"]+"/"+item["id"], item["reply"],
                                             1 if value > 3 else -1))
    assert sorted(result) == list(range(1, n+1))
    last = max(STAGES[n])
    held = {pairs[i] for i in range(last+1, n+1)}
    assert len(held)*2 == n-last
    test = [item for i in range(last+1, n+1) for item in result[i]]
    for size in STAGES[n]:
        group = {pairs[i] for i in range(1, size+1)}
        assert not group & held and len(group)*2 == size
        yield size, [(item["text"], item["expected"]) for i in range(1, size+1) for item in result[i]], test


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("size", type=int, choices=[0, *STAGES])
    parser.add_argument("out", type=Path)
    a = parser.parse_args()
    torch.set_num_threads(1)
    a.out.mkdir(parents=True)
    results = {}
    jobs = []
    if a.size in (0, 8, 100):
        train, reference = approved(a.size)
        jobs.append(("visible", train, visible(), reference))
    if a.size:
        jobs.extend((f"tables-{n}", train, test, None) for n, train, test in internal(a.size))
    for name, train, test, reference in jobs:
        info, rows = fit(train, test)
        if reference is not None:
            info["secondaryTraining"] = reference
        raw = "".join(json.dumps(r, separators=(",", ":"))+"\n" for r in rows)
        (a.out/(name+".jsonl")).write_text(raw)
        info["predictions"] = digest(raw)
        results[name] = info
        print(name, info)
    info = dict(trainingVisitors=a.size, inputs=inputs, torch=torch.__version__, results=results)
    (a.out/"manifest.json").write_text(json.dumps(info, indent=2)+"\n")


if __name__ == "__main__":
    main()
