import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys

baseline, oracle_path, oracle_digest = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3]
work = Path(__file__).parent
digest = lambda path: hashlib.sha256(path.read_bytes()).hexdigest()
read = lambda path: json.loads(path.read_bytes())
assert digest(oracle_path) == oracle_digest
oracle=read(oracle_path)
sample_path=work / "oracle-sample.json"
assert oracle["sampleSha256"] == digest(sample_path)
sample=read(sample_path)["sample"]
panel=sample+[{"id":"user-repeated-multiplication","domain":"authored-arithmetic-regression",
               "turns":[{"question":"How much is 10 multipled 10 times?","role":"public"}]}]
for left,right in zip(panel,oracle["entries"],strict=True):
    assert left["id"]==right["id"] and left["turns"][0]["question"]==right["original"]
panel_path=work/"oracle-panel.json"
if not panel_path.exists():
    with panel_path.open("x") as file:
        json.dump({"partition":"released-p12-frozen-30-oracle-plus-authored","cases":panel},file)
else:
    assert read(panel_path)["cases"]==panel
freeze=read(baseline/"freeze.json")
for name, fingerprint in freeze["sealedSmallFiles"].items():
    assert digest(Path(name))==fingerprint, name
for folder, fingerprint in freeze["sourcePins"].items():
    argv=["git","-C",str(baseline/folder)]
    assert subprocess.check_output(argv+["rev-parse","HEAD"],text=True).strip()==fingerprint
    subprocess.run(argv+["diff","--quiet"],check=True)
arm=sys.argv[4]
assert arm in ("default","configured")
env={key:value for key,value in os.environ.items() if not key.startswith("SOP_")}
env.update(freeze["arms"][arm]["environment"])
env["RECOVERY_ORACLE_GOALS"]=str(oracle_path)
output=work/(arm+"-oracle.json")
command=["node",str(work/"run-oracle.mjs"),str(panel_path),str(baseline/"nlu-demo"),
         str(baseline/"goal-to-tool"),str(output),"3","tolerant",freeze["arms"][arm]["variant"]]
with (work/(arm+"-oracle.log")).open("x") as log:
    subprocess.run(command,env=env,stdout=log,stderr=subprocess.STDOUT,check=True)
data=read(output)
assert len(data["outcomes"])==31 and data["oracleSha256"]==oracle_digest
assert data["panelSha256"]==digest(panel_path)
assert all(row["executionEnvelope"]["oracleAttempts"] for row in data["outcomes"])
