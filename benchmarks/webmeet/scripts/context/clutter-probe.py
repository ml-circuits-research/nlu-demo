"""Summarize a fixed, separate given-operation pointer probe. No execution grades."""
from collections import Counter
from hashlib import sha256
from pathlib import Path
import json
import math
import sys

base = Path(__file__).resolve().parents[2]
root = base/"results/context/clutter"
train = base.parents[2]/"wireVM-webmeet/tests/lineage/context/boards/role-probe-v1"
dest = root/"role-probe-v1"
sha = lambda p:sha256(p.read_bytes()).hexdigest()
read = lambda f:list(map(json.loads,f.read_bytes().splitlines()))
cases = base/"cases/context/clutter/requests.jsonl"
assert sha(cases)=="9ca48d7ce1d48db94ae1842e7f5c8cf251303af142f4ee91dd75ec79e8b4be40"
queries = [c for c in read(cases) if len(c["expected"])==1]
assert len(queries)==250
cache = root/"reader.jsonl"
assert sha(cache)=="c07ae536d564995e7ea2d3d155fa6f271d511e70a4fb9b71026d63ee25ef4bcf"
readings = {r["id"]:r for r in read(cache)}
levels = ["short","256-middle","1000-middle","4000-middle"]
groups = list(dict.fromkeys(c["group"] for c in queries))
rows = read(dest/"raw.jsonl")
assert len(rows)==len(levels)*len(queries)
assert len({(r["condition"],r["id"]) for r in rows})==len(rows)
panels = {}
for label in levels:
    data = [r for r in rows if r["condition"]==label]
    for c,r in zip(queries,data,strict=True):
        assert r["id"]==c["id"] and r["group"]==c["group"]
        reading = readings[r["id"]]
        assert r["syntax"]==reading["syntaxSha256"] and r["readerError"]==reading["readerError"]
        before = int.from_bytes(sha256(c["id"].encode()).digest()[:4],"big")%32000
        def handle(name):
            return "obj"+str(1+(before+c["labels"].index(name)*7919)%32000)
        a = c["expected"][0]
        wanted = [handle(a["target"])]
        if a["op"]=="connect":
            wanted.append(handle(a["value"]))
        assert [b["expected"] for b in r["arguments"]]==([] if r["readerError"] else wanted)
        for b in r["arguments"]:
            for mode in ("pooled","roles"):
                p = b[mode]
                assert 1<=p["ties"]<=b["count"] and math.isfinite(p["best"])
                assert (p["selected"] is None)==(p["ties"]>1)
    panels[label] = data

table = ["# Given-operation argument diagnostic","",
         "Visible development. The evaluator supplies the operation and slots. **No scene edits, operation choices "
         "or stopping decisions are tested here.** For an arrow both endpoint pointers must be correct. "
         "One of the two endpoints alone earns no credit. Ties and unreadable inputs fail. "
         "The 50 two-edit requests are outside this diagnostic and remain in the actual drawing benchmark.","",
         "[Raw pointer decisions](raw.jsonl) · [Sources and model hashes](audit.json)","",
         "| Features | Board | Group | Cases | Correct targets | Ties | Unreadable | From | To |",
         "|---|---|---|---:|---:|---:|---:|---:|---:|"]
for mode in ("pooled","roles"):
    for level,data in panels.items():
        for group in ["all",*groups]:
            subset = [r for r in data if group in ("all",r["group"])]
            stats = Counter()
            for r in subset:
                args = r["arguments"]
                if not args:
                    stats["unreadable"]+=1
                    continue
                correct = [a[mode]["selected"]==a["expected"] for a in args]
                stats["right"]+=all(correct)
                stats["ties"]+=any(a[mode]["ties"]>1 for a in args)
                if len(correct)==2:
                    stats["from"]+=correct[0]
                    stats["to"]+=correct[1]
            ends = [stats["from"],stats["to"]] if group=="connect" else ["—","—"]
            fields = [mode,level,group,len(subset),stats["right"],stats["ties"],stats["unreadable"],*ends]
            table.append("| "+" | ".join(map(str,fields))+" |")
audit = dict(training={p.name:sha(p) for p in sorted(train.glob("*.json"))},raw=sha(dest/"raw.jsonl"),
             cases=sha(cases),reader=sha(cache),script=sha(Path(__file__).with_suffix(".mjs")))
assert set(audit["training"])=={"roles.json","pooled.json","training.json"}
for path,data in [("README.md","\n".join(table)),("audit.json",json.dumps(audit,indent=2))]:
    if "--check" in sys.argv:
        assert (dest/path).read_text()==data+"\n"
    else:
        with (dest/path).open("x") as fp:
            fp.write(data+"\n")
