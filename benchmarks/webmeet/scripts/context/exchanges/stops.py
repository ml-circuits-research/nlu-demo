"""Where the full-world interviews lose answers. Analysis of saved decisions only."""
from collections import Counter
from pathlib import Path
import json
import sys


root = Path(__file__).resolve().parents[3]
folder = root / 'results/context/exchanges'
duplicate = 'Repeated score for this turn'


def rows(file):
    return [json.loads(line) for line in file.read_bytes().splitlines()]


ref = {(r['visitor'], r['turn']): r
       for r in rows(root / 'cases/context/verification/confirmed.jsonl')
       if r['result'] == 'confirmed'}
assert len(ref) == 497


def load(name):
    by_case = {}
    counts = Counter()
    for v in rows(folder / name / 'visitors.jsonl'):
        stopped = False
        assert [t['turn'] for t in v['turns']] == [1, 2, 3, 4, 5]
        for t in v['turns']:
            if stopped:
                assert t['status'] == 'blocked'
                counts['blockedAfterRepeat'] += 1
            if t.get('error') == duplicate:
                assert t['status'] == 'rejected'
                stopped = True
                counts['repeat'] += 1
            counts[t['status']] += 1
            key = v['id'], t['turn']
            if key not in ref:
                continue
            assert key not in by_case and ref[key]['input'] == t['input']
            valid = t['status'] == 'committed' and t['decisions'] <= 20
            right = valid and t['score'] is not None and (t['score'] - 3) * ref[key]['author'] > 0
            by_case[key] = valid, int(right), stopped
    assert by_case.keys() == ref.keys()
    return counts, by_case


def compare(a, b):
    counts = Counter()
    for key, (ok_a, right_a, repeat_a) in a.items():
        ok_b, right_b, repeat_b = b[key]
        counts['both'] += ok_a and ok_b
        counts['rightA'] += ok_b and right_a
        counts['rightB'] += ok_a and right_b
        counts['onlyA'] += not ok_b and right_a
        counts['onlyB'] += not ok_a and right_b
        counts['repeatA'] += repeat_b and right_a
        counts['repeatB'] += repeat_a and right_b
    return counts


text = [
    '# Where the interview stops',
    '',
    'Post-hoc inspection of saved development traces after seeing wireVSS input 4. '
    'Each interview has five scheduled answers. A failed transaction stops that interview. '
    'Repeated axis counts requests that tried to score the same axis again within the turn. '
    'Later blocked counts only the scheduled turns lost after this specific rejection. '
    'All 540 turns are included here.',
    '',
    '| Model | Committed | Rejected | Repeated axis | Later blocked |',
    '|---|---:|---:|---:|---:|',
]
diff = []
for mode, variant in [('toolVSS', 'sum'), ('wireVSS', 'copied')]:
    by_input = {}
    for i in [1, 5, 4]:
        name = f'{mode}-input{i}-{variant}'
        if '--partial' in sys.argv and not (folder / name / 'visitors.summary.json').exists():
            continue
        c, by_input[i] = load(name)
        values = [c[k] for k in ('committed', 'rejected', 'repeat', 'blockedAfterRepeat')]
        text.append(f'| [{name}]({name}/visitors.jsonl) | ' + ' | '.join(map(str, values)) + ' |')
    for a, b in [(4, 5), (4, 1), (5, 1)]:
        if a not in by_input or b not in by_input:
            continue
        r = compare(by_input[a], by_input[b])
        values = [r[k] for k in ('both', 'rightA', 'rightB', 'onlyA', 'onlyB', 'repeatA', 'repeatB')]
        diff.append(f'| {mode} {a} vs {b} | ' + ' | '.join(map(str, values)) + ' |')
text += [
    '', '## Separate missed opportunities from different scores', '',
    'Use the original 497 confirmed answers. A valid turn was committed in at most 20 decisions. '
    'Both valid counts their intersection. Right A and Right B count correct directions there. '
    'Only A and Only B count a correct direction when the other policy had no valid turn. '
    'The last two columns are subsets of Only A and Only B where a repeated score stopped the '
    'other policy at this turn or earlier. Add Right A and Only A to recover the original total '
    'for A. The surviving subset is selected by the policies. This breakdown cannot tell us how '
    'they would have scored if allowed to continue.',
    '',
    '| A vs B | Both valid | Right A | Right B | Only A | Only B | A after B repeats | B after A repeats |',
    '|---|---:|---:|---:|---:|---:|---:|---:|',
    *diff, ''
]
file = folder / 'stops.md'
content = '\n'.join(text)
if '--partial' in sys.argv:
    print(content)
elif '--check' in sys.argv:
    assert file.read_text() == content
else:
    with file.open('x') as f:
        f.write(content)
