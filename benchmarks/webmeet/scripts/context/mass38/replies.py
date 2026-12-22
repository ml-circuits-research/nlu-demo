"""Score the 144 development answers offline. No labels in the model process."""
import collections
import hashlib
import json
from pathlib import Path

web = Path(__file__).resolve().parents[3]
root = web/'results/context/mass38/replies'
cases = web/'cases/context/profile31'
data = (cases/'labels.json').read_bytes()
sha = lambda x: hashlib.sha256(x).hexdigest()
assert sha(data) == 'dc961b8f2a995b3d8bd3e636a9d18959c2407d90bb334c1621c72eb95ebc3aa6'
truth = {r['key']:r for r in json.loads(data)['labels']}
prep = json.loads((root/'preparation.json').read_bytes())
conditions = ('question','exchange','interrupted')
axes = {p['key']:p['id'] for p in prep['prefix']}
assert len(axes) == 144


def measure(rows, name):
    counts = collections.Counter()
    pairs = collections.defaultdict(dict)
    for r in rows:
        label = truth[r['key']]
        x = r['trials'][name]
        valid = x['decisions'] > 0 and not x['error']
        counts['failed'] += int(not valid)
        counts['board'] += int(x['boardChanged'])
        if not label['supported']:
            counts['disputed'] += 1
            continue
        goal = label['intended']
        obs = x['observations'] if valid else []
        if goal == 0:
            counts['unknown'] += 1
            counts['spurious'] += int(bool(obs))
            counts['unknownFailed'] += int(not valid)
            continue
        score = next((o['score'] for o in obs if o['axis'] == r['axis']), None)
        actual = None if score is None else (score>3)-(score<3)
        assert goal in (-1,1) and goal not in pairs[r['id']]
        pairs[r['id']][goal] = actual
        counts['directional'] += 1
        counts['high' if goal == 1 else 'low'] += int(goal == actual)
        counts['missing'] += int(actual is None)
        counts['neutral'] += int(actual == 0)
        counts['wrong'] += int(actual == -goal)
    complete = [p for p in pairs.values() if len(p) == 2]
    counts['matched'] = len(complete)
    counts['both'] = sum(p[1]==1 and p[-1]==-1 for p in complete)
    assert (counts['directional'],counts['matched'],counts['unknown'],counts['disputed']) == (91,43,13,40)
    counts['right'] = counts['high'] + counts['low']
    assert counts['right']+counts['wrong']+counts['neutral']+counts['missing']==91
    return dict(counts)


def summarize(path):
    content = path.read_bytes()
    doc = json.loads(content)
    assert doc['verified'] == prep['verified']
    for key in ['script','replies','syntax']:
        assert doc['study'][key] == prep['study'][key]
    assert [r['key'] for r in doc['records']] == list(axes)
    for r, base in zip(doc['records'], prep['prefix'], strict=True):
        assert axes[r['key']] == r['id'] and base['axis'] == r['axis']
        for name in conditions:
            for key in ('before','context'):
                assert base['trials'][name][key] == r['trials'][name][key]
    result = {c:measure(doc['records'],c) for c in conditions}
    return dict(weights=doc['study']['weights'], file=path.name, sha256=sha(content), results=result)


summary = {}
for mode in ('toolVSS','wireVSS'):
    for stage in ('query','pairs'):
        key = f'{mode}-mass38-{stage}-731'
        entry = summarize(root/(key+'.json'))
        summary[key] = entry
        official = json.loads((root.parent/(stage+'.json')).read_bytes())
        assert any(e['weights']==entry['weights'] and e['key']==key for e in official)
        for condition, values in entry['results'].items():
            print(mode,stage,condition,*(values[k] for k in ('right','high','low','missing','neutral','both','spurious','failed','board')))
report = dict(labels=sha(data), fixtures=prep['verified'], stages=summary)
path = root/'summary.json'
if path.exists():
    assert json.loads(path.read_bytes()) == report
else:
    with path.open('x') as stream:
        json.dump(report,stream,indent=2)
        stream.write('\n')
