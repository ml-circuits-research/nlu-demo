"""Export final answers and emitted first blockers. Grade from the reviewed paired sample."""
import collections
import hashlib
import json
import sys
from pathlib import Path

directory, output = map(Path, sys.argv[1:])
source = directory / "oracle-comparison.json"
arms = json.loads(source.read_text())
read = lambda path: json.loads(path.read_text())
sha = lambda path: hashlib.file_digest(path.open("rb"), "sha256").hexdigest()
known_wrong_a = {"3aa7cadd", "8f0200f5", "46f41ba9"}
known_wrong_b = {"8f0200f5"}

def compact(row, grade):
    if row is None:
        return None
    search = row["search"]
    issues=[]
    for r in row["nativeResults"]:
        detail=r["detail"]
        statuses=[{k:i[k] for k in ("category","kind","message") if k in i} for i in detail.get("issues",[])]
        if statuses:
            issues.extend(statuses)
    wanted=row["wanted"][0] if row["wanted"] else None
    return {"reply":row["reply"],"grade":grade,"elapsedUs":round(row["elapsedMs"]*1000),
            "status":row["status"],"sources":row["citationTitles"],"selectedSg":row["goals"],
            "projectionRejections":list(dict.fromkeys(p["detail"] for p in row["projectionStatus"] if p["status"]!="grounded")),
            "firstWanted":wanted,"scopeIssues":issues,
            "projection":row["projection"],"calls":row["calls"],
            "search":{"invocations":len(search),"expansions":sum(s.get("expansions",0) or 0 for s in search),
                      "maxInvocationExpansions":max([s.get("expansions",0) or 0 for s in search],default=0),
                      "complete":all(s.get("complete") is True for s in search) if search else None,
                      "states":dict(collections.Counter(s.get("status","unknown") for s in search))},
            "oracleSubstitutions":row["injectionAttempts"]}

out={"scope":"Reviewed 30-case failure sample plus separate typo probe; no full-panel oracle ceiling.",
     "oracleSha256":sha(directory/"oracle-reviewed.json"),
     "partialTraceAuditSha256":sha(directory/"activity-coverage.json"),
     "localPairDetailSha256":sha(source),
     "arms":{}}
for arm,rows in arms.items():
    out["arms"][arm]=[
        {"id":r["id"], "A":compact(r["A"],"incorrect" if r["id"] in known_wrong_a else "nonanswer"),
         "B":compact(r["B"],"incorrect" if r["id"] in known_wrong_b else "nonanswer")} for r in rows]
with output.open("x") as file:
    json.dump(out,file,ensure_ascii=False,indent=2)
    file.write("\n")
