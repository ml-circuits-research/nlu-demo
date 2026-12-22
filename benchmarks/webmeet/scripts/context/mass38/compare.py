"""Describe frozen public results without changing any case or grading rule."""
import hashlib
import json
import sys
from collections import Counter
from pathlib import Path

base = Path(__file__).resolve().parents[3] / 'results/context'
root = base / 'mass38'
stages = sys.argv[1:] or ['parent', 'initial', 'joint', 'query', 'pilot', 'pairs', 'arrows', 'names']
reports = {stage: json.loads((root / f'{stage}.json').read_bytes()) for stage in stages}

def raw(report, panel):
    [(path, expected)] = [(k, v) for k, v in report['raw'].items() if k.endswith('/' + panel + '.jsonl')]
    data = (base / path).read_bytes()
    assert hashlib.sha256(data).hexdigest() == expected
    records = [json.loads(s) for s in data.splitlines()]
    assert all(r['weights'] == report['weights'] for r in records)
    assert len(set(r['id'] for r in records)) == len(records)
    return records

def classify(row):
    answer = row['reply']
    if not answer:
        return 'no reply trial'
    if not answer['invoked'] or answer['error']:
        return 'failed'
    if not answer['score']:
        if answer['calls'] and answer['calls'][0]['type'] == 'tool.profile-close':
            return 'closed first'
        return 'other unscored'
    score = answer['score']
    return 'correct' if (score > 3) - (score < 3) == row['expected'] else 'wrong or neutral'

def table(header, rows):
    print('| ' + ' | '.join(header) + ' |')
    print('|' + '---|' + '---:|' * (len(header) - 1))
    for values in rows:
        print('| ' + ' | '.join(map(str, values)) + ' |')
    print()

public, profile, changes, groups, stories = [], [], [], [], []
for i, mode in enumerate(('toolVSS', 'wireVSS')):
    reference = raw(reports['query'][i], 'diagram')
    for stage, pair in reports.items():
        r = pair[i]
        assert r['mode'] == mode
        label = f'[{mode} {stage}]({stage}.json)'
        k = r['knowledge']
        p = Counter(map(classify, raw(r, 'interruptions')))
        assert p['correct'] == r['profile']['right'] and sum(p.values()) == 108
        assert sum(p.values()) - p['correct'] - p['wrong or neutral'] == r['profile']['unscored']
        public.append([label, r['diagram'], k['single'], k['mixed'], p['correct']])
        profile.append([label] + [p[k] for k in ('correct', 'wrong or neutral', 'closed first',
                                              'other unscored', 'failed', 'no reply trial')])
        board = raw(r, 'diagram')
        assert len(board) == len(reference) == 300
        categories = ('colour', 'rename', 'connect', 'scale', 'shape', 'pair')
        assert all(r['groups'][k][1] == 50 for k in categories)
        groups.append([label] + [r['groups'][k][0] for k in categories])
        if stage == 'pairs':
            for group in ('all', *categories):
                outcomes = Counter()
                for before, after in zip(reference, board):
                    assert all(before[key] == after[key] for key in ('id','group','casesSha256','before'))
                    if group == 'all' or before['group'] == group:
                        outcomes[bool(before['pass']), bool(after['pass'])] += 1
                changes.append([mode + ' ' + group] + [outcomes[x] for x in
                                [(True, True),(False, True),(True, False),(False, False)]])
        if 'own' in r:
            a, b = r['own'], r['prepared']
            stories.append([label, a['turns']['effects'], a['turns']['exact'], a['conversations']['allTurns'],
                            b['turns']['effects'], b['turns']['exact']])

print('''# Joint VSS development results

Each number is a count on a visible, repeatedly inspected English development panel. The selected model supplies all actions, arguments and stopping decisions. There is no combined score. These runs are separate from the public demo and from sealed evaluation.

## The same cases at each stage
''')
table(['Candidate', 'Edits /300', 'Knowledge /215', 'Mixed knowledge /31', 'Profile direction /108'], public)
print('''[Drawing cases](../../../cases/context/clutter/requests.jsonl) start on the six-node board. Each [knowledge conversation](../../../cases/conversations/knowledge.jsonl) must match every expected answer, including evidence when requested. The [interruption panel](../../../scripts/context/interruptions.mjs) prepares a specific interview question, asks for a drawing edit, then uses a reply to that question. It checks the first new score on the known axis against the intended direction. It does not measure the accuracy of an entire profile, opening an interview, or independently identifying several axes.

## Edits by task
''')
table(['Candidate', 'Colour /50', 'Rename /50', 'Arrow /50', 'Size /50', 'Shape /50', 'Two edits /50'], groups)
if changes:
    print('## What changed between query and pairs on the same boards\n')
    table(['Task', 'Both correct', 'Gained', 'Lost', 'Both failed'], changes)
print('''## What happened to the 108 replies

The last four columns partition trials without an accepted score on the requested axis. Closed first means the model began by closing the question and the requested score was absent. The failure column includes errors and missing invocations. A reply trial can be unavailable if the reader failed or the original question was no longer pending.
''')
table(['Candidate', 'Correct', 'Wrong or neutral', 'Closed first', 'Other unscored', 'Failed', 'No reply trial'], profile)
print('''## Six-turn drawing stories

[Fourteen stories](../../../cases/context/stories35/README.md) start with a blank board. Own uses the actual resulting state, including mistakes. Prepared supplies the correct state and exchanges before every turn. An individual effect can succeed on an otherwise incorrect board.
''')
table(['Candidate', 'Own effects /299', 'Own turns /84', 'Own stories /14', 'Prepared effects /299', 'Prepared turns /84'], stories)
print('''## How to interpret the comparisons

The input4 parent uses world state, committed exchanges when present and the current request. Initial and joint are successive fits. Joint and query have matching schedules with different training plans for 354 colour references. Query trains the model to look up a node before editing it. Pilot branches from joint and adds only an early subset of the new data. Pairs branches from query, includes the full set of admitted paired drawing operations and additional profile control, scoring and rename examples. It does not count the pilot subset twice.

Arrows supervises both endpoints. Names also teaches lookup by whole label. The two stages have the same visitors and scheduled steps as pairs. Length grouping can alter their order. See [name and argument traces](short.md) and [profile replies across histories](replies/README.md).

The longer training time, data mix and supervision all change between query and pairs. A gain on these panels cannot establish the effect of data volume alone. The same cases were examined during development. Seed 731 is exploratory. A single paraphrase per profile combination in training does not establish generalization.

## Recount

[Panel scripts](../../../scripts/context/mass38) write [raw controls](../stories35/controls) and [story calls and grades](../stories35/runs). The parent controls are under [exchanges](../exchanges). Each summary above includes the weights digest and paths to the raw files. The [training coverage tables](https://github.com/ml-circuits-research/wireVM-webmeet/tree/main/tests/lineage/simulation/mass38) count the actual scheduled rows. Run report.py with the stage names, then compare.py to reproduce this page from the saved files.''')
