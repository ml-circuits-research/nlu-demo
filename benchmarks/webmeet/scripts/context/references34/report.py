"""Compare paired history controls from immutable traces. Every run remains visible."""
from pathlib import Path
from random import Random
from collections import Counter
import json
import sys

here = Path(__file__).resolve().parent
sys.path.insert(0,str(here.parent/'references33'))
sys.path.insert(0,str(here.parent/'references31'))
from results import first
from inspections import inspect
from report import archive, summarize, folder, modes, seeds, read, save, sha, write, required

dest = folder.parent/'references34'
ledger = here.parents[5]/'wireVM-webmeet/tests/lineage/simulation/references34'
arms = ('repeat','explicit')
families = ('colour','rename','connect','scale','shape','pair')


def lines(file):
    return list(map(json.loads,file.read_bytes().splitlines()))


def label(mode,arm,seed):
    return f'{mode}-input4-references34-{arm}-contrast-{seed}'


def paired(first,second):
    stats,delta = [],[]
    for s,a,b in zip(seeds,first,second,strict=True):
        assert tuple(a)==tuple(b)
        changes = [int(a[i])-int(b[i]) for i in a]
        stats.append(dict(seed=s,won=changes.count(1),lost=changes.count(-1),tied=changes.count(0),
                          explicit=sum(a.values()),repeat=sum(b.values())))
        delta.append(changes)
    n = len(delta[0])
    assert all(len(a)==n for a in delta)
    rng = Random(731)
    samples = []
    denominator = len(seeds)*n
    for _ in range(4000):
        rows = rng.choices(delta,k=len(seeds))
        cases = rng.choices(range(n),k=n)
        samples.append(100*sum(a[j] for a in rows for j in cases)/denominator)
    samples.sort()
    return dict(perSeed=stats,n=n,deltaPP=round(100*sum(map(sum,delta))/denominator,2),
                intervalPP=[round(samples[i],2) for i in (100,3899)])


def case_results(name,archive):
    decisions = read(folder/'runs'/name/'effects.json')['decisions']
    board = dest/'boards'/f'{name}.jsonl'
    edits = lines(board)
    assert Counter(r['group'] for r in edits) == {k:50 for k in families}
    assert len({r['id'] for r in edits})==300
    fixture = sha(dest.parents[2]/'cases/context/clutter/requests.jsonl')
    script = sha(here.parent/'exchanges/panel.mjs')
    assert all(r['weights']==archive['weights'] and r['script']==script and r['casesSha256']==fixture for r in edits)
    assert all(r['invoked'] or not r['pass'] for r in edits)
    reference = [[r[k] for k in ('id','group','before','cache','syntax','fixtureSha256','deltaSha256')] for r in edits]
    results = {}
    for family in ('invariant','history','selection'):
        wanted = required if family=='history' else [family]
        for panel in ('fixed','own'):
            results[family+' '+panel] = {
                d['id']: d[panel]['correct']==2 for d in decisions if d['family'] in wanted and panel in d
            }
    results['all edits'] = {r['id']:r['pass'] for r in edits}
    for g in families:
        results[g] = {r['id']:r['pass'] for r in edits if r['group']==g}
    return results,reference,sha(board)


def fmt(xs):
    return ', '.join(map(str,xs))


