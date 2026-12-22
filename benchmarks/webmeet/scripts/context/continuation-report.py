"""Matched rehearsal and abstention continuations. No decisions are made in this report."""
import json
from pathlib import Path
import runpy
import sys
from hashlib import sha256

check = "--check" in sys.argv
if not check:
    sys.argv.append("--check")
audit = runpy.run_path(str(Path(__file__).with_name("interruptions.py")))
root = audit["out"].parent
family = sys.argv[1]
members = {"interleaved-v1":["separate","interleaved"], "abstain-v1":["control16","abstain16"]}
if family == "finish-v1":
    members = {"abstain-v1":["control16"],"finish-v1":["finish16"]}
if family == "refit-v1":
    members = {"interleaved-v1": ["interleaved"], "refit-v1": ["refit16"]}
visitors = {"refit-36":36, "refit-100":100}.get(family,16)
if visitors != 16:
    members = {family: ["refit"+str(visitors)]}
if family=="role-fit-v1":
    members={"interleaved-v1":["interleaved"],family:["solo16","wide16"]}
if family=="binding-v1":
    members={"interleaved-v1":["interleaved"],family:["binding16"]}
if family=="joint-100":
    visitors = 100
    members={"gain-100":["gain100"],family:["joint100"]}
if family=="gain-100":
    visitors = 100
    members={"refit-100":["refit100"],family:["gain100"]}
if family=="state-100":
    visitors = 100
    members = {"refit-100":["refit100"],family:["state100"]}
out = root/family/"interruptions"
table = ["# Returning to a question with the matched reader", "",
         "Visible development on 108 trials with 32 distinct board requests. The drawing, "
         "a new question after the reply and the reply direction are separate counts. "
         f"One unreadable reply is kept. The [independent reader](../../word-count/size-{visitors}) "
         f"uses only the reply and trains on the approved primary directions from the same {visitors} additional "
         "visitors and the original interviews. Both readers always choose a sign. "
         "The original interruption summaries use the earlier 402-label reader for continuity.",
         "", "| Policy | Board | Follow-up | Right | Opposite | Reply changed board | Words same | Words all |",
         "|---|---:|---:|---:|---:|---:|---:|---:|"]
path = root/f"word-count/size-{visitors}/visible.jsonl"
assert sha256(path.read_bytes()).hexdigest() == json.loads(path.with_name("manifest.json").read_bytes())["results"]["visible"]["predictions"]
words = {r["input"]:r for r in map(json.loads,path.read_bytes().splitlines())
         if r["panel"] == "scheduled" and r["key"].endswith("/1")}
assert len(words)==108
for group, arms in members.items():
    for mode,suffix in (("wireVSS","copied"),("toolVSS","sum")):
        for arm in arms:
            name = mode+"-"+arm+"-"+suffix
            f = root/group/"interruptions"/(name+".jsonl")
            record = audit["recount"](f,group,mode)
            rows = list(map(json.loads,f.read_bytes().splitlines()))
            assert {r["answer"] for r in rows} == set(words)
            assert all(words[r["answer"]]["expected"]==r["expected"] for r in rows)
            right = lambda r: words[r["answer"]]["prediction"]==r["expected"]
            all_words = sum(map(right,rows))
            scored = [r for r in rows if r["reply"] and r["reply"]["invoked"] and not r["reply"]["error"]
                      and r["reply"]["score"] not in (None,3)]
            c = record["counts"]
            assert len(scored)==c["replyRight"]+c["replyOpposite"]
            fields = [c[k] for k in ["openRight","followUps","replyRight","replyOpposite","changedBoardOnReply"]]
            fields += [sum(map(right,scored)),all_words]
            table.append(f"| [{name}](../../{group}/interruptions/{f.name}) | "+" | ".join(map(str,fields))+" |")
    if group==family:
        break
file=out/"matched.md"
if check:
    assert file.read_text()=="\n".join(table)+"\n"
else:
    with file.open("x") as dest:
        dest.write("\n".join(table)+"\n")
