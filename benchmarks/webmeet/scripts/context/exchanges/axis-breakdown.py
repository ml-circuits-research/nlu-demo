"""Post-hoc breakdown of existing profile outcomes. Never invoke or regrade a model."""
from collections import Counter
from pathlib import Path
import json
import sys


root = Path(__file__).resolve().parents[3]
folder = root / 'results/context/exchanges'


def rows(path):
    return [json.loads(line) for line in path.read_bytes().splitlines()]


ref = {(r['visitor'], r['turn']): r
       for r in rows(root / 'cases/context/verification/confirmed.jsonl')
       if r['result'] == 'confirmed'}
assert len(ref) == 497
categories = ['right', 'opposite', 'neutral', 'otherAxesOnly', 'noObservation', 'unavailable']


def breakdown(path):
    counts = Counter()
    seen = set()
    for visitor in rows(path):
        for t in visitor['turns']:
            key = visitor['id'], t['turn']
            if key not in ref:
                continue
            assert key not in seen
            seen.add(key)
            target = ref[key]
            assert target['input'] == t['input'] and target['axis'] == t['expected']['axis']
            if t['status'] != 'committed' or t['decisions'] > 20:
                counts['unavailable'] += 1
                continue
            matches = [o for o in t['observations'] if o['axis'] == target['axis']]
            assert (matches[0]['score'] if matches else None) == t['score']
            if not matches:
                counts['otherAxesOnly' if t['observations'] else 'noObservation'] += 1
            elif t['score'] == 3:
                counts['neutral'] += 1
            else:
                sign = (t['score'] - 3) * target['author']
                counts['right' if sign > 0 else 'opposite'] += 1
    assert seen == ref.keys() and sum(counts.values()) == len(ref)
    return [counts[k] for k in categories]


table = [
    '# Did the policy score the axis of the question?',
    '',
    'Exploratory analysis added after seeing toolVSS input 3. It partitions the same '
    '497 confirmed answers per run. No new examples, decisions or changes to the grades.',
    '',
    'The first three columns require an observation on the expected axis in this turn. '
    'They use its first recorded score. Other axes only means at least one observation '
    'and none on the expected axis. Those other observations were never judged for '
    'correctness. Unavailable includes rejected, blocked, unreadable and over-budget turns.',
    '',
    '| Archive | Right | Opposite | Neutral | Other axes only | No observation | Unavailable |',
    '|---|---:|---:|---:|---:|---:|---:|',
]
partial = '--partial' in sys.argv
if not partial:
    full = json.loads((folder / 'five.json').read_bytes())['arms']
for mode, variant in [('toolVSS', 'sum'), ('wireVSS', 'copied')]:
    for i in [1, 5, 4, 2, 3]:
        name = f'{mode}-input{i}-{variant}'
        path = folder / name / 'visitors.jsonl'
        if partial and not (path.parent / 'visitors.summary.json').exists():
            continue
        values = breakdown(path)
        if not partial:
            counts = full[name]['counts']
            assert values[:2] == [counts['right'], counts['opposite']]
            assert sum(values[2:]) == counts['other']
        table.append(f'| [{name}]({name}/visitors.jsonl) | ' + ' | '.join(map(str, values)) + ' |')
out = folder / 'axes.md'
content = '\n'.join(table) + '\n'
if partial:
    print(content)
elif '--check' in sys.argv:
    assert out.read_text() == content
else:
    with out.open('x') as f:
        f.write(content)
