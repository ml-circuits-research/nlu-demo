"""Matched references32 results on the unchanged visible references31 cases."""
from pathlib import Path
import sys

base = Path(__file__).resolve().parent
sys.path.insert(0,str(base.parent/'references31'))
from report import folder, modes, seeds, scripts, read, save, sha, write, archive, summarize
from compare import paired

report = folder.parent/'references32'
ledger = base.parents[5]/'wireVM-webmeet/tests/lineage/simulation/references32'


def selected(runs, mode, arm):
    return [runs[f'{mode}-input4-references32-{arm}-{s}']['counts']['history'] for s in seeds]


def main():
    jobs = read(report/'jobs.json')['predictions']
    source = read(ledger/'sources.json')
    parents = read(folder/'parents.json')
    records, outcomes = {}, {}
    for mode, context in modes.items():
        parent = f'{mode}-input4-{context}'
        groups = {arm:[f'{mode}-input4-references32-{arm}-{s}' for s in seeds]
                  for arm in ('follow','full')}
        for arm,names in groups.items():
            for seed,name in zip(seeds,names,strict=True):
                r = records[name] = archive(name,jobs)
                summary = read(ledger/f'{name}.json')
                assert r['weights'] == summary['sha256'] != parents[parent]['weights']
                assert summary['params']['source'] == parents[parent]['weights']
                assert [summary['params'][k] for k in ('seed','supervision','smoke')] == [seed,arm,False]
                assert summary['params']['data'] == sha(ledger/'sources.json')
        outcomes[mode] = {}
        for panel in ('fixed','own'):
            outcomes[mode][panel] = {
                a + '-' + b: paired(groups[a],groups.get(b,[parent]*len(seeds)),panel)
                for a,b in (('full','follow'),('full','parent'),('follow','parent'))}
    assert set(records) == set(jobs) and len(records) == 12
    assert len(set(jobs.values())) == 6
    duplicates = source['duplicateCounts']
    text = [
        '# Teaching both turns of an inspection', '',
        '[Protocol](../../../../../../wireVM-webmeet/tools/simulation/references32/) · '
        '[Training records](../../../../../../wireVM-webmeet/tests/lineage/simulation/references32/) · '
        '[Visible cases](../../../cases/context/references31/) · [Parents](../references31/parents.md) · '
        '[Counts and paired effects](report.json) · [First-turn diagnostic](first-turn.md) · '
        '[Pworker jobs](jobs.json)', '',
        f"The {source['parents']} verified training pairs contain {source['branches']} branches. "
        f"There are {duplicates['previous']['unique']} distinct initial requests, "
        f"{duplicates['finalPerParent']['unique']} distinct final messages across parents and "
        f"{duplicates['trajectory']['unique']} distinct trajectories. "
        "Exact overlap checks cover these cases and the 300 clutter requests. Repeated final messages "
        "on different histories or scenes remain in training. All new branches come from one writer family.", '',
        'Both arms use world, user and assistant syntax in order, and the current request (input4). '
        'Both teach the follow-up on a verified prefix. Full uses the remaining teaching slot for the '
        'inspection. Follow spends it on the same follow-up again. Each step includes STOP. '
        'The parents, rehearsal rows, total decisions, update counts and seeds are matched.', '',
        '## Full minus follow', '',
        'Both branches must pass. Each triplet follows seeds 731, 732 and 733. The unchanged parent '
        'has a single result. Differences and descriptive 95% intervals in percentage points use '
        '4,000 resamples of whole pairs and paired seeds. The interval describes this panel only.', '',
        '| Policy | Panel | Parent | Follow | Full | Won / lost / tied by seed | Change, pp | Interval, pp |',
        '|---|---|---:|---:|---:|---|---:|---:|'
    ]
    for mode, context in modes.items():
        for panel, label in [('fixed','Prepared /32'),('own','Own /24')]:
            r = outcomes[mode][panel]['full-follow']
            before = parents[f'{mode}-input4-{context}']['counts']['history'][panel]['both']
            full, follow = [', '.join(str(x[k]) for x in r['seeds']) for k in ('firstExact','secondExact')]
            changes = ' · '.join('/'.join(str(x[k]) for k in ('won','lost','tied')) for x in r['seeds'])
            lo, hi = r['intervalPP']
            text.append(f"| {mode} | {label} | {before} | {follow} | {full} | {changes} | "
                        f"{r['differencePP']:+.2f} | {lo} to {hi} |")
    text += [
        '', '## First turn and final effect', '',
        'Counts below use 48 own-history branches. Setup requires all earlier responses and state '
        'to match. Final ignores earlier mistakes. Complete requires both in the same branch.', '',
        '| Policy | Arm | Setup | Final | Complete |', '|---|---|---:|---:|---:|'
    ]
    for mode, context in modes.items():
        for arm in ('parent','follow','full'):
            data = ([parents[f'{mode}-input4-{context}']['counts']['history']] if arm == 'parent'
                    else selected(records,mode,arm))
            vals = [', '.join(str(x['own'][k]) for x in data) for k in ('prefix','final','passed')]
            text.append('| ' + ' | '.join([mode,arm,*vals]) + ' |')
    text += [
        '', '## Limits', '',
        'This visible panel informed the intervention. Its 32 prepared and 24 own-history pairs are '
        'diagnostics, with eight pairs per family from one author. The prepared setup is supplied '
        'and never earns credit. Earlier user and assistant both change in every new training pair, '
        'so the intervention does not isolate assistant comprehension. Only two-turn histories '
        'are added. There is no training on mistakes. Three seeds from a single parent repeat the '
        'adaptation. They do not triple the number of independent conversations.', '',
        summarize(records).replace('](runs/', '](../references31/runs/')
    ]
    save(report/'report.json',dict(archives=records,comparisons=outcomes))
    write(report/'README.md','\n'.join(text))


if __name__ == '__main__':
    main()
