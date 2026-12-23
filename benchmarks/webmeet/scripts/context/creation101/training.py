"""Audit the assigned blend86 labels, then join every empty-canvas node row to its raw input4 pack."""
from collections import Counter, defaultdict
import csv
import gzip
import json
import runpy
from statistics import median

from common import HERE, LINEAGE, RUNS, WIRE, ROOT, CORPUS, compact, project, register, sha, source


def groups(data):
    result = {}
    for name, tests in {
        'all': data,
        'one': [r for r in data if r['nodes'] == 1],
        'two': [r for r in data if r['nodes'] == 2],
        'twoArrow': [r for r in data if r['nodes'] == 2 and r['arrows']],
        'atLeastThree': [r for r in data if r['nodes'] >= 3],
        **{f'exactly{n}': [r for r in data if r['nodes'] == n] for n in [3, 4, 5]},
    }.items():
        valid = [r for r in tests if 'words' in r]
        result[name] = dict(
            rows=len(tests), weight=sum(t['weight'] for t in tests),
            parentKeys=len({t['parent'] for t in tests}), distinctText=len({t['message'] for t in tests}),
            distinctNameLists=len({tuple(t['names']) for t in tests}),
            distinctDirectedPlans=len({t['labelDigest'] for t in tests}),
            writers=Counter(t['writer'] for t in tests), sources=Counter(t['source'] for t in tests),
            programs=Counter(t['program'] for t in tests), history=Counter(t['turns'] for t in tests),
            currentReadable=len(valid), unverified=len(tests)-len(valid),
            selectedNames=sum(t['nodes'] for t in tests), masked=sum(t['maskCount'] for t in tests),
            withFind=sum(t['finds'] > 0 for t in tests), arrows=sum(t['arrows'] for t in tests),
            currentInputPointers=sum(t['anchored'] for t in tests),
            orderedArrayEqual=sum(t['sameOrder'] for t in valid),
            orderedSetEqual=sum(t['sameSet'] for t in valid),
            nominalSpanArrayEqual=sum(t['sameLinked'] for t in valid),
            priorArrayEqual=sum(t['samePrior'] for t in valid),
            pointersLost=sum(t['lost'] for t in valid), pointersAdded=sum(t['added'] for t in valid),
            selectedNamesAbsent=sum(t['nameLoss'] for t in valid),
            movedWithinCandidates=sum(t['nameMoved'] for t in valid),
            singleSourceNames=sum(t['atomic'] for t in valid),
            splitOpportunity=sum(t['units']>1 for t in valid),
            lostWhenFullySplit=sum(t['splitLoss'] for t in valid),
            words=distribution(valid, 'words'), clauses=distribution(valid, 'clauses'),
            units=distribution(valid, 'units'), packedValues=distribution(valid, 'packedCount'),
            currentValues=distribution(valid, 'currentCount'))
    return result


def distribution(rows, key):
    values = [row[key] for row in rows]
    if values:
        return dict(min=min(values), median=median(values), max=max(values))


def census(schedule):
    # This archived table was derived from every raw gold and mask tensor,
    # including the arms where not all decisions carry loss. Validate both pins.
    lock = source(LINEAGE / 'factors94/blend86/report.json')
    assert lock['schedule'] == '919eae928db8458a9fb69a3babed7e6396d143c3b5c7f9bc1136b65fa2b05a46'
    path = register(RUNS / 'factors94/blend86/rows.tsv.gz', lock['outputs']['rows.tsv.gz'])
    selected, counts, aggregate = defaultdict(dict), Counter(), Counter()
    with gzip.open(path, 'rt') as stream:
        for row in csv.DictReader(stream, delimiter='\t'):
            key = row['source']
            assert int(row['index']) == counts[key]
            counts[key] += 1
            ops = row['supervisedProgram'].split()
            n, e, a = ops.count('node'), ops.count('arrow'), ops.count('shape')
            aggregate[row['board'], n, e, a] += 1
            if row['board'] == 'empty' and n:
                selected[key][int(row['index'])] = row
    assert counts == {key: e['rows'] for key, e in schedule['sources'].items() if e['rows']}
    assert sum(counts.values()) == schedule['rows'] == lock['rows']
    assert not any(a for (b, n, e, a) in aggregate if b == 'empty')
    return selected, [dict(board=b, nodes=n, arrows=e, automatic=a, rows=v)
                      for (b, n, e, a), v in sorted(aggregate.items())]


def sourceTable(selected):
    wanted = {r['id'] for table in selected.values() for r in table.values()}
    out = {}
    # The row ordinal in relabel57 refers to a previous pack. The scene
    # archive is joined by stable ID, then verified against the packed labels.
    for name in ['stories35/scene.jsonl', 'order74-F-contrast/scene.jsonl']:
        with register(RUNS/name).open('rb') as f:
            for line in f:
                row = json.loads(line)
                if row['id'] in wanted:
                    assert row['split'] == 'train' and not row['scene']['objects']
                    assert row['id'] not in out
                    out[row['id']] = {k: row.get(k) for k in ['parent','writer','say','syntax','sourceOrder','calls']}
    for key in ('returns','flows'):
        pin = source(LINEAGE/f'conversationPlans38/{key}.json')
        path = register(CORPUS/f'conversationPlans38/{key}/records.jsonl.gz',pin['accepted'])
        with gzip.open(path,'rb') as f:
            for line in f:
                doc = json.loads(line)
                if not doc['accepted']:
                    continue
                for i, row in enumerate(doc['turns']):
                    identity = doc['id']+'#'+str(i)
                    if identity in wanted:
                        assert doc['split'] == 'train' and identity not in out
                        out[identity] = dict(parent=doc['parent'], writer=doc.get('writer'),
                            say=row['say'],syntax=row['syntax'],calls=row['calls'])
    assert set(out) == wanted, (len(out), len(wanted), sorted(wanted-set(out))[:5])
    return out


