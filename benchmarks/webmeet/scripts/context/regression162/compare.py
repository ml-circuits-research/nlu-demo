"""Compare one run of run.sh with the recorded results of a reference stage.

    compare.py FOLDER REFERENCE [--same]     --same: exit 1 unless every number agrees

Counts come from the suites' own graders. Nothing is graded again here.
"""
import gzip,json,sys
from pathlib import Path

web=Path(__file__).resolve().parents[3]
context=web/'results/context'
lineage=web.parents[2]/'wireVM-webmeet/tests/lineage/simulation/lookup41'
folder,reference=Path(sys.argv[1]),sys.argv[2]
def load(path):
    if path.is_dir() or not path.exists():return None
    raw=gzip.open(path).read() if path.suffix=='.gz' else path.read_bytes()
    return [json.loads(l) for l in raw.decode().splitlines()] if '.jsonl' in path.name else json.loads(raw)
def cells():
    for variant in ('intact','joint93'):
        for suite in ('controls','independent','dependent'):
            yield f'decomposition90 {suite}, {variant}',f'decomposition90/{variant}/{suite}.json',context/'decomposition90'/reference/variant/(suite+'.json'),lambda d:(d['success'],d['n'])
            yield f'  requested effects reached',f'decomposition90/{variant}/{suite}.json',context/'decomposition90'/reference/variant/(suite+'.json'),lambda d:(d['achieved'],d['requested'])
            yield f'  messages with unasked changes',f'decomposition90/{variant}/{suite}.json',context/'decomposition90'/reference/variant/(suite+'.json'),lambda d:(d['unexpected'],d['n'])
    for rules in ('off','name-arrow-property-size'):
        for suite in ('size','arrow','properties'):
            yield f'parameters79 {suite}, tool rules {"off" if rules=="off" else "on"}',f'parameters79/{rules}/{suite}.json',context/'parameters79'/reference/rules/(suite+'.json'),lambda d:(d['exact'],100)
    panel=context/'stories35/controls'/f'wireVSS-mass38-{reference}-731'
    yield 'clutter, 300 edits, no rules or splitter','panels/diagram.jsonl',panel/'diagram.jsonl',lambda d:(sum(r['pass'] for r in d),len(d))
    def known(d,k):
        g=next(iter(d.values()))['groups'][k];return g['rawExact'],g['sourceChecked']
    yield 'Knowledge, single questions','panels/knowledge.json',panel/'knowledge.json',lambda d:known(d,'single')
    yield 'Knowledge, turns of mixed conversations','panels/knowledge.json',panel/'knowledge.json',lambda d:(next(iter(d.values()))['groups']['mixed']['rawExact'],124)
    for suite in ('cases','transfer'):
        new=next(iter(folder.glob(f'lookup41/wireVSS-*-{suite}.json')),Path('/none'))
        yield f'lookup41 {suite}',new,lineage/f'wireVSS-{reference}-{suite}.json',lambda d:(d['totals']['base']['pass'],d['totals']['base'].get('n') or d['totals']['base'].get('all') or len(d))
different=0
print(f'| Suite | {reference}, recorded | {folder.name} |\n| --- | ---: | ---: |')
for label,new,old,count in cells():
    new=load(new if isinstance(new,Path) else folder/new);old=load(old)
    a=count(old) if old else None;b=count(new) if new else None
    show=lambda x:'not run' if x is None else f'{x[0]} of {x[1]}'
    if a and b!=a:different+=1
    if b is None:different+=1
    print(f'| {label} | {show(a)} | {show(b)}{"" if a==b or not a else " *"} |')
print(f'\nRows that differ or are missing: {different}')
if '--same' in sys.argv and different:sys.exit(1)
