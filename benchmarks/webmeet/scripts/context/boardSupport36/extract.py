"""Recover typed program frequencies from recorded input4 training, without inference."""
from collections import Counter
import json
from pathlib import Path
import sys

import numpy as np

HERE = Path(__file__).resolve().parent
WORK = HERE.parents[5]
sys.path.insert(0, str(WORK / 'wireVM-webmeet/tools/simulation/shape35'))
from audit import Audit, ROOT, RUN, LEDGER, sha, read, typed, literal, js
from tranches import exchange, verify
from analyze import OUT, candidates, write

CLASSES = LEDGER / 'coverage/classes.json'
STORY = RUN / 'stories35'
LEDGERS = LEDGER / 'coverage'
FIELDS = {
    'set': ('target',), 'arrow': ('from', 'to'),
    'rename': ('target',), 'scale': ('target',)
}


def project(audit, source, folder):
    base = folder / 'input4'
    classes = read(CLASSES)
    menu = read(base.with_suffix('.json'))['menu']
    assert classes['dataset'] == menu['dataset']
    audit.pin(CLASSES)
    path = base.with_suffix('.npz')
    audit.pin(path)
    with np.load(path, allow_pickle=False) as z:
        gold, wire, kinds, lens, memory = (z[k] for k in ('gold','wire','types','lens','memory'))
    starts = np.cumsum(lens) - lens
    action_counts = np.bincount(gold[:, 0])
    action_starts = np.cumsum(action_counts) - action_counts
    assert len(source) == len(starts) == len(memory)
    constants = menu['constants']
    cls = [classes['classes'][k] for k in kinds]
    programs = []
    for i, row in enumerate(source):
        calls = typed(row)
        if not any(c['type'].startswith('tool.draw-') for c in calls):
            programs.append(None)
            continue
        assert all(c['type'].startswith('tool.draw-') for c in calls)
        assert len(calls) + 1 == action_counts[i]
        live = Counter(cls[k] for k in wire[starts[i]:starts[i]+memory[i]])
        counts = tuple(live['draw.' + t] for t in ('node', 'edge', 'group'))
        if 'scene' in row:
            existing = Counter(o['kind'] for o in row['scene']['objects'])
            assert counts == tuple(existing[t] for t in ('node','edge','group'))
        result, identities = [], {}
        for j, c in enumerate(calls):
            turn, step, action, *pointers = gold[action_starts[i]+j]
            assert turn == i and menu['ops'][action] == c['type']
            name = c['type'].removeprefix('tool.draw-')
            args = c['args']
            refs = []
            for field in FIELDS.get(name, ()):
                ptr = pointers[menu['slots'][action].index(field)] - constants
                assert 0 <= ptr < step
                kind = cls[wire[starts[i]+ptr]]
                assert kind in ('draw.node','draw.edge','draw.group')
                status = 'existing' if ptr < memory[i] else 'later'
                ref = identities.setdefault(args[field], len(identities))
                refs.append((status, kind, ref))
            prop = value = None
            if name == 'set':
                prop = args['property']
                if prop in ('p.colour','p.shape'):
                    value = literal(args['value'])
                    assert value is not None
            if name == 'scale':
                prop = args['direction']
            if name == 'rename':
                value = literal(args['name'])
                assert value is not None
            result.append((name, prop, tuple(refs), value))
        programs.append((counts, tuple(result)))
    return programs


def provenance(audit, meta, old, lengths):
    assert read(LEDGERS/'rehearsal.json')['allocation'] == audit.pin(STORY/'rehearsal.json')
    assert len(old) == len(lengths) == 2488
    assert np.array_equal(old[old],old)
    weights = {}
    for mode, keys in candidates().items():
        base = keys['exchange'][0]
        initial = ROOT/f'models/{mode}/weights/candidates/exchanges-v1/{base}.json'
        archive = read(initial)
        audit.pin(initial)
        weights[base] = archive['sha256']
        assert archive['params']['passes'] == 5
        assert archive['params']['inputCondition'] == 'input4'
        for cohort in ('backward','replay'):
            for seed, name in zip((731,732,733), keys[cohort]):
                path = STORY/f'{name}.json'
                audit.pin(path)
                trial = read(path)
                weights[name] = trial['sha256']
                p = trial['params']
                assert p['source'] == weights[base] and p['seed'] == seed
                assert p['inputCondition'] == 'input4' and p['corpus'] == cohort
                assert p['passes'] == 3 and p['accepted'] == meta['accepted']
                assert p['trace'] == meta['trace'] and p['menu'] == meta['menu']['dataset']
                assert p['gate'] == audit.pin(LEDGERS/'scene.json')
                assert p['control'] == audit.pin(LEDGERS/'rehearsal.json')
                rng = np.random.default_rng(seed)
                order = [rng.permutation(len(old)) for _ in range(3)]
                batches = [[ids[i:i+12].tolist() for i in range(0,len(old),12)] for ids in order]
                assert sha(json.dumps(batches,sort_keys=True).encode()) == p['schedule']
                budget = read(LEDGERS/('scene.json' if cohort == 'backward' else 'rehearsal.json'))
                assert sum(lengths if cohort == 'backward' else lengths[old]) == budget['decisions']
    return weights


def main():
    a = Audit()
    parent, _ = exchange(a)
    scene, lengths, meta = verify(a,'stories35.scene','stories35/scene', STORY/'scene.jsonl','input4')
    repeats = np.array(read(STORY/'rehearsal.json'))
    weights = provenance(a, meta, repeats, lengths)
    base = project(a, parent, RUN/'exchanges-v1')
    story = project(a, scene, STORY/'scene')
    stock = {'exchange': base, 'backward': story, 'replay': [story[i] for i in repeats]}
    assert sum(x is not None for x in base) == 4655
    # Retain projected frequencies only. No request text, syntax or model inputs leave the audit.
    records, totals = [], {}
    for name, programs in stock.items():
        drawing = [t for t in programs if t is not None]
        totals[name] = dict(turns=len(programs), drawing=len(drawing),
                            sixNodesAlone=sum(c == (6,0,0) for c,_ in drawing))
        for (board, calls), n in Counter(drawing).items():
            records.append(dict(source=name, n=n, board=board, calls=calls))
    for p in ('audit.py','tranches.py'):
        a.pin(ROOT/'tools/simulation/shape35'/p)
    write('programs.jsonl', b''.join(js(x)+b'\n' for x in records))
    write('training.json', dict(totals=totals, rows=sha((OUT/'programs.jsonl').read_bytes()),
                                weights=weights, sourceSHA256=a.sources))


if __name__ == '__main__':
    main()
