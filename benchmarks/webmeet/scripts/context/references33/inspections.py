"""Post-hoc inspection audit. A changed board is reported even if a later turn repairs it."""
from collections import Counter
import gzip
import json
from hashlib import sha256

from results import records, folder, read, write, save, labels, modes, seeds, name


def inspect(run, expected, log_hash):
    file = folder/'runs'/run/'observed.jsonl.gz'
    assert sha256(file.read_bytes()).hexdigest() == log_hash
    stats = Counter()
    failures = []
    with gzip.open(file) as log:
        header = json.loads(next(log))
        for row in map(json.loads,log):
            for idx,branch in enumerate(row['own']):
                fixture = expected[row['id']]['branches'][idx]['prior'][0]
                if fixture['call']['type'] != 'tool.draw-inspect':
                    continue
                first = branch['prefix'][0]
                assert first['text'] == fixture['request'] and first['invoked']
                changed = first['before']['scene'] != first['after']['scene']
                stats['changed'] += changed
                if first['error']:
                    result = 'refused'
                elif first['reply'] == fixture['reply'] and not changed:
                    result = 'correct'
                elif len(first['calls']) == 1 and first['calls'][0]['type'] == fixture['call']['type']:
                    assert first['calls'][0]['args']['target'] != fixture['call']['args']['target']
                    result = 'wrongTarget'
                else:
                    result = 'otherPlan'
                stats[result] += 1
                if result != 'correct':
                    failures.append(dict(pair=row['id'],branch=idx+1,request=first['text'],
                                         expected=fixture['call'],expectedReply=fixture['reply'],
                                         actual=first['calls'],reply=first['reply'],error=first['error'],
                                         result=result,changedScene=changed))
    assert stats['correct'] + len(failures) == 48
    return dict(weights=header['weights'],counts=stats,failures=failures)


def main():
    metadata = read(records/'report.json')
    expected = {x['id']:x for x in map(json.loads,(folder/'fixtures.jsonl').read_bytes().splitlines())
                if x['condition']=='input4'}
    audit = {}
    text = [
        '# What happened on the first inspection?', '',
        '[Every failed branch](inspections.json) · [Pair report](README.md) · [Raw logs](../references31/runs/)', '',
        'This post-hoc audit reads the first real visitor request on each own-history branch with '
        'an inspection task. The 48 branches cover joint, detour and invariant histories. No count, '
        'selection or prepared branch is included. Branches in the JSON are numbered from one.', '',
        'Correct requires the expected committed answer with the board preserved. Wrong target '
        'means a committed inspection of another node. Other plan covers all remaining committed '
        'failures. Refused means rejection. The last column independently counts actual changes to '
        'the board before the visitor could respond. Triplets follow seeds 731, 732 and 733.', '',
        '| Policy | Allocation | Projection | Correct | Wrong target | Other plan | Refused | Changed board |',
        '|---|---|---|---|---|---|---|---|'
    ]
    for mode in modes:
        for h,p in labels:
            items = []
            for seed in seeds:
                file = name(mode,h,p,seed)
                history = metadata['archives'][file]
                item = audit[file] = inspect(file,expected,history['log'])
                assert item['weights'] == history['weights']
                assert item['counts']['correct'] == metadata['first'][file]['tool.draw-inspect']['returned']
                items.append(item['counts'])
            counts = [', '.join(str(d[k]) for d in items) for k in
                      ('correct','wrongTarget','otherPlan','refused','changed')]
            text.append('| '+' | '.join([mode,h,p,*counts])+' |')
    text += [
        '', '## Committed board changes for the highest-ranked prepared wireVSS condition', '',
        'The ranking uses the original prepared-pair criterion. The following failures come from '
        'the separate own-history panel. Each request asked for information only.', '',
        '| Seed | Pair | Branch | Request | Selected operations | Visible reply |',
        '|---|---|---|---|---|---|'
    ]
    top = min(metadata['comparisons']['wireVSS']['rank'].items(),key=lambda x:x[1])[0]
    for seed in seeds:
        file = name('wireVSS',*top.split(' + '),seed)
        for t in audit[file]['failures']:
            if t['changedScene']:
                ops = ', '.join(x['type'] for x in t['actual'])
                text.append(f"| {seed} | {t['pair']} | {t['branch']} | {t['request']} | {ops} | {t['reply']} |")
    save(records/'inspections.json',audit)
    write(records/'inspections.md','\n'.join(text)+'\n')


if __name__ == '__main__':
    main()
