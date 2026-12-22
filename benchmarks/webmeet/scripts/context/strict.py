"""Recount the locked additional development diagnostic using saved decisions only."""
from collections import Counter
from hashlib import sha256
from pathlib import Path
import argparse
import json

base = Path(__file__).resolve().parents[2]
root = base/"results/context"
read = lambda f: json.loads(f.read_bytes())
lines = lambda f: [json.loads(row) for row in f.read_bytes().splitlines()]
digest = lambda f: sha256(f.read_bytes()).hexdigest()
cohorts = {
    "original":10, "lexical-v1":6, "mixed-v1":6, "consensus-v1":6, "constant-v1":2, "arguments-v1":2,
    "paired-v1":4, "history-v1":4, "history-seeds-v1":16, "definitions-v1":3, "tables-v1":2, "boundary-v1":6,
    "combined-v1":4, "input-v1":4, "return-v1":4, "interleaved-v1":4, "balance-v1":4, "abstain-v1":4, "split-control":1,"latency-v1":1,"role-fit-v1":4,"binding-v1":2,"joint-100":2,"gain-100":2,"state-100":2,"refit-36":2,"refit-100":2,"finish-v1":2,"refit-v1":2,"tables-36":2,"tables-v2":2
}
sizes = {"interleaved-v1":16,"split-control":16,"latency-v1":16,"role-fit-v1":16,"binding-v1":16,"joint-100":100,"gain-100":100,"state-100":100,"refit-36":36,"refit-100":100,"finish-v1":16,"refit-v1":16,"abstain-v1":16,"combined-v1":8,"boundary-v1":8,"tables-v1":8,"tables-36":36,"tables-v2":100}
parser = argparse.ArgumentParser()
parser.add_argument("families", nargs="+", choices=list(cohorts))
parser.add_argument("--check",action="store_true")
args = parser.parse_args()
verified = base/"cases/context/verification/confirmed.jsonl"
cases = {(r["visitor"],r["turn"]): r for r in lines(verified)}
assert len(cases)==540
sign = lambda value: None if value is None else int(value>3)-int(value<3)
percent = lambda n,d: f"{100*n/d:.1f}%" if d else "—"


def measure(rows):
    c = Counter()
    for r,s,status,w,called in rows:
        c["all"] += 1
        c["reference."+r["result"]] += 1
        if r["result"] not in ("confirmed","abstain"):
            c["excluded"] += 1
            continue
        valid = r["result"] == "confirmed"
        c["directional" if valid else "empty"] += 1
        c["status."+status] += 1
        c["noObservationCall"] += not called
        c["attemptOnEmpty"] += called and not valid
        c["wordCorrectAll"] += valid and w==r["author"]
        if s is None:
            c["missing"] += 1
            c["committedAbstention"] += status=="committed" and not called and not valid
        elif s==0:
            c["neutral"] += 1
            c["neutralOnEmpty"] += not valid
        elif valid:
            c["right" if s==r["author"] else "opposite"] += 1
            c["wordCorrectSame"] += w==r["author"]
        else:
            c["unsupported"] += 1
    signed = c["right"]+c["opposite"]+c["unsupported"]
    covered = c["right"]+c["opposite"]
    assert signed+c["neutral"]+c["missing"]+c["excluded"] == c["all"]
    assert c["directional"]+c["empty"]+c["excluded"] == c["all"]
    for key in ["all","directional","right","opposite","unsupported","missing","neutral","status.blocked","attemptOnEmpty",
                "empty","committedAbstention","neutralOnEmpty","excluded","wordCorrectSame","wordCorrectAll"]:
        c[key] += 0
    c.update(signed=signed, covered=covered)
    return dict(c,precision=c["right"]/signed if signed else None,
                perObservation=c["right"]/(signed+c["neutral"]) if signed+c["neutral"] else None,
                coverage=covered/c["directional"] if c["directional"] else None)


