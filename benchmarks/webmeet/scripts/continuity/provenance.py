"""Bind the existing recount to runtime revisions and confirm the eight replay digests."""
import json,sys,subprocess
from pathlib import Path
from hashlib import sha256
here=Path(__file__).resolve().parent
root=here.parents[1]/'results/continuity'
report=json.loads(subprocess.check_output([sys.executable,'-B',here/'check.py']))
log=root/'logs/gpu-77615f161525.log'
matched={line.split()[1].split('/')[-1]:line.split()[0] for line in log.read_text().splitlines() if '<replay>/' in line}
assert len(matched)==8
for mode in ('toolVSS','wireVSS'):
    for item in report[mode]['restored'].values():
        trace=root/item['file']
        assert matched.pop(trace.name)==item['sha256']==sha256(trace.read_bytes()).hexdigest()
assert not matched
print(json.dumps(dict(wireVMWebmeetCommit='0dcacfa038641d6f820ffdaa967ee043d0e66a7d',
    originalFullStateCommit='59bf46d327e956e5be375e38aa1db6a0c5dd2b10',
    beforeFixCommit='06b29eb2559f1ec53e71f6a90630b1c3a672c4d9',
    confirmation=dict(log=str(log.relative_to(root)),logSha256=sha256(log.read_bytes()).hexdigest(),
                      rawFiles='All eight restored traces are byte-identical to the rerun.'),
    **report),indent=2))
