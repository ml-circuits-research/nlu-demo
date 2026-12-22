"""Diagnostic on the fixed 50 rename commands and all 300 requests to edit existing nodes."""
from pathlib import Path
import sys,json
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'fit31'))
import report as common
study=sys.argv[1]
assert study in ('order32','order33','transfer33')
dest=common.web/'results/context'/study
audit=common.repo/'tests/lineage/simulation'/study
direct=common.read(dest/'direct.json')
lines=['# Renaming existing objects','',
       'The 50 renames are part of the original 300 visible edits. A wrong name or any other unintended effect fails the final state. The last column counts commands with at least one predicted node creation, even if the executor rejected it. No new node was requested in any of these 300 commands.','']
lines+=common.table(['Model','Rename only / 50','Right target / 50','Exact board / 50','Unwanted creation / 300'])
for name,groups in sorted(direct.items()):
    if '-'+study+'-' not in name:continue
    setup=common.read(audit/(name+'.json'))
    rows=common.records(dest/name,'diagram',300,setup['sha256'])
    keys={r['id'] for r in rows if r['group']=='rename'}
    rename=[r for r in groups['single'] if r['id'] in keys]
    assert len(rename)==len(keys)==50
    assert sum(r['exact'] for r in rename)==sum(r['pass'] for r in rows if r['id'] in keys)
    extra=sum(any(t['type']=='tool.draw-node' for t in r['calls']) for r in rows)
    lines.append(common.line([f'[{name}]({name}/diagram.jsonl)',*[sum(r[k] for r in rename) for k in ('tools','targets','exact')],extra]))
assert len(lines)==(12 if study=='transfer33' else 18)+6
common.output(dest/'rename.md','\n'.join(lines)+'\n')
