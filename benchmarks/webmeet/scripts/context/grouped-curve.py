"""New training-only curve. Preserve connected components of duplicate replies and visitor pairs."""
from collections import Counter, defaultdict
from hashlib import sha256
from pathlib import Path
import json
import random
import runpy
import sys

base = Path(__file__).resolve().parents[2]
source = base.parents[2]/"sop-llm-dataset/datasets/common/simulation"
out = base/"results/context/grouped-curve"
sha = lambda data:sha256(data).hexdigest()
digest = lambda s:sha(s.encode())
files = {}
command = sys.argv[1]
assert command in ("plan","fit","report","check")
out.mkdir(parents=True,exist_ok=True)


def lines(path):
    data = (source/path).read_bytes()
    files[str(path)] = sha(data)
    return map(json.loads,data.splitlines())


def lock(path,text,create):
    if create:
        with (out/path).open("x") as f:
            f.write(text)
    else:
        assert (out/path).read_text()==text


people = {v["id"]:v for v in lines("authors/tables-v1/roster.jsonl")}
assert len(people)==100 and files["authors/tables-v1/roster.jsonl"]=="46d56076307dee36feb6984dd84e0dc43ba8e9da25e3ecb4daaad657c5de5e6d"
pairs, shared, records, hashes = (defaultdict(list) for _ in range(4))
for suffix in ["008","016","036","056","076","100"]:
    group = Path("tables/tables-v1/group-"+suffix)
    evidence = {(e["visitor"],e["id"]):e for e in lines(group/"evidence.jsonl")}
    for item in lines(group/"verified.jsonl"):
        v=item["visitor"]
        p=people[v]
        assert p["split"]=="train" and v not in hashes
        pairs[p["pair"]].append(v)
        assert len(item["answers"]) == len({a["id"] for a in item["answers"]}) == 54
        for a in item["answers"]:
            axis=a["id"]
            text=a["reply"]
            h=digest(text)
            hashes[v].append(h)
            shared[h].append(v)
            e=evidence[v,axis]
            c=e["claims"][0]
            assert e["replyHash"]==h and c["axis"]==axis and c["primary"]
            value=p["reference"].get(axis)
            assert value==c["sheet"]
            if value not in (1,2,4,5):
                continue
            records[v].append(dict(visitor=v,axis=axis,text=text,input=h,length=e["length"],
                expected=1 if value>3 else -1,verified=c["solVsSheet"]==c["opusVsSheet"]=="agree"))

assert set(records)==set(people)==set(hashes) and all(len(p)==2 for p in pairs.values())
links = {k:set() for k in people}
duplicates = {h:sorted(set(v)) for h,v in shared.items() if len(set(v))>1}
for members in [*pairs.values(),*duplicates.values()]:
    for v in members:
        links[v].update(members)
components = []
remaining = set(people)
while remaining:
    todo={min(remaining)}
    found=set()
    while todo:
        v=todo.pop()
        found.add(v)
        todo.update(links[v]-found)
    remaining.difference_update(found)
    components.append(sorted(found))

rng=random.Random(731)
folds=[]
for k,held in enumerate(components):
    order=[i for i in range(len(components)) if i!=k]
    rng.shuffle(order)
    chosen=[]
    train=[]
    for n in [8,16,36,100-len(held)]:
        for i in order:
            if i not in chosen and len(train)+len(components[i])<=n:
                train.extend(components[i])
                chosen.append(i)
        assert len(train)==n
        assert not set(train).intersection(held)
        assert not {h for v in train for h in hashes[v]} & {h for v in held for h in hashes[v]}
        folds.append(dict(fold=k,stage=str(n) if n<=36 else "remaining",train=train.copy(),held=held))
    assert set(train+held)==set(people)
plan = dict(split="train",sources=files,components=components,duplicates=duplicates,folds=folds,
            reader=sha(Path(__file__).with_name("word-count.py").read_bytes()))
raw=json.dumps(plan,indent=2)+"\n"
lock("plan.json",raw,command=="plan")
print(len(components),"groups",len(duplicates),"shared replies",Counter(map(len,components)),flush=True)
if command=="plan":
    sys.exit(0)
if command=="fit":
    wc=runpy.run_path(str(Path(__file__).with_name("word-count.py")))
    wc["torch"].set_num_threads(1)
    with (out/"runs.jsonl").open("x") as f:
        for r in folds:
            train=[(a["text"],a["expected"]) for v in r["train"] for a in records[v]]
            test=[a for v in r["held"] for a in records[v]]
            meta,predictions=wc["fit"](train,test)
            f.write(json.dumps(dict(plan=digest(raw),fold=r["fold"],stage=r["stage"],meta=meta,rows=predictions))+"\n")
            f.flush()
            if r["stage"]=="remaining":
                print(r["fold"],len(r["train"]),len(test),flush=True)
    sys.exit(0)

stages=defaultdict(dict)
sizes=defaultdict(list)
for f,line in zip(folds,(out/"runs.jsonl").read_bytes().splitlines(),strict=True):
    result=json.loads(line)
    stage=f["stage"]
    assert result["plan"]==digest(raw) and result["stage"]==stage and result["fold"]==f["fold"]
    train=[(a["input"],a["expected"]) for v in f["train"] for a in records[v]]
    assert result["meta"]["trainDigest"]==digest(json.dumps(train)) and len(train)==result["meta"]["rows"]
    sizes[stage].append(len(f["train"]))
    for p,a in zip(result["rows"],[a for v in f["held"] for a in records[v]],strict=True):
        key=(p["visitor"],p["axis"])
        assert key not in stages[stage]
        assert p["prediction"]==(1 if p["logit"]>0 else -1)
        assert {k:v for k,v in p.items() if k not in ("logit","prediction")}=={k:v for k,v in a.items() if k!="text"}
        stages[stage][key]=p
table=["# Internal grouped learning curve","",
       "All 100 fictional training visitors appear once in the test part of each stage. Each fit holds out "
       "one full component of visitor pairs linked by shared replies. Labels are the assigned directions. "
       "The confirmed subset also requires both readers to agree with the sheet. These replies are correlated. "
       "The reader receives only the reply and must give a direction.","",
       "[Protocol](../../../scripts/context/grouped-curve.md) · [Components, hashes and folds](plan.json) · "
       "[All raw fits and predictions](runs.jsonl)","",
       "| Train visitors | References | Length | Test visitors | Right | Opposite | Replies | Right share |",
       "|---|---|---|---:|---:|---:|---:|---:|"]
for stage, items in stages.items():
    assert set(items)==set(stages["8"]) and len(items)==sum(map(len,records.values()))
    a,b=min(sizes[stage]),max(sizes[stage])
    label=str(a) if a==b else f"{a}–{b}"
    for verified in [False,True]:
        for length in ("all","short","medium","long"):
            sample=[p for p in items.values() if (not verified or p["verified"]) and length in ("all",p["length"])]
            visitors=len({p["visitor"] for p in sample})
            right=sum(p["prediction"]==p["expected"] for p in sample)
            n=len(sample)
            group="confirmed" if verified else "assigned"
            table.append(f"| {label} | {group} | {length} | {visitors} | {right} | {n-right} | {n} | {right/n:.1%} |")
lock("README.md","\n".join(table)+"\n",command=="report")