def readPack(codec, product, classes, key, expected, selection, table, registerFiles):
    folder = RUNS/key
    def path(ext):
        target = folder/('input4.'+ext)
        return register(target, registerFiles[target.relative_to(ROOT).as_posix()]['sha256'])
    metadata = source(path('json'))
    assert expected['trace']==metadata['trace'] and metadata['rows']==expected['rows']
    register(path('jsonl'),expected['trace'])
    menu = metadata['menu']
    assert [op or 'STOP' for op in menu['ops']]==[t['op'] for t in product['operations']]
    packed = codec['Graph'](codec['arrays'](path('npz')),classes,product['constants'])
    output = []
    with path('jsonl').open('rb') as f:
        for (i,calls),line in zip(codec['programs'](packed,menu),f,strict=True):
            if i not in selection:
                continue
            row,trace = selection[i],json.loads(line)
            identity = row['id']
            assert trace['id']==identity and trace['context']['condition']=='input4'
            assert packed.memory[i] == trace['context']['world']
            assert not any(packed.kind(pos) in ('draw.node','draw.edge','draw.group','draw.bar')
                           for pos in range(packed.base,packed.world))
            data = table[identity]
            supervised = [c for c in calls if c['keep']]
            sequence = [c['op'] for c in supervised]
            assert sequence==row['supervisedProgram'].split(),(key,i)
            callsByName = [c for c in supervised if c['op']=='node']
            names = [c['args']['name'] for c in data['calls'] if c['type']=='tool.draw-node']
            assert len(names)==len(callsByName)
            if 'plan' in trace:
                assert data['calls']==trace['plan']
            # Only the typed literal handles are decoded. Never infer a label from prose.
            from urllib.parse import unquote
            literals = [unquote(s.removeprefix('literal.').replace('_','%'),errors='strict') for s in names]
            assert all(s.startswith('literal.') for s in names)
            values = [p for p in range(packed.world,packed.limit) if packed.kind(p)=='vm.value']
            seeds = [packed.value(p,3) for p in values]
            pointers = [c['args']['name'] for c in callsByName]
            assert all(pos in values for pos in pointers)
            assert [packed.value(p,3) for p in pointers]==[codec['seed'](s) for s in literals],(key,identity)
            assert len(seeds)==len(set(seeds)), 'Duplicate value or value fingerprint collision'
            entry=dict(source=key,index=i,id=identity,writer=data['writer'] or row['writer'],parent=data['parent'],
                weight=float(row['weight']),turns=int(row['historyTurns']), program=row['supervisedProgram'],
                maskCount=len(calls)-len(supervised),nodes=len(names),arrows=sequence.count('arrow'),
                finds=sequence.count('find'),beforeWires=int(packed.memory[i]),names=literals,
                anchored=sum(packed.anchored(p) for p in pointers),absolutePointers=pointers,
                ordinals=[values.index(p) for p in pointers],packedCount=len(seeds),
                message=sha(data['say'].encode()),syntaxHash=sha(data['syntax'].encode()),
                labelDigest=sha(compact(data['calls']).encode()))
            target=dict(id=identity,train=True,labels=names,say=data['say'],syntax=data['syntax'],
                        ordered=data.get('sourceOrder'))
            output.append((entry,seeds,target))
    return output


def audit():
    register(HERE/'training.py')
    codec=runpy.run_path(str(register(WIRE/'tools/simulation/effects92/inspect.py')))
    schedule=source(LINEAGE/'blend86/schedule.json',codec['PIN'])
    product=source(LINEAGE/'product38/menu.json',schedule['menu'])
    classes=source(LINEAGE/'coverage/classes.json')['classes']
    files=source(LINEAGE/'factors94/blend86/sources.json')['files']
    selected, matrix=census(schedule)
    table=sourceTable(selected)
    result=[]
    for key,selection in selected.items():
        pack=readPack(codec,product,classes,key,schedule['sources'][key],selection,table,files)
        for (row,values,_),view in zip(pack, project([x[2] for x in pack]),strict=True):
            if 'error' in view:
                row.update(view)
            else:
                now=view['ordered']
                assert len(now)==len(set(now)), 'Duplicate current pointer fingerprint'
                row.update(words=view['words'],units=view['units'],clauses=view['clauses'],
                    currentCount=len(now),sameOrder=now==values,sameSet=set(now)==set(values),
                    sameLinked=values==view['legacy'],samePrior=values==view['prior'],
                    lost=len(set(values)-set(now)),added=len(set(now)-set(values)),
                    nameLoss=view['names'].count(-1),currentOrdinals=view['names'],
                    nameMoved=sum(i!=j and j>=0 for i,j in zip(row['ordinals'],view['names'],strict=True)),
                    splitLoss=sum(values[i] not in view['pieces'] for i in row['ordinals']),
                    atomic=sum(values[i] in view['atomSources'] for i in row['ordinals']))
            result.append(row)
    assert len(result)==sum(map(len,selected.values()))
    return dict(scheduleRows=schedule['rows'],packs=len(schedule['sources']),rawPacks=len(selected),
                distribution=matrix,groups=groups(result)),result
