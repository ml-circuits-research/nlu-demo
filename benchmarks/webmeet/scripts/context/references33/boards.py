"""Recount the independent, single-request clutter panel on the paired study cells."""
from collections import Counter
import json
from random import Random

from results import records, labels, seeds, modes, name, read, save, write, here
from report import sha

groups = ('colour','rename','connect','scale','shape','pair')


def board_name(mode,h,p,seed):
    return f'{mode}-input4-references33-{h}-{p}-{seed}'


def read_run(mode, h, p, seed, archives, jobs):
    key = board_name(mode,h,p,seed)
    file = records/'boards'/f'{key}.jsonl'
    rows = list(map(json.loads,file.read_bytes().splitlines()))
    assert len(rows) == len({t['id'] for t in rows}) == 300
    assert Counter(t['group'] for t in rows) == {k:50 for k in groups}
    expected = archives[name(mode,h,p,seed)]['weights']
    pinned = sha(here.parent/'exchanges/panel.mjs')
    inputs = sha(records.parents[2]/'cases/context/clutter/requests.jsonl')
    assert all(r['mode']==mode and r['condition']=='input4' and r['weights']==expected
               and r['casesSha256']==inputs and r['script']==pinned for r in rows)
    assert all(not r['pass'] or (r['invoked'] and r['accepted'] and r['effect']) for r in rows)
    return dict(key=key,job=jobs[key],weights=expected,raw=sha(file),correct=sum(r['pass'] for r in rows),
                invoked=sum(r['invoked'] for r in rows),accepted=sum(r['accepted'] for r in rows),
                perFamily={k:sum(r['pass'] for r in rows if r['group']==k) for k in groups}),rows


def difference(first,second):
    stats,values = [],[]
    for seed, a,b in zip(seeds,first,second,strict=True):
        changes=[int(t['pass'])-int(u['pass']) for t,u in zip(a,b,strict=True)]
        values.append(changes)
        stats.append(dict(seed=seed,won=changes.count(1),lost=changes.count(-1),tied=changes.count(0)))
    rng = Random(731)
    distribution = []
    for _ in range(4000):
        chosen = rng.choices(values,k=3)
        cases = rng.choices(range(300),k=300)
        distribution.append(sum(a[i] for a in chosen for i in cases)/9)
    distribution.sort()
    return dict(perSeed=stats,changePP=round(sum(map(sum,values))/9,2),
                intervalPP=[round(distribution[k],2) for k in (100,3899)])


def fmt(it):
    return ', '.join(map(str,it))


def main():
    jobs = read(records/'boards.jobs.json')['predictions']
    training = read(records/'report.json')['archives']
    assert len(jobs)==36 and len(set(jobs.values()))==12
    text = [
        '# Single-request diagram regression check', '',
        '[Cases](../../../cases/context/clutter/requests.jsonl) · [All calls](boards/) · '
        '[Job IDs and elapsed times](boards.jobs.json) · [Own-history experiment](README.md)', '',
        'The same 300 visible cases are supplied to each policy on a fresh six-node board. '
        'None denotes the corresponding references32 parent. Its two successors differ in '
        'the rival used to train the argument projection. Triplets use seeds 731, 732 and 733. '
        'Each comparison uses that exact parent and the same cases. Success is the original '
        'complete board effect with no unrelated profile change or pending question.', '',
        '| Policy | Allocation | Projection | Correct /300 | Won / lost / tied by seed | Change, pp | Interval, pp |',
        '|---|---|---|---|---|---:|---:|'
    ]
    raw, comparisons, categories = {},{},[]
    reference = None
    for mode in modes:
        for h,p in labels:
            counts, rows = [],[]
            for seed in seeds:
                info, trace = read_run(mode,h,p,seed,training,jobs)
                raw[info['key']] = info
                counts.append(info)
                rows.append(trace)
                inputs = [[r[k] for k in ('id','group','syntax','before','cache','deltaSha256','fixtureSha256')] for r in trace]
                if reference is None:
                    reference = inputs
                assert inputs == reference
            row=[mode,h,p,fmt(c['correct'] for c in counts)]
            if p=='none':
                baseline=rows
                row += ['—','—','—']
            else:
                d = comparisons[f'{mode}-{h}-{p}'] = difference(rows,baseline)
                changes = ' · '.join('/'.join(str(a[k]) for k in ('won','lost','tied')) for a in d['perSeed'])
                lo,hi=d['intervalPP']
                row += [changes,f"{d['changePP']:+.2f}",f'{lo} to {hi}']
            text.append('| '+' | '.join(row)+' |')
            family = [fmt(x['perFamily'][k] for x in counts) for k in groups]
            categories.append('| '+' | '.join([mode,h,p,*family])+' |')
    text += [
        '', '## Families, 50 requests each','',
        '| Policy | Allocation | Projection | Colour | Rename | Connect | Scale | Shape | Pair |',
        '|---|---|---|---|---|---|---|---|---|', *categories, '',
        'These cases and their earlier model outcomes were visible before the experiment. '
        'Repeated structures and matched single edits can inflate apparent transfer. All '
        'three seeds evaluate the same 300 cases. The descriptive 95% intervals resample '
        'paired seeds and whole cases 4,000 times. This panel cannot measure conversational '
        'continuity. It stays separate from the history ranking.'
    ]
    save(records/'boards.json',dict(archives=raw,comparisons=comparisons))
    write(records/'boards.md','\n'.join(text)+'\n')


if __name__ == '__main__':
    main()
