"""Post-hoc counts of first tool choices on the frozen own-history branches."""
from collections import Counter
import gzip
import json

from summarize32 import report, folder, modes, read, save, write


def analyze(name, fixtures):
    stats = {}
    with gzip.open(folder/'runs'/name/'observed.jsonl.gz') as f:
        header = json.loads(next(f))
        assert header['condition'] == 'input4'
        for x in map(json.loads,f):
            family = x['family']
            if family == 'answer':
                assert not x['own']
                continue
            for run,b in zip(x['own'],fixtures[x['id']]['branches'],strict=True):
                first = run['prefix'][0]
                target = b['prior'][0]
                assert first['invoked'] and first['text'] == target['request']
                tool = target['call']['type']
                for k in (family, tool):
                    bucket = stats.setdefault(k,Counter())
                    bucket['n'] += 1
                    bucket['firstTool'] += bool(first['calls'] and first['calls'][0]['type'] == tool)
                    bucket['callsExact'] += first['calls'] == [target['call']]
                    bucket['returned'] += bool(not first['error'] and first['reply'] == target['reply'])
                    bucket['refused'] += bool(first['error'])
                    bucket['choseInspect'] += bool(first['calls'] and first['calls'][0]['type'] == 'tool.draw-inspect')
    assert [stats[k]['n'] for k in ('tool.draw-inspect','tool.draw-count','tool.draw-select')] == [48,16,16]
    return stats


def main():
    fixtures = {x['id']:x for x in map(json.loads,(folder/'fixtures.jsonl').read_bytes().splitlines())
                if x['condition'] == 'input4'}
    text = [
        '# First turn only', '',
        'Post-hoc diagnostic of the same own-history records. The complete panel remains graded '
        'by [the original criteria](README.md). These counts earn no additional credit. '
        'They help distinguish the choice of inspection from the choice of a particular object.', '',
        'The 48 inspection requests cover joint, detour and invariant branches. First tool counts '
        'an inspection at the beginning of the predicted call sequence, even if the target is '
        'wrong. Exact requires the single expected call including arguments. Reply requires an '
        'accepted transaction and the exact expected answer. The last two columns show how often '
        'the model starts with an inspection when the task calls for counting or selecting.', '',
        '| Policy | First tool /48 | Exact /48 | Reply /48 | Inspected on count /16 | Inspected on select /16 |',
        '|---|---:|---:|---:|---:|---:|'
    ]
    data = {}
    jobs = read(report/'jobs.json')['predictions']
    for mode,ctx in modes.items():
        for name in [f'{mode}-input4-{ctx}', *sorted(k for k in jobs if k.startswith(mode))]:
            info = data[name] = analyze(name,fixtures)
            row = [info['tool.draw-inspect'][k] for k in ('firstTool','callsExact','returned')]
            row += [info[k]['choseInspect'] for k in ('tool.draw-count','tool.draw-select')]
            text.append(f'| [{name}](../references31/runs/{name}/) | ' + ' | '.join(map(str,row)) + ' |')
    save(report/'first-turn.json',data)
    write(report/'first-turn.md','\n'.join(text)+'\n')


if __name__ == '__main__':
    main()
