"""Rank matched conditions by the original, visible 32-pair outcome. No inference."""
from itertools import product
from importlib import import_module
from pathlib import Path
import json
import sys

here = Path(__file__).resolve().parent
sys.path.insert(0,str(here.parent/'references32'))
sys.path.insert(0,str(here.parent/'references31'))
from report import folder, read, save, write, archive, summarize, modes, seeds
from compare import paired

first = import_module('first-turn')
records = folder.parent/'references33'
ledger = here.parents[5]/'wireVM-webmeet/tests/lineage/simulation/references33'
labels = tuple(product(('follow','full'),('none','random','contrast')))
contrasts = [(('full',p),('follow',p)) for p in ('none','random','contrast')]
contrasts += [((a,p),(a,q)) for a in ('follow','full')
              for p,q in [('contrast','random'),('contrast','none'),('random','none')]]


def name(mode, history, projection, seed):
    source = 'references32' if projection == 'none' else 'references33'
    pieces = [mode,'input4',source,history]
    if projection != 'none':
        pieces.append(projection)
    return '-'.join([*pieces,str(seed)])


def title(key):
    return ' + '.join(key)


def fmt(items):
    return ', '.join(map(str,items))


def rank(order):
    return {k: 1 + sum(v > score for v in order.values()) for k,score in order.items()}


def main():
    jobs = read(records/'jobs.json')['predictions']
    assert len(jobs) == 24 and len(set(jobs.values())) == 12
    parent_jobs = read(folder.parent/'references32/jobs.json')['predictions']
    fixtures = {x['id']:x for x in map(json.loads,(folder/'fixtures.jsonl').read_bytes().splitlines())
                if x['condition'] == 'input4'}
    text = [
        '# Inspection supervision and argument training', '',
        '[Original protocol](../../../../../../wireVM-webmeet/tools/simulation/references33/) · '
        '[Cases](../../../cases/context/references31/) · [Matched parents](../references32/) · '
        '[Raw comparisons](report.json) · [Pworker jobs](jobs.json)', '',
        'All cells use input4. Follow teaches the edit twice. Full teaches the preceding inspection '
        'and the edit once each. None is that unprojected parent. Random and contrast add the '
        'original fit31 argument projection after training the parent. Each projection is refitted '
        'to its own parent on the original 846 verified rows. Contrast trains against the highest '
        'scoring conflicting object, random against a uniformly sampled conflicting object. '
        'No extra order features are active.', '',
        'The ranking uses the mean number of prepared pairs with both branches correct. Each triplet '
        'lists counts for seeds 731, 732 and 733. Prepared pairs provide the earlier exchange. '
        'Own requires the same policy to reproduce all earlier effects and responses too. '
        'Controls stay separate. Setup counts own-history branches with a correct preceding exchange.', ''
    ]
    raw, diagnostic, analyses = {}, {}, {}
    for mode in modes:
        groups = {k:[name(mode,*k,seed) for seed in seeds] for k in labels}
        for k,names in groups.items():
            history,projection = k
            for seed,file in zip(seeds,names,strict=True):
                projected = projection != 'none'
                run = raw[file] = archive(file,jobs if projected else parent_jobs)
                diagnostic[file] = first.analyze(file,fixtures)
                if projected:
                    model = read(ledger/history/f'{mode}-input4-{projection}-{seed}.json')
                    assert model['sha256'] == run['weights']
                    base = raw[name(mode,history,'none',seed)]
                    assert model['params']['source'] == base['weights']
                    run['projectionSeconds'] = read(ledger/history/f'{mode}-input4-{seed}.time.json')['seconds']
        def values(k,panel,key,family='history'):
            return [raw[f]['counts'][family][panel][key] for f in groups[k]]
        totals = {k:sum(values(k,'fixed','both')) for k in labels}
        ranks = rank(totals)
        order = sorted(labels,key=ranks.get)
        text += [
            '## ' + mode, '',
            '| Rank | Allocation + projection | Mean /32 | Prepared /32 | Setup /48 | Own /24 | Invariant /8 | Selection /8 |',
            '|---:|---|---:|---|---|---|---|---|'
        ]
        for k in order:
            row = [ranks[k],title(k),f'{totals[k]/len(seeds):.2f}',fmt(values(k,'fixed','both')),
                   fmt(values(k,'own','prefix')),fmt(values(k,'own','both')),
                   fmt(values(k,'fixed','both','invariant')),fmt(values(k,'fixed','both','selection'))]
            text.append('| ' + ' | '.join(map(str,row)) + ' |')
        contrasts_by_panel = {}
        for panel in ('fixed','own'):
            result = contrasts_by_panel[panel] = {}
            text += ['', '### ' + ('Prepared pairs' if panel == 'fixed' else 'Own-history pairs'), '',
                     '| First minus second | Won / lost / tied per seed | Change, pp | Paired interval, pp |',
                     '|---|---|---:|---:|']
            for a,b in contrasts:
                label = title(a) + ' minus ' + title(b)
                diff = result[label] = paired(groups[a],groups[b],panel)
                changes = ' · '.join('/'.join(str(t[k]) for k in ('won','lost','tied')) for t in diff['seeds'])
                lo,hi = diff['intervalPP']
                text.append(f"| {label} | {changes} | {diff['differencePP']:+.2f} | {lo} to {hi} |")
        analyses[mode] = dict(rank={title(k):ranks[k] for k in order},paired=contrasts_by_panel)
        text += ['', '### First tool on the initial request', '',
                 '| Allocation + projection | Inspection chosen /48 | Right inspection call /48 | Returned reply /48 | Inspection on count /16 | Inspection on select /16 |',
                 '|---|---|---|---|---|---|']
        for k in order:
            def counts(key, tool='tool.draw-inspect'):
                return fmt(diagnostic[f][tool][key] for f in groups[k])
            row = [title(k),counts('firstTool'),counts('callsExact'),counts('returned'),
                   counts('choseInspect','tool.draw-count'),counts('choseInspect','tool.draw-select')]
            text.append('| ' + ' | '.join(row) + ' |')
        text.append('')
    assert set(raw) == set(jobs) | set(parent_jobs)
    text += [
        '## What could flatter these results?', '',
        'These are visible development cases from a single author. Earlier results suggested '
        'the combined intervention. The 23 original paired training prefixes occur in both '
        'adaptation stages. A prepared exchange can conceal a failed first step in a real session. '
        'An improvement in inspection frequency may impair counting or selecting. The first-turn '
        'diagnostic includes the invariant control and never contributes extra credit. The '
        'descriptive 95% intervals use 4,000 matched resamples of seeds and whole pairs. The '
        'many comparisons and only three seeds do not support a general ranking of architectures.', '',
        'Per-run elapsed time is stored in report.json as ms for 272 policy turns. '
        'Projection seconds cover both projections fitted to that parent. Timings include '
        'contention with simultaneous jobs. They are not browser latency measurements.', '',
        summarize(raw).replace('](runs/','](../references31/runs/')
    ]
    save(records/'report.json',dict(archives=raw,first=diagnostic,comparisons=analyses))
    write(records/'README.md','\n'.join(text))


if __name__ == '__main__':
    main()
