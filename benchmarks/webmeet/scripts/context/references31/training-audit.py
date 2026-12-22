"""Verify every paired prefix against its packed fit31 training row, then count differences."""
from collections import Counter, defaultdict
from hashlib import sha256
import json
from pathlib import Path

import numpy as np
from report import folder, modes, conditions, read, save, scripts, sha

out = folder / 'training-audit'
fit = scripts.parents[5] / 'wireVM-webmeet/runs/fit31'


def digest(x):
    return sha256(json.dumps(x, separators=(',', ':')).encode()).hexdigest()


def lines(path):
    return list(map(json.loads, path.read_bytes().splitlines()))


def pairs(xs):
    groups = defaultdict(list)
    for x in xs:
        groups[x['parent']].append(x)
    assert len(groups) == 23 and all(len(v) == 2 for v in groups.values())
    return list(groups.values())


def verify_packed(condition, records):
    filename = fit / condition
    npz = filename.with_suffix('.npz')
    trace = filename.with_suffix('.jsonl')
    meta = read(filename.with_suffix('.json'))
    targets = lines(trace)
    assert meta['trace'] == sha(trace)
    with np.load(npz, allow_pickle=False) as z:
        a = {k: z[k] for k in z}
    assert not a['dev'].any() and len(targets) == len(a['lens'])
    start = np.cumsum(a['lens']) - a['lens']
    off = np.cumsum(a['sizes']) - a['sizes']
    triples = np.column_stack((a['atoms'], a['terms']))
    indexes = {t['id']: i for i, t in enumerate(targets) if t['turns']}
    assert meta['withHistory'] == len(indexes) == len(records)
    meta_ops = [meta['menu']['ops'][int(k)] for k in a['gold'][:, 2]]
    for r in records:
        i = indexes[r['id']]
        target = targets[i]
        assert target['turns'] == 1 and r['trace'] == meta['trace']
        assert r['menu'] == meta['menu']['dataset'] and r['training'] == meta['accepted']
        assert r['code'] == sha(scripts / 'training-audit.mjs')
        assert r['expected']['query'] == target['query']
        assert r['expected']['position'] == target['step']
        # The first choice marker is present. All selected and executed calls follow it.
        ids = a['wire'][start[i]:start[i] + target['step'] + 1]
        linked = [triples[off[j]:off[j] + a['sizes'][j]].tolist() for j in ids]
        edges = [a['edges'][a['offset'][j]:a['offset'][j + 1]].tolist() for j in ids]
        types = a['types'][ids].tolist()
        assert r['expected']['codes'] == digest(list(zip(types, linked, edges)))
        assert r['expected']['vectors'] == digest(a['vectors'][ids].tolist())
        assert r['expected']['termIDs'] == digest([[v[2] for v in w] for w in linked])
        assert r['expected']['worldCount'] == target['context']['world']
        labels = a['gold'][a['gold'][:, 0] == i][:, 1:].tolist()
        assert len(labels) == 2 and labels[0] == r['goal'] and labels[1][1] == 0
        assert r['operation'] == meta['menu']['ops'][labels[0][1]]
        assert r['address'] == labels[0][2 + r['slot']]
        assert r['address'] in [p[1] for p in r['legal']]
    return dict(trace=sha(trace), packed=sha(npz), paired=len(records), rows=len(targets),
                inspectionsSupervised=meta_ops.count('tool.draw-inspect'))


def compare(mode, condition, rows):
    matched = pairs(rows)
    assert all(x['earlier']['syntaxEqual'] and x['terminal']['syntaxEqual'] for x in rows)
    assert all(x['replyRead'] == x['rereadReply'] and x['replayedReply'] == x['recordedReply'] for x in rows)
    assert all(bool(x['replyRead']) == (condition == 'input4') for x in rows)
    assert all(x['earlier']['original'] != y['earlier']['original']
               and x['recordedReply'] != y['recordedReply'] for x, y in matched)
    assert all(x['terminal']['original'] == y['terminal']['original'] for x, y in matched)
    diffs = {k: sum(a['expected'][k] != b['expected'][k] for a, b in matched)
             for k in rows[0]['expected']}
    target = {k: sum(a[k] != b[k] for a, b in matched)
              for k in ('address', 'operation', 'kind', 'legal')}
    decisions = {k: sum(a['teacherDecision'][k] != b['teacherDecision'][k] for a, b in matched)
                 for k in ('firstVector', 'firstLogits', 'firstArguments')}
    counts = {k: sum(row[k] for row in rows)
              for k in ('nameInQuery', 'sameCalls', 'sameReply', 'sameWorld', 'sameCodes',
                        'teacherEffect', 'actualEffect')}
    counts['directLinks'] = sum(x['expected']['directObjectLinks'] for x in rows)
    counts['priorErrors'] = sum(bool(x['prefix']['error']) for x in rows)
    counts['priorInspection'] = sum(any(c['type'] == 'tool.draw-inspect' for c in x['prefix']['calls']) for x in rows)
    counts['ownAfterExactSetup'] = sum(x['sameCodes'] and x['actualEffect'] for x in rows)
    return dict(weights=rows[0]['weights'], pairCount=len(matched), inputDifferences=diffs,
                targetDifferences=target, teacherDifferences=decisions, branchCount=len(rows), counts=counts,
                operations=Counter(x['operation'] for x, _ in matched),
                fit=verify_packed(condition, rows))


def main():
    data = {}
    for mode in modes:
        archive = out / (mode + '.jsonl')
        rows = lines(archive)
        data[mode] = {'raw': sha(archive)}
        for n in conditions:
            k = 'input' + str(n)
            subset = [r for r in rows if r['condition'] == k and r['mode'] == mode]
            data[mode][k] = compare(mode, k, subset)
            print(mode, k, data[mode][k]['counts'], data[mode][k]['fit']['inspectionsSupervised'])
    save(out / 'report.json', data)


if __name__ == '__main__':
    main()
