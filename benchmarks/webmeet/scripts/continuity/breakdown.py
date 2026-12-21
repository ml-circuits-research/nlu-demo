"""Post-hoc analyses of frozen traces. No feedback into prediction or grading."""
import csv
import gzip
import json
import sys
from collections import Counter
from hashlib import sha256
from pathlib import Path

from run import HERE
from sol import ORIGINAL, original, selected

ROOT = HERE.parents[1]
BASE = ROOT / 'results/continuity/full-state'
CASES = ROOT / 'cases/continuity/paired.jsonl'
MODES = ('toolVSS', 'wireVSS')


def sources():
    raw = {}
    excluded = Counter()
    for part in sorted((ORIGINAL / 'turns').glob('*.csv.gz')):
        with gzip.open(part, 'rt') as f:
            for row in csv.DictReader(f):
                key = row['session'], int(row['turn'])
                assert key not in raw
                raw[key] = row
                if row['reader_error']:
                    excluded['reader'] += 1
                elif row['error']:
                    excluded['executor'] += 1
    targets = {}
    for group in selected():
        for r in group:
            if r['example'] != 'target':
                continue
            key = r['session'], r['originalTurn']
            row = raw[key]
            assert not (row['error'] or row['reader_error'])
            assert r['text'] == original(row['text'])
            assert r['calls'] == original(row['program'])
            assert key not in targets
            targets[key] = r
    return targets, dict(raw=len(raw), excludedBeforeReview=excluded,
                         scored=len(targets), differentTurnIndex=sum(
                             t['originalTurn'] != t['turn'] for t in targets.values()))


def sol(targets, trace):
    with gzip.open(trace) as data:
        rows = list(map(json.loads, data))
    assert len(rows) == len(targets)
    for row in rows:
        t = targets.pop((row['session'], row['originalTurn']))
        assert row['text'] == t['text'] and row['turn'] == t['turn']
        assert all(op['type'] in t['calls'].split() for op in row['expected'])
        if row['first']['category'] == 'executionOrHistory':
            assert row['expected'] == row['actual'] and not row.get('error')
    assert not targets
    report = dict(noCall=sum(not r['expected'] for r in rows))
    for kind in ('profiling', 'diagram', 'knowledge', 'misc'):
        group = [r for r in rows if r['kind'] == kind]
        report[kind] = dict(
            total=len(group), correct=sum(r['ok'] for r in group),
            first=Counter(r['first']['category'] for r in group),
            firstArgument=Counter(r['first']['slot'] for r in group if 'slot' in r['first']),
            unreachableOnReference=sum(bool(r['pointerProblems']) for r in group),
            preparedCorrect=sum(r['preparedOK'] for r in group),
            failedOwnPassedPrepared=sum(not r['ok'] and r['preparedOK'] for r in group),
            sameCallsFixedByState=sum(r['first']['category'] == 'executionOrHistory'
                                      and r['preparedOK'] for r in group))
    assert sum(report[k]['total'] for k in ('profiling','diagram','knowledge','misc')) == len(rows)
    return report


def binding(mode):
    # Restrict to histories already correct under the unchanged effect scorer.
    cases = {(c['key'],c['side']): c for c in map(json.loads, CASES.read_text().splitlines())}
    report = {}
    with gzip.open(BASE / f'paired-{mode}.jsonl.gz') as f:
        runs = list(map(json.loads, f))
    assert len(cases) == len(runs) == len({(r['session'], r['side']) for r in runs})
    for index, action, slots in [(6, 'tool.draw-arrow', ('from','to')), (7, 'tool.draw-delete', ('target',))]:
        choices, desired, focus = Counter(), Counter(), Counter()
        passed = present = nearest = adjacent = 0
        for r in runs:
            if not all(t['ok'] for t in r['turns'][:index]):
                continue
            c = cases[r['session'],r['side']]
            t = r['turns'][index]
            assert t['text'] == c['texts'][index]
            assert c['target'] not in (c['a'], c['b'])
            refs = {name: f'obj{i}' for i,name in enumerate(c['labels'],1)}
            for name, handle in refs.items():
                assert f'@{handle} draw.node id="{handle}" label="{name}"' in c['initial_world']
            names = (c['a'],c['b']) if index == 6 else (c['b'],)
            present += all(f'"{name}"' in c['syntax'][index] for name in names)
            desired['/'.join(refs[n] for n in names)] += 1
            passed += t['ok']
            if len(t['calls']) != 1 or t['calls'][0]['type'] != action:
                choices['other'] += 1
                continue
            actual = [t['calls'][0]['args'][k] for k in slots]
            choices['/'.join(actual)] += 1
            if index == 6:
                start,end = (int(a[3:]) for a in actual)
                prior = int(refs[c['target']][3:])
                focus[str(prior)] += 1
                nearest += abs(start-prior) == 1
                adjacent += abs(start-end) == 1
        report[action] = dict(prefixCorrect=sum(desired.values()), correct=passed,
                              labelsInSyntax=present, requested=desired, chosen=choices)
        if index == 6:
            report[action].update(priorTargetIndex=focus, sourceAdjacentToPriorTarget=nearest,
                                  adjacentEndpoints=adjacent)
    return report


if __name__ == '__main__':
    dest = Path(sys.argv[1])
    targets, selection = sources()
    summary = dict(selection=selection)
    for mode in MODES:
        path = dest / f'sol-{mode}.jsonl.gz'
        summary[mode] = dict(sha256=sha256(path.read_bytes()).hexdigest(),
                             sol=sol(targets.copy(), path), paired=binding(mode))
    print(json.dumps(summary, indent=2, sort_keys=True))
