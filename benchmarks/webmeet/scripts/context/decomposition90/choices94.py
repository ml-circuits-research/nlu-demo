"""Count recorded decisions separately from observed results, without regrading.

A complete wireVSS call emits an operation and one reference per slot. The
final decoder step emits STOP. We can count this exactly on complete successes.
For a failed or interrupted request we report attempts and the number of
actually emitted arguments separately. Neither is an estimate of accuracy.
"""
from collections import Counter
from hashlib import sha256
from pathlib import Path
import gzip
import json
import sys

root = Path(__file__).resolve().parents[3] / 'results/context/decomposition90'


def measure(rows):
    totals = Counter()
    solved = Counter()
    emitted = Counter()
    lengths = Counter()
    ids = []
    for row in rows:
        steps = row['steps']
        goals = len(row['effects'])
        calls = [c for t in steps for c in t['calls']]
        arguments = sum(len(c['args']) for c in calls)
        attempts = sum(t['decisions'] for t in steps)
        totals.update(messages=1, goals=goals, runs=len(steps), completed=int(row['success']),
                      achieved=sum(row['hits']), unwanted=int(bool(row['unexpected'])),
                      failures=int(bool(row.get('failure'))), decoderSteps=attempts,
                      emittedCalls=len(calls), emittedArguments=arguments)
        if not row['success']:
            continue
        assert row['invoked'] and row['clean'] and row['exact']
        assert all(t['decisions'] == len(t['calls']) + 1 for t in steps)
        emitted.update(c['type'] for c in calls)
        solved.update(goals=goals, operations=len(calls), arguments=arguments,
                      stops=len(steps), total=arguments + attempts)
        ids.append(row['id'])
        lengths[arguments + attempts] += 1
    ratio = solved['total'] / solved['goals'] if solved['goals'] else None
    return dict(all=dict(totals), solved=dict(solved), solvedPerGoal=ratio,
                solvedOperations=dict(emitted), solvedLengths=dict(sorted(lengths.items())),
                solvedIds=ids)


def run(stage, variant):
    folder = root / stage / variant
    sources, categories = {}, {}
    for suite in ('independent', 'dependent', 'controls'):
        meta = (folder / (suite+'.json')).read_bytes()
        m = json.loads(meta)
        raw = gzip.decompress((folder / (suite+'.jsonl.gz')).read_bytes())
        assert m['raw'] == sha256(raw).hexdigest()
        data = [json.loads(line) for line in raw.splitlines()]
        assert len(data) == m['n'] == len(set(r['id'] for r in data)) == 100
        assert m['success'] == sum(r['success'] for r in data)
        assert m['achieved'] == sum(sum(r['hits']) for r in data)
        sources[suite] = dict(grade=sha256(meta).hexdigest(), raw=m['raw'],
                              cases=m['cases'], weights=m['weights'])
        if suite == 'controls':
            groups = [[r for r in data if r['relation'] == key] for key in ('one', 'none')]
            assert list(map(len, groups)) == [70, 30]
            categories.update(one=measure(groups[0]), none=measure(groups[1]))
        else:
            categories[suite] = measure(data)
    assert len(set(r['weights'] for r in sources.values())) == 1
    output = dict(stage=stage, variant=variant, script=sha256(Path(__file__).read_bytes()).hexdigest(),
                  meaning='Operation plus emitted argument references plus STOP per expected effect on fully correct messages. No boundary decisions counted. Failed messages stay in all.',
                  sources=sources, groups=categories)
    payload = json.dumps(output, indent=2, ensure_ascii=False)+'\n'
    path = folder / 'choices94.json'
    if not path.exists():
        with path.open('x') as f:
            f.write(payload)
    assert path.read_text() == payload
    print(stage, variant, *(f"{k} {r['all']['completed']}/{r['all']['messages']} {round(r['solvedPerGoal'],2) if r['solvedPerGoal'] is not None else '-'}"
                            for k,r in categories.items()))


if __name__ == '__main__':
    for choice in sys.argv[2:]:
        run(sys.argv[1], choice)
