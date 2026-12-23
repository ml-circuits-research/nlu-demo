"""Copy finished measurements to results/context/starts162/NAME, one line per request.

    archive.py NAME --weights FILE.zip --settings "text" SET=file.json ...

SET is graph-requests, modifying, taught-phrasings, typed-arrows or references. The input is the
merged table written by wireVM-webmeet/tools/simulation/starts162/evaluate.sh.
"""
import argparse,hashlib,json
from pathlib import Path

root=Path(__file__).resolve().parents[3]
cases={'graph-requests':200,'modifying':300,'taught-phrasings':268,'typed-arrows':60,'references':160}
p=argparse.ArgumentParser()
p.add_argument('name');p.add_argument('--weights',required=True);p.add_argument('--settings',required=True)
p.add_argument('--add',action='store_true',help='add sets to a folder that exists; weights and settings must be the same')
p.add_argument('sets',nargs='+')
a=p.parse_args()
sha=lambda b:hashlib.sha256(b).hexdigest()
out=root/'results/context/starts162'/a.name
summary={'weights':Path(a.weights).name,'weightsSha256':sha(Path(a.weights).read_bytes()),'settings':a.settings,'sets':{}}
if a.add:
    old=json.loads((out/'summary.json').read_text())
    assert (old['weightsSha256'],old['settings'])==(summary['weightsSha256'],summary['settings']),'other weights or settings'
    summary=old
else:out.mkdir(parents=True)
for item in a.sets:
    name,path=item.split('=',1)
    d=json.loads(Path(path).read_text())
    assert d['stem'].split('/')[-1]==summary['weights'],path
    assert len(d['rows'])==len({r['id'] for r in d['rows']})==cases[name],path
    assert sum(r['exact'] for r in d['rows'])==d['totals']['ALL']['exact'],path
    text=''.join(json.dumps(r,ensure_ascii=False)+'\n' for r in sorted(d['rows'],key=lambda r:r['id']))
    (out/(name+'.jsonl')).write_text(text)
    summary['sets'][name]={'rows':sha(text.encode()),'split':d['mode'],'totals':d['totals']}
(out/'summary.json').write_text(json.dumps(summary,indent=1)+'\n')
print(a.name,{k:v['totals']['ALL']['exact'] for k,v in summary['sets'].items()})
