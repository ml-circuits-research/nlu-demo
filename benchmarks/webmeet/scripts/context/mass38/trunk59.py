"""Recount the two completed stages from the unchanged development panels."""
from collections import Counter
from hashlib import sha256
import json
from pathlib import Path

web = Path(__file__).resolve().parents[3]
context = web/'results/context'
lookup = web.parents[2]/'wireVM-webmeet/tests/lineage/simulation/lookup41'
profile = context/'mass38/replies41'
labels = web/'cases/context/profile31/labels.json'
truth = {r['key']: r for r in json.loads(labels.read_bytes())['labels']}
read = lambda p: json.loads(p.read_bytes())
digest = lambda p: sha256(p.read_bytes()).hexdigest()


def interview(stage, key):
    scores = read(profile/(stage+'.json'))
    assert digest(labels) == scores['labels']
    run = scores['stages'][key]
    source = profile/run['file']
    assert digest(source) == run['sha256']
    counts = run['results']['exchange']
    directions = Counter()
    for row in read(source)['records']:
        label = truth[row['key']]
        trial = row['trials']['exchange']
        if not label['supported'] or trial['error'] or not trial['decisions']:
            continue
        value = next((o['score'] for o in trial['observations'] if o['axis'] == row['axis']), None)
        if value is not None and value != 3:
            group = 'clear' if label['intended'] else 'empty'
            directions[group + ('High' if value > 3 else 'Low')] += 1
    correct, opposite = counts['right'], counts['wrong']
    assert directions['clearHigh'] + directions['clearLow'] == correct + opposite
    return dict(weights=run['weights'], source=run['file'], clear=counts['directional'],
                correct=correct, opposite=opposite, neutral=counts['neutral'], missing=counts['missing'],
                correctAmongDirectional=[correct, correct + opposite], empty=counts['unknown'],
                emptyScored=counts['spurious'], predictedOnRequestedAxis=dict(directions),
                pairs=counts['matched'], both=counts['both'], disputed=counts['disputed'],
                byContext={k:r['right'] for k,r in run['results'].items()})


def measure(mode, stage):
    key = f'{mode}-mass38-{stage}-731'
    result = interview(stage, key)
    folder = context/'stories35/controls'/key
    rows = list(map(json.loads, (folder/'diagram.jsonl').open()))
    assert len({r['id'] for r in rows}) == len(rows) == 300
    assert all(r['weights'] == result['weights'] and r['invoked'] for r in rows)
    groups = Counter(r['group'] for r in rows)
    passed = Counter(r['group'] for r in rows if r['pass'])
    knowledge, = read(folder/'knowledge.json').values()
    assert knowledge['weights'] == result['weights']
    assert digest(folder/'knowledge.jsonl') == knowledge['sha256']
    panels = {}
    for suite in ('transfer','cases'):
        source = lookup/f'{mode}-{stage}-{suite}.json'
        book = read(source)
        assert book['weights'] == result['weights']
        panels[suite] = {k:[r['pass'],r['n']] for k,r in book['totals'].items()
                         if k == 'base' or k.startswith('base/goals-')}
    return dict(profile=result, shortDrawing=[sum(passed.values()),len(rows)],
                edits={k:[passed[k],v] for k,v in groups.items()}, lookup=panels,
                knowledge=knowledge['complete'], sources=[key, f'{mode}-{stage}'])


report = {m:{s:measure(m,s) for s in ['relabel54','trunk59']} for m in ['wireVSS','toolVSS']}
path = context/'mass38/trunk59.json'
if path.exists():
    assert read(path) == report
else:
    path.write_text(json.dumps(report, indent=2)+'\n')
for mode, pair in report.items():
    for stage, row in pair.items():
        print(mode, stage, row['shortDrawing'], row['knowledge'], row['profile']['predictedOnRequestedAxis'])
