"""Recount archived reference effects by pair and by branch, retaining failures."""
import gzip
import json
import sys
from hashlib import sha256
from pathlib import Path


scripts = Path(__file__).resolve().parent
webmeet = scripts.parents[2]
folder = webmeet / 'results/context/references31'
cases = webmeet / 'cases/context/references31'
families = ('mention', 'answer', 'joint', 'detour', 'invariant', 'selection')
required = families[:4]
conditions = (1, 5, 4)
modes = {'toolVSS': 'sum', 'wireVSS': 'copied'}
seeds = (731, 732, 733)
arms = ('random', 'contrast')


def sha(file):
    return sha256(file.read_bytes()).hexdigest()


def read(file):
    return json.loads(file.read_bytes())


def write(path, text):
    if '--check' in sys.argv:
        assert path.read_text() == text, path
    else:
        with path.open('x') as f:
            f.write(text)


def save(path, item):
    write(path, json.dumps(item, indent=2, ensure_ascii=False) + '\n')


def panel(rows, which):
    results = [r[which] for r in rows if which in r]
    flags = [r['correct'] for r in results]
    items = [b for r in results for b in r['branches']]
    counts = dict(pairs=len(results), both=flags.count(2), one=flags.count(1),
                  neither=flags.count(0), branches=len(items), passed=sum(flags),
                  accepted=sum(b['accepted'] for b in items), final=sum(b['final'] for b in items),
                  overBudget=sum(b['overBudget'] for b in items),
                  profileChanged=sum(b['profile'] for b in items))
    if which == 'own':
        counts['prefix'] = sum(b['setup'] for b in items)
    else:
        counts['sameInput'] = sum(r['check']['equal'] for r in rows)
        counts['sameBoardAfter'] = sum(r['boardEqual'] for r in rows)
        counts['sameCalls'] = sum(r['callsEqual'] for r in rows)
        counts['unplannedCollapse'] = sum(r['check']['collapsed'] for r in rows)
        counts['sameInputDifferentCalls'] = sum(r['check']['equal'] and not r['callsEqual'] for r in rows)
    return counts


def archive(name, jobs):
    base = folder / 'runs' / name
    done = read(base / 'done.json')
    log = base / 'observed.jsonl.gz'
    effect = read(base / 'effects.json')
    assert sha(log) == done['log'] == effect['log']
    assert effect['scoring'] == sha(scripts / 'score.mjs')
    assert effect['goals'] == sha(cases / 'goals.jsonl')
    assert len(effect['decisions']) == done['pairs'] == 48
    with gzip.open(log) as f:
        header = json.loads(next(f))
        raw = list(map(json.loads, f))
    assert done['weights'] == effect['weights'] == header['weights']
    assert done['condition'] == header['condition'] == name.split('-')[1]
    assert done['mode'] == header['mode'] == name.split('-')[0]
    assert sha(scripts / 'record.mjs') == header['script']
    assert sha(scripts / 'fixtures.mjs') == header['fileHash']
    assert sha(cases / 'pairs.jsonl') == header['pairHash']
    assert sha(folder / 'reader.json') == header['reader']
    assert sha(folder / 'fixtures.jsonl') == header['fixtures']
    size = 0
    rows = effect['decisions']
    for r, trace in zip(rows, raw, strict=True):
        assert r['id'] == trace['id']
        x, y = [b['turn'] for b in trace['fixed']]
        r['boardEqual'] = x['after']['scene'] == y['after']['scene']
        r['callsEqual'] = x['calls'] == y['calls']
        size += 2 + sum(1 + len(b['prefix']) for b in trace['own'])
    assert size == done['completions'] == 272
    counts = {}
    for group in (*families, 'history'):
        subset = [r for r in rows if r['family'] in (required if group == 'history' else [group])]
        assert len(subset) == (32 if group == 'history' else 8)
        counts[group] = {which: panel(subset, which) for which in ['fixed', 'own']}
    assert counts['history']['own']['pairs'] == 24
    return dict(job=jobs[name], weights=header['weights'], log=done['log'], ms=done['ms'],
                callsToPolicy=size, counts=counts)


def summarize(records):
    text = [
        '## Prepared history', '',
        'History requires a different object for the two branches. Both, one and neither count pairs. '
        'Same end scene includes refusals. Invariant and selection count pairs with both effects correct '
        'in the two control groups.', '',
        '| Archive | Both / 32 | One / 32 | Neither / 32 | Branches / 64 | Same end scene / 32 | Invariant / 8 | Selection / 8 |',
        '|---|---:|---:|---:|---:|---:|---:|---:|'
    ]
    def add(name, values):
        text.append('| [' + name + '](runs/' + name + '/) | ' + ' | '.join(map(str, values)) + ' |')
    for name, r in records.items():
        counts = r['counts']
        h = counts['history']['fixed']
        add(name, [h[k] for k in ['both', 'one', 'neither', 'passed', 'sameBoardAfter']] +
            [counts[k]['fixed']['both'] for k in families[4:]])
    text += ['', '### What changed between the two prepared histories?', '',
             'Both branches must reach the correct final board. One pair means two separate conversations. '
             'Each family has eight pairs.', '',
             '| Archive | Earlier user mention | Earlier assistant answer | Both speakers | Count interruption |',
             '|---|---:|---:|---:|---:|']
    for name, r in records.items():
        add(name, [r['counts'][g]['fixed']['both'] for g in required])
    text += ['', '## Model conducts the conversation', '',
             'The policy starts from the board and chooses all operations. Setup counts branches with '
             'the correct earlier responses and state. Final counts final effects including accidental '
             'recoveries. Passed requires the complete setup and final effect in the same branch. '
             'Answer-only pairs are excluded here as specified before fitting.', '',
             '| Archive | Setup / 48 | Final / 48 | Passed / 48 | Both / 24 | One / 24 | Neither / 24 | Invariant / 8 | Selection / 8 |',
             '|---|---:|---:|---:|---:|---:|---:|---:|---:|']
    for name, r in records.items():
        counts = r['counts']
        h = counts['history']['own']
        add(name, [h[k] for k in ['prefix', 'final', 'passed', 'both', 'one', 'neither']] +
            [counts[k]['own']['both'] for k in families[4:]])
    return '\n'.join(text) + '\n'


if __name__ == '__main__':
    group = 'fit' if '--fit' in sys.argv else 'parents'
    jobs = read(folder / (group + '.jobs.json'))['predictions']
    records = {}
    for mode, suffix in modes.items():
        for i in conditions:
            stem = f'{mode}-input{i}-'
            labels = [suffix] if group == 'parents' else [f'{arm}-{seed}' for seed in seeds for arm in arms]
            for label in labels:
                name = stem + label
                records[name] = archive(name, jobs)
    assert set(records) == set(jobs)
    assert len(set(jobs.values())) == len(records)
    save(folder / (group + '.json'), records)
    title = 'Frozen exchange policies' if group == 'parents' else 'Backward diagram adaptations'
    page = ['# ' + title, '',
            '[Frozen protocol](../../../cases/context/references31/) · [All counts](' +
            group + '.json) · [pworker jobs](' + group + '.jobs.json) · [Attempts](attempts/)', '',
            'Visible development results. Inputs 1, 5 and 4 include the current world and current request. '
            'Input 5 adds earlier user messages. Input 4 adds earlier user and assistant messages in order. '
            'A prepared history supplies only the context before the evaluated final request.', '',
            summarize(records)]
    write(folder / (group + '.md'), '\n'.join(page))
