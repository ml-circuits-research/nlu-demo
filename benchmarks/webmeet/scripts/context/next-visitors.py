"""Internal training check. Keep references separate from inference."""
import json
import runpy
import sys
from collections import Counter
from hashlib import sha256
from pathlib import Path

base = Path(__file__).resolve().parents[2]
root = base.parents[2]
out = base/"results/context/next-visitors"
folder = root/"sop-llm-dataset/datasets/common/simulation/tables/tables-v1/group-036"
sha = lambda p: sha256(p.read_bytes()).hexdigest()
lines = lambda p: [json.loads(l) for l in p.read_bytes().splitlines()]
source = folder/"verified.jsonl"
ledger = folder/"evidence.jsonl"
assert sha(source) == "1353c098f5cc05b59cc7b20a26f40410f7d8fbe63b43caee8f635c358f394295"
assert sha(ledger) == "19cd346f0a4c68be00098fd7da24ed58f847623a47758fb15fd77091a4fa50cc"
evidence = {(r["visitor"],r["id"]):r for r in lines(ledger)}
replies = {(r["visitor"],a["id"]):a for r in lines(source) for a in r["answers"]}
assert len(replies) == len(evidence) == 1080 and set(replies)==set(evidence)
directions = {}
for key,r in evidence.items():
    reply = replies[key]["reply"]
    assert r["replyHash"] == sha256(reply.encode()).hexdigest()
    n = len(reply.split())
    assert r["length"] == ("short" if n<=12 else "medium" if n<=65 else "long")
    c = r["claims"][0]
    assert c["primary"] and c["axis"]==key[1]
    sign = None
    if c["sheet"] is not None and c["pair"]=="agree" and c["solVsSheet"]==c["opusVsSheet"]=="agree":
        sign = 1 if c["sheet"]>3 else -1
    if c["sheet"] is None and c["pair"]=="bothAbstain":
        sign = 0
    directions[key] = sign

command = sys.argv[1]
assert command in ("words","report","check","audit")
if command == "audit":
    print(Counter(directions.values()))
    sys.exit(0)
out.mkdir(parents=True,exist_ok=True)
if command == "words":
    wc = runpy.run_path(str(Path(__file__).with_name("word-count.py")))
    train,_ = wc["approved"](16)
    assert len(train)==892
    samples = [dict(visitor=v,axis=a,input=evidence[v,a]["replyHash"],text=r["reply"]) for (v,a),r in replies.items()]
    info,predictions = wc["fit"](train,samples)
    manifest = json.loads((out.parent/"word-count/size-16/manifest.json").read_bytes())
    assert info["trainDigest"] == manifest["results"]["visible"]["trainDigest"]
    with (out/"words.jsonl").open("x") as f:
        for r in predictions:
            f.write(json.dumps(r)+"\n")
    with (out/"words.json").open("x") as f:
        json.dump(info,f,indent=2)
        f.write("\n")
    sys.exit(0)

models = {"interleaved":"interleaved-v1","control16":"abstain-v1","abstain16":"abstain-v1","refit16":"refit-v1"}
report = dict(split="train",source=sha(source),evidence=sha(ledger),results={})
sha_source = report["source"]
header = ["# Next 20 training visitors", "", "Internal check on training data. [Protocol](../../../scripts/context/next-visitors.md). "
          "Each policy sees one real question, a clean world and one reading. The binary word control always gives a direction. "
          "Excluded references stay in the raw data. Errors, follow-ups and extra observations count all scheduled replies. "
          "No call is limited to committed abstentions on a verified empty requested dimension. "
          "Words same counts the word reader on the directional replies that received a sign.", "",
          "| Policy | Length | Total | Excluded | Directional | Empty | Right | Opposite | Unsupported | Neutral | Missing | No call | Precision | Coverage | Words same | Errors | Follow-ups | Extra |",
          "|---|---|"+"---:|"*16]
fmt = lambda n,d:f"{100*n/d:.1f}%" if d else "—"
word = {(r["visitor"],r["axis"]):r["prediction"] for r in lines(out/"words.jsonl")}
for mode in ["words","toolVSS","wireVSS"]:
    for arm in (models if mode!="words" else ["words"]):
        name = mode if mode=="words" else mode+"-"+arm+("-sum" if mode=="toolVSS" else "-copied")
        path = out/(name+".jsonl")
        weights = None if mode=="words" else sha(root/"wireVM-webmeet/models"/mode/"weights/candidates"/models[arm]/(name+".zip"))
        rows = lines(path)
        assert len(rows)==len(replies)
        record = report["results"][name] = dict(weights=weights,raw=sha(path),counts={})
        for length in ["all","short","medium","long"]:
            c = Counter()
            for key,r in zip(replies,rows,strict=True):
                assert key==(r["visitor"],r["axis"]) and r["input"]==evidence[key]["replyHash"]
                if length not in ["all",evidence[key]["length"]]:
                    continue
                c["total"]+=1
                if mode=="words":
                    pred = r["prediction"]
                    assert pred in (-1,1)
                else:
                    assert r["weights"]==weights and r["mode"]==mode and r["source"]==sha_source
                    assert r["split"]=="train" and r["syntax"]==evidence[key]["syntaxHash"]
                    assert r["called"]==bool(r["syntax"])
                    assert r["error"] or r["decisions"]>0
                    c["errors"]+=bool(r["error"])
                    c["follow"]+=bool(r["followUp"])
                    requested = [o["score"] for o in r["observations"] if o["axis"]==key[1]]
                    assert len(requested)<=1 and not (r["error"] and r["observations"])
                    c["extra"]+=len(r["observations"])-len(requested)
                    pred = None if not requested else int(requested[0]>3)-int(requested[0]<3)
                target = directions[key]
                if target is None:
                    c["excluded"]+=1
                    continue
                c["empty" if target==0 else "directional"]+=1
                if pred is None:
                    c["missing"]+=1
                    called = any(op["type"] in ("tool.profile-observe","tool.profile-infer") and
                                 op["args"]["axis"]=="axis."+key[1] for op in r["calls"])
                    c["noCall"]+=int(not target and not r["error"] and not called)
                elif not pred:
                    c["neutral"]+=1
                elif not target:
                    c["unsupported"]+=1
                else:
                    c["right" if target==pred else "opposite"]+=1
                    c["same"]+=int(word[key]==target)
            keys = "total excluded directional empty right opposite unsupported neutral missing noCall".split()
            end = ["errors","follow","extra"]
            c.update({k:0 for k in keys+["same"]+end})
            assert c["total"]==c["excluded"]+c["directional"]+c["empty"]
            covered = c["right"]+c["opposite"]
            signed = covered+c["unsupported"]
            assert c["total"]==signed+c["excluded"]+c["neutral"]+c["missing"]
            record["counts"][length] = dict(c,covered=covered,signed=signed)
            cells = [str(c[k]) for k in keys]+[fmt(c["right"],signed),fmt(covered,c["directional"]),str(c["same"])]
            cells += ["—" if mode=="words" else str(c[k]) for k in end]
            header.append(f"| [{name}]({name}.jsonl) | {length} | "+" | ".join(cells)+" |")
for name,raw in [("README.md","\n".join(header)),("report.json",json.dumps(report,indent=2))]:
    if command=="check":
        assert (out/name).read_text()==raw+"\n"
    else:
        with (out/name).open("x") as f:
            f.write(raw+"\n")