def scores(family,meta,words,view):
    info = read(meta)
    path = meta.with_name(meta.name.removesuffix(".summary.json")+".jsonl")
    assert digest(path) == info["results"] and info["split"] == "development"
    inputs = {x:[] for x in ["all","short","medium","long"]}
    seen = set()
    for visit in lines(path):
        for t in visit["turns"]:
            key = visit["id"],t["turn"]
            assert key not in seen
            seen.add(key)
            row = cases[key]
            assert row["input"] == t["input"] and row["axis"] == t["expected"]["axis"]
            assert row["author"] == t["expected"]["direction"]
            status = t["status"]
            prediction = t["score"] if view=="reply" else visit["turns"][-1]["axes"].get(row["axis"])
            if status!="committed":
                prediction=None
            called = any(c["type"] in ("tool.profile-observe","tool.profile-infer") and
                         c["args"]["axis"]=="axis."+row["axis"] for c in t["calls"])
            if status=="committed":
                assert called == (t["score"] is not None)
            word = words[visit["id"]+"/"+str(t["turn"])]
            assert word["input"]==row["input"] and word["expected"]==row["author"]
            item=(row,sign(prediction),status,word["prediction"],called)
            inputs["all"].append(item)
            inputs["short" if row["words"]<=12 else "medium" if row["words"]<=65 else "long"].append(item)
    assert seen == set(cases)
    return dict(model=info["mode"],raw=str(path.relative_to(root)),weights=info["weights"],sha=info["results"],
                counts={k:measure(v) for k,v in inputs.items()})


def panel(family):
    dest = root/"strict"/family
    src = root if family=="original" else root/family
    files = sorted(src.glob(("*/" if family=="history-seeds-v1" else "")+"visitors/*.summary.json"))
    assert len(files)==cohorts[family], (family,len(files))
    size = sizes.get(family,0)
    path = root/f"word-count/size-{size}/visible.jsonl"
    assert digest(path) == read(path.with_name("manifest.json"))["results"]["visible"]["predictions"]
    words = {x["key"]:x for x in lines(path) if x["panel"]=="scheduled"}
    assert len(words)==540
    report=dict(split="development",references=digest(verified),wordReader=digest(path))
    text=["# Verified directions · "+family,"",
          "[Additional panel](../../../../cases/context/verification). The original benchmark is unchanged. "
          "Only confirmed directions and joint abstentions enter the precision and coverage counts. "
          "Blocked and unreadable cases remain in the relevant denominators. "
          "A neutral estimate is an observation. A blocked answer is never a successful abstention.","",
          "Signed precision is right / (right + opposite + unsupported). Per observation also counts neutral estimates "
          "in the denominator. Coverage is (right + opposite) / confirmed directions. Unsupported counts signed scores "
          "on answers where both readers abstain. Missing includes blocked and rejected turns. "
          "Empty is the number of verified noncommittal answers. No call counts committed answers among those for which "
          "the policy did not call either observation operation for the requested dimension. "
          f"[Words](../../word-count/size-{size}/README.md) is the independent logistic reader on exactly the covered "
          "directional cases and then on all confirmed directional cases. It always gives a sign, including on every "
          "empty case. It is only a control. [Full counts, references and prediction hashes](report.json).",""]
    for view,title in [("reply","At the answer"),("final","Stored after five slots")]:
        report[view]={}
        text.extend(["## "+title,"","| Candidate | Length | Total | Excluded | Confirmed | Empty | Right | Opposite | Unsupported | Neutral | Missing | No call | Signed precision | Per observation | Coverage | Words same / all |",
                    "|---|---|"+"---:|"*14])
        for f in files:
            name = f.name.removesuffix(".summary.json")
            if family=="history-seeds-v1":name=f.parents[1].name+"/"+name
            row = report[view][name]=scores(family,f,words,view)
            for length,c in row["counts"].items():
                fields = [c[k] for k in ["all","excluded","directional","empty","right","opposite","unsupported","neutral","missing","committedAbstention"]]
                fields += [percent(c["right"],c["signed"]),percent(c["right"],c["signed"]+c["neutral"]),
                          percent(c["covered"],c["directional"]),f'{c["wordCorrectSame"]} / {c["wordCorrectAll"]}']
                text.append(f'| [{name}](../../{row["raw"]}) | {length} | '+" | ".join(map(str,fields))+" |")
        text.append("")
    text.extend(["The stored view uses the final recorded value on dimensions with a committed original turn. "
                 "It can include other observations on that dimension from separate answers. The no-call column always "
                 "refers to the original turn. An unsupported stored value may have come from another turn. "
                 "Use the first table to measure unsupported calls on the answer itself."])
    dest.mkdir(parents=True,exist_ok=True)
    for name,data in [("README.md","\n".join(text)),("report.json",json.dumps(report,indent=2))]:
        f=dest/name
        if args.check:assert f.read_text()==data+"\n"
        else:
            with f.open("x") as out:out.write(data+"\n")
    print(family,len(files))


for family in args.families:
    panel(family)
