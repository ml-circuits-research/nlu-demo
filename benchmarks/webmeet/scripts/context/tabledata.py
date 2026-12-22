"""Load only previously recorded training tables and the fixed component split."""
import json
import subprocess
from functools import cache
from hashlib import sha256
from pathlib import Path

base = Path(__file__).resolve().parents[2]
simulation = base.parents[2]/"sop-llm-dataset/datasets/common/simulation"
results = base/"results/context"
digest = lambda b: sha256(b).hexdigest()
sha = lambda s: digest(s.encode())
split = results/"grouped-curve/plan.json"
assert digest(split.read_bytes()) == "6b0e87f74a92c8d29ae227c0c99dcd933c4775377fbf221e64a3ece97ccf6a44"
plan = json.loads(split.read_bytes())


def data(path):
    raw = (simulation/path).read_bytes()
    assert digest(raw) == plan["sources"][str(path)]
    return list(map(json.loads, raw.splitlines()))


@cache
def tables():
    rows = []
    for suffix in ["008", "016", "036", "056", "076", "100"]:
        folder = Path("tables/tables-v1/group-"+suffix)
        refs = {(r["visitor"], r["id"]): r for r in data(folder/"evidence.jsonl")}
        for person in data(folder/"verified.jsonl"):
            visitor = person["visitor"]
            for answer in person["answers"]:
                ref = refs[visitor,answer["id"]]
                assert ref["replyHash"] == sha(answer["reply"])
                assert ref["syntaxHash"] == (sha(answer["syntax"]) if answer["syntax"] else None)
                c = ref["claims"][0]
                assert c["primary"] and c["axis"] == answer["id"]
                primary = None
                if c["sheet"] in (1,2,4,5) and c["opusVsSheet"] == c["solVsSheet"] == "agree":
                    assert c["pair"] == "agree"
                    primary = 1 if c["sheet"] > 3 else -1
                elif c["sheet"] is None and c["pair"] == "bothAbstain":
                    primary = 0
                secondary = [x["axis"] for x in ref["claims"] if not x["primary"] and
                             x["complete"] and x["pair"] == "agree"]
                assert len(secondary) == len(set(secondary)) and answer["id"] not in secondary
                rows.append(dict(visitor=visitor, axis=answer["id"], primary=primary, secondary=secondary,
                                 syntax=answer["syntax"], input=ref["replyHash"], length=ref["length"]))
    assert len(rows) == 5400
    return rows


def encode(inputs):
    script = Path(__file__).with_name("sop-values.mjs")
    stream = "".join(json.dumps(s)+"\n" for s in inputs)
    raw = subprocess.run(["node",script],input=stream,text=True,stdout=subprocess.PIPE,check=True).stdout
    config,*values = map(json.loads,raw.splitlines())
    assert config['bins'] == 16384 and len(values) == len(inputs)
    assert all((v is None) == (s is None) for v,s in zip(values,inputs))
    return values, dict(encoder=digest(script.read_bytes()),ids=sha(raw),bins=config["bins"])
