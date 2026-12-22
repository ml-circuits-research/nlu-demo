"""Matched visualization-free tables of paired scene outcomes for both fit experiments."""
from random import Random
import sys

from report import (archive, conditions, folder, modes, read, required, save,
                    seeds, summarize, write)

studies = {'fit31': ('random', 'contrast'), 'web31': ('replay', 'backward')}


def effect(name, panel):
    rows = read(folder / 'runs' / name / 'effects.json')['decisions']
    selected = [row for row in rows if row['family'] in required and panel in row]
    assert len(selected) == (32 if panel == 'fixed' else 24)
    return {row['id']: int(row[panel]['correct'] == 2) for row in selected}


def paired(a, b, panel):
    summary, differences = [], []
    order = None
    for seed, left, right in zip(seeds, a, b, strict=True):
        first, second = effect(left, panel), effect(right, panel)
        if order is None:
            order = tuple(first)
        assert tuple(first) == tuple(second) == order
        delta = [first[k] - second[k] for k in order]
        summary.append(dict(seed=seed, first=left, second=right, n=len(delta),
                            firstExact=sum(first.values()), secondExact=sum(second.values()),
                            won=delta.count(1), lost=delta.count(-1), tied=delta.count(0),
                            difference=sum(delta)))
        differences.append(delta)
    # Sample the same paired conversations for every sampled seed.
    n = len(order)
    rng = Random(731)
    samples = []
    for _ in range(4000):
        reps = rng.choices(differences, k=len(seeds))
        selected = rng.choices(range(n), k=n)
        samples.append(sum(row[i] for i in selected for row in reps) * 100 / (n * len(seeds)))
    samples.sort()
    return dict(seeds=summary, differencePP=round(100*sum(map(sum, differences))/(n*len(seeds)), 2),
                intervalPP=[round(samples[i], 2) for i in (100, 3899)])


def compare(study):
    control, treatment = studies[study]
    jobs = read(folder / (study + '.jobs.json'))['predictions']
    parents = read(folder / 'parents.json')
    text = [
        '# Reference pairs after ' + ('argument training' if study == 'fit31' else 'full policy training'), '',
        '[Fixed cases and protocol](../../../cases/context/references31/) · [Parents](parents.md) · '
        f'[Per-seed wins and losses]({study}.json) · [pworker jobs]({study}.jobs.json)', '',
        'Visible development only. Inputs 1, 5 and 4 receive the full current world and request. '
        'Input 5 adds prior user requests. Input 4 adds both speakers. The three seeds repeat '
        'training from each existing parent. They capture only the adaptation variability.', '',
        f'## {treatment.capitalize()} minus {control}', '',
        'Both branches must reach the exact scene. Prepared runs supply the earlier exchanges. '
        'Own runs include all earlier decisions and require the correct observable responses. '
        'Each cell with three counts is ordered by seeds 731, 732 and 733. Paired intervals in '
        'percentage points use 4,000 resamples of matched seeds and whole pairs with seed 731. '
        'A zero-width interval from identical observed outcomes says nothing about unseen wording.', ''
    ]
    all_runs, comparisons = {}, {}
    for mode, suffix in modes.items():
        for i in conditions:
            key = f'{mode}-input{i}'
            parent = f'{key}-{suffix}'
            prefix = key + ('-web31-' if study == 'web31' else '-')
            groups = {g: [f'{prefix}{g}-{seed}' for seed in seeds] for g in (control, treatment)}
            for seed in seeds:
                for group in (control, treatment):
                    name = f'{prefix}{group}-{seed}'
                    all_runs[name] = archive(name, jobs)
                    assert all_runs[name]['weights'] != parents[parent]['weights']
            comparisons[key] = {}
            for panel in ('fixed', 'own'):
                outcomes = {}
                for a, b in ((treatment, control), (treatment, 'parent'), (control, 'parent')):
                    outcomes[a + '-' + b] = paired(groups[a], groups.get(b, [parent]*len(seeds)), panel)
                comparisons[key][panel] = outcomes
    assert len(all_runs) == len(set(jobs.values())) == len(jobs) == 36
    assert set(all_runs) == set(jobs)
    for panel, title in [('fixed','Prepared history, 32 pairs'), ('own','Own history, 24 pairs')]:
        text += [
            '### ' + title, '',
            f'| Input | {control.capitalize()} | {treatment.capitalize()} | Won / lost / tied per seed | '
            'Change, pp | 95% paired interval, pp |',
            '|---|---:|---:|---|---:|---:|'
        ]
        for key, panels in comparisons.items():
            info = panels[panel][treatment + '-' + control]
            a, b = [', '.join(str(s[k]) for s in info['seeds'])
                    for k in ('firstExact', 'secondExact')]
            outcomes = ' · '.join('/'.join(str(s[k]) for k in ('won','lost','tied'))
                                 for s in info['seeds'])
            low, high = info['intervalPP']
            text.append(f"| {key} | {b} | {a} | {outcomes} | {info['differencePP']:+.2f} | {low} to {high} |")
        text.append('')
    text.append(summarize(all_runs))
    save(folder / (study + '.json'), dict(archives=all_runs, comparisons=comparisons))
    write(folder / (study + '.md'), '\n'.join(text))


if __name__ == '__main__':
    compare(sys.argv[1])
