"""R24.3. Offline counts on original, immutable interviews and verified training traces."""
from pathlib import Path
from collections import Counter
from hashlib import sha256
import argparse
import gzip
import json

base = Path(__file__).resolve().parents[2]
root = base/"results/context"
data = base.parents[2]/"sop-llm-dataset/datasets/common/simulation/batches"
annotations = base/"cases/context/verification/confirmed.jsonl"
hashfile = lambda p: sha256(p.read_bytes()).hexdigest()
lines = lambda p: map(json.loads,p.read_bytes().splitlines())
read = lambda p: json.loads(p.read_bytes())
cases = {(r["visitor"],r["turn"]):r for r in lines(annotations)}
assert len(cases)==540
operations = ("tool.profile-observe","tool.profile-infer")
parser = argparse.ArgumentParser()
parser.add_argument("groups",nargs="+")
parser.add_argument("--check",action="store_true")
args = parser.parse_args()


def training():
    counts, complete, examples, hashes = Counter(),Counter(),[],{}
    for name in sorted(data.glob("tables-v1-*")):
        raw=gzip.decompress((name/"records.jsonl.gz").read_bytes())
        hashes[name.name]=sha256(raw).hexdigest()
        assert hashes[name.name]==read(name/"manifest.json")["sha256"]
        for s in map(json.loads,raw.splitlines()):
            assert s["split"]=="train" and s["accepted"]
            for t in s["turns"]:
                calls=[v["call"] for v in t["steps"]]
                assert calls[0]["type"]=="tool.profile-close" and calls[-1]["type"]=="tool.profile-ask"
                assert all(x["type"] in operations for x in calls[1:-1])
                n=len(calls)-2
                counts[n]+=1
                complete[n]+=int(t["complete"])
                examples.append(dict(batch=name.name,visitor=s["visitor"],key=t["label"],count=n,complete=t["complete"]))
    assert len(hashes)==6 and sum(counts.values())==5361
    return dict(sources=hashes,turns=sum(counts.values()),observations=counts,complete=complete,
                longest=[r for r in examples if r["count"]==max(counts)])


def counts(item,maximum):
    source = root/item["raw"]
    assert hashfile(source)==item["sha"]
    hist, longest, tail, errors = Counter(), [], Counter(), Counter()
    c = Counter()
    for visit in lines(source):
        for t in visit["turns"]:
            r = cases[visit["id"],t["turn"]]
            assert r["input"]==t["input"] and r["axis"]==t["expected"]["axis"]
            k=t["decisions"]
            assert k==len(t["positions"])
            hist[k]+=1
            c["scheduled"]+=1
            c["attempted"]+=int(k>0)
            c["blocked"]+=int(t["status"]=="blocked")
            if k>20:
                c["over20"]+=1
                c["over20Committed"]+=int(t["status"]=="committed")
            if r["result"]=="confirmed":
                c["verified"]+=1
                if k>20:
                    c["slowVerified"]+=1
                elif t["score"] is not None:
                    product=(t["score"]-3)*r["author"]
                    c["right" if product>0 else "opposite" if product<0 else "neutral"]+=1
            ar = []
            after = []
            for op in t["calls"]:
                if len(ar)>=maximum:
                    after.append(op["type"])
                if op["type"] in operations:
                    ar.append(op["args"]["axis"])
            if len(ar)>maximum:
                tail.update(after)
                c["pastTraining"]+=1
                c["pastRepeated"]+=int(len(set(ar))<len(ar))
                c["pastCommitted"]+=int(t["status"]=="committed")
            if len(ar)>maximum or k>20:
                errors[str(t.get("error",t["status"]))]+=1
                longest.append(dict(visitor=visit["id"],turn=t["turn"],decisions=k,observations=len(ar),
                                    distinct=len(set(ar)),status=t["status"],error=t.get("error"),
                                    firstAfter=after[0] if after else None,last=t["calls"][-1]["type"] if t["calls"] else None))
    assert c["scheduled"]==540 and c["verified"]==497
    c["maxDecisions"]=max(hist)
    c["failuresOnVerified"]=c["verified"]-c["right"]
    c.update({key:0 for key in ["over20","over20Committed","pastTraining","pastRepeated","pastCommitted",
                                 "right","opposite","slowVerified","blocked"]})
    return dict(raw=item["raw"],sha=item["sha"],weights=item["weights"],counts=c,histogram=hist,
                callsAfterTrainingMaximum=tail,errors=errors,long=longest)


def save(p,data):
    if args.check:
        assert p.read_text()==data
    else:
        with p.open("x") as f:
            f.write(data)


tr = training()
limit = max(tr["observations"])
folder = root/"stopping"
folder.mkdir(exist_ok=True)
raw = json.dumps(tr,indent=2)+"\n"
if (folder/"training.json").exists():
    assert (folder/"training.json").read_text()==raw
else:
    save(folder/"training.json",raw)
for group in args.groups:
    guide = read(root/"strict"/group/"report.json")
    assert guide["references"]==hashfile(annotations)
    record = {}
    text = ["# Decision lengths · "+group,"",
            "Additional visible diagnostic requested in review 24. Each row has 540 scheduled replies, including 497 "
            "verified directions. Above 20 recorded decisions the whole reply fails here, even if it committed. "
            "Direction columns count only verified replies with at most 20 decisions. The over-20 column covers all "
            "scheduled replies and is also shown within those 497. Do not add it to the failure count a second time. "
            "Skipped turns are kept. No runtime limit or original grade was changed.","",
            f"Beyond {limit} counts attempted profile observations exceeding the [maximum in recorded table replies](training.json). "
            "Repeated counts turns in that group where an axis was selected twice. Includes rejected attempts. "
            "Maximum is the number of decisions, including STOP when predicted. The log also preserves errors, "
            "operation counts in the tail, each affected visitor and the immutable input digests.","",
            f"| Candidate | Invoked | Blocked | Max | Over 20 | Over 20 verified | Beyond {limit} | Repeated | Right | Opposite | Failed of 497 |",
            "|---|"+"---:|"*10]
    for name,item in guide["reply"].items():
        entry=record[name]=counts(item,limit)
        c=entry["counts"]
        nums=[c[k] for k in ["attempted","blocked","maxDecisions","over20","slowVerified","pastTraining",
                              "pastRepeated","right","opposite","failuresOnVerified"]]
        text.append(f'| [{name}](../{item["raw"]}) | '+" | ".join(map(str,nums))+" |")
    text.extend(["",f"[Counts and failure records]({group}.json)."])
    save(folder/(group+".md"),"\n".join(text)+"\n")
    save(folder/(group+".json"),json.dumps(record,indent=2)+"\n")
    print(group,len(record))