def main():
    jobs = read(dest/'jobs.json')['predictions']
    sources = read(ledger/'sources.json')
    fixtures = {x['id']:x for x in lines(folder/'fixtures.jsonl') if x['condition']=='input4'}
    assert len(jobs)==len(set(jobs.values()))==12
    output, outcomes, diagnostics = {},{},{}
    identities = None
    text = [
        '# Does an explicit target override the earlier reference?', '',
        '[Protocol](https://github.com/ml-circuits-research/wireVM-webmeet/tree/main/tools/simulation/references34) · '
        '[History cases](../../../cases/context/references31/) · [300 board cases](../../../cases/context/clutter/requests.jsonl) · '
        '[Counts](report.json) · [All failed inspections](inspections.json) · [Pworker jobs](jobs.json)', '',
        'This visible development study was motivated by earlier results and reviewer R32.3.4. '
        f"Both arms teach the same {sources['original']//2} original inspection pairs and allocate "
        f"{sources['added']//2} additional pairs. Repeat reuses the final request with a pronoun. "
        "Explicit names a different target. The two additional branches have the same intended board in "
        "the explicit arm. The earlier inspection requests and answers, the rehearsal samples and the "
        "number of choices and arguments are matched. Every fit then uses the original contrast projection.", '',
        f"Of 192 proposed additional pairs, {sources['verifiedParents']} passed verification. "
        f"The repeated visible overlap check excluded {len(sources['excluded'])} more. "
        f"There were {sources['messages']['unique']} distinct normalized explicit messages after exclusions. "
        'The current requests and prior turns are read by soplang-nlu. In own-history trials all operations, '
        'arguments and stops come from the selected policy.', '',
        'Triplets follow seeds 731, 732 and 733. The main comparison is the first row of each architecture. '
        'Invariant means the final target is named and previous mentions should have no effect. History '
        'requires the opposite behavior, since the target changes. Fixed uses verified preparation. Own '
        'requires correct earlier exchanges too. Selection uses a changed current focus. Both branches '
        'must pass for a pair to count. The other rows are separate tests on fresh boards.'
    ]
    for mode in modes:
        records = {a:[] for a in arms}
        for a in arms:
            for s in seeds:
                name = label(mode,a,s)
                log = output[name] = archive(name,jobs)
                record = read(ledger/a/f'{mode}-input4-contrast-{s}.json')
                assert record['sha256']==log['weights']
                assert record['params']['projection']=='contrast' and record['params']['allocation']==a
                assert record['params']['study']=='references34' and record['params']['seed']==s
                diagnostics[name] = inspect(name,fixtures,log['log'])
                stats = first.analyze(name,fixtures)
                assert diagnostics[name]['counts']['correct']==stats['tool.draw-inspect']['returned']
                log['first'] = stats
                counts, inputs, log['boardHash'] = case_results(name,log)
                if identities is None:
                    identities = inputs
                assert identities==inputs
                records[a].append(counts)
        text += [
            '', '## '+mode, '',
            '| Measure | Of | Repeat | Explicit | Won / lost / tied | Change, pp | Interval, pp |',
            '|---|---:|---|---|---|---:|---:|'
        ]
        comparisons = outcomes[mode] = {}
        for kind in records['repeat'][0]:
            diff = comparisons[kind] = paired(*[[r[kind] for r in records[a]] for a in ('explicit','repeat')])
            win = ' · '.join('/'.join(str(t[k]) for k in ('won','lost','tied')) for t in diff['perSeed'])
            old, new = [fmt(t[k] for t in diff['perSeed']) for k in arms]
            lo,hi = diff['intervalPP']
            text.append(f"| {kind} | {diff['n']} | {old} | {new} | {win} | {diff['deltaPP']:+.2f} | {lo} to {hi} |")
        text += [
            '', '### First legitimate inspection', '',
            'Of 48 actual inspection requests in joint, detour and invariant branches. '
            'A changed board is a separate diagnostic and may overlap a failed plan.', '',
            '| Arm | Correct | Wrong target | Other plan | Refused | Board changed |',
            '|---|---|---|---|---|---|'
        ]
        for a in arms:
            row = [fmt(diagnostics[label(mode,a,s)]['counts'][k] for s in seeds)
                   for k in ('correct','wrongTarget','otherPlan','refused','changed')]
            text.append('| '+a+' | '+' | '.join(row)+' |')
    assert set(output)==set(jobs)
    text += [
        '', '## What could flatter these results?', '',
        'The principal control has only eight pairs and the same writer supplied all the reference '
        'cases. The pairs and earlier results were visible during design. An explicit final request '
        'can change both phrasing and target predictability. These are separate influences even with '
        'matched action and argument counts. The 95% intervals are descriptive, using 4,000 resamples '
        'of whole cases and paired seeds. Three fits on the same eight pairs cannot stand for 24 users.', '',
        summarize(output).replace('](runs/','](../references31/runs/')
    ]
    save(dest/'report.json',dict(archives=output,comparisons=outcomes))
    save(dest/'inspections.json',diagnostics)
    write(dest/'README.md','\n'.join(text))


if __name__ == '__main__':
    main()
