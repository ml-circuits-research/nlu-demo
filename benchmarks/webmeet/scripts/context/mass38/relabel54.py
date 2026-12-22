"""Recount existing short drawing decisions, paired across weights and tool versions."""
import hashlib
import json
from urllib.parse import unquote
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3] / 'results/context'
DEST = ROOT / 'mass38/strict54'
SHARED = ('condition', 'script', 'casesSha256', 'fixtureSha256', 'deltaSha256',
          'cache', 'id', 'group', 'syntax', 'before')
VERSIONS = dict(strict='d5cc1654e9c12e030cd5a6cbd858eab6196125b0',
                tolerant='e14cdb72eba535f0d08c5ef6b93f73cd3e8fd998')


def label_diagnostic(rows, cases):
    # Case labels only enter this offline diagnostic. A complete lookup can still bind
    # the wrong object, and an exact result can be reached without a literal lookup.
    by_kind = {}
    for row in rows:
        case = cases[row['id']]
        labels = set()
        for goal in case['expected']:
            labels.add(goal['target'].casefold())
            if goal['op'] == 'connect':
                labels.add(goal['value'].casefold())
        queries = {unquote(call['args']['query'][8:].replace('_', '%')).casefold()
                   for call in row['calls'] if call['type'] == 'tool.draw-find'
                   and call['args'].get('query', '').startswith('literal.')}
        kind = ('one' if len(labels) == 1 else 'several') + (
            '-multiword' if any(' ' in label for label in labels) else '-singleWord')
        sample = by_kind.setdefault(kind, dict(n=0, full=0, fullExact=0, otherExact=0))
        sample['n'] += 1
        complete = labels <= queries
        sample['full'] += int(complete)
        sample['fullExact' if complete else 'otherExact'] += int(row['pass'])
    return by_kind


def summarize(rows):
    return dict(n=len(rows), exact=sum(r['pass'] for r in rows),
                invoked=sum(r['invoked'] for r in rows),
                find=sum(any(c['type'] == 'tool.draw-find' for c in r['calls']) for r in rows),
                changedWithoutPass=sum(not r['pass'] and r.get('after', r['before']) != r['before']
                                       for r in rows),
                profileChanged=sum(bool(r.get('profileChanged')) for r in rows),
                pending=sum(bool(r.get('pending')) for r in rows))


def paired(a, b):
    both = a & b
    return dict(both=len(both), gained=len(b - a), lost=len(a - b),
                gainedIds=sorted(b - a), lostIds=sorted(a - b))


def main():
    source = (ROOT.parent.parent / 'cases/context/clutter/requests.jsonl').read_bytes()
    cases = {c['id']: c for c in map(json.loads, source.splitlines())}
    reference = None
    result = dict(toolVersions=VERSIONS, profiles={})
    for mode in ('toolVSS', 'wireVSS'):
        panels, scores, pairs = {}, {}, {}
        for stage in ('lookup', 'relabel54'):
            weights = None
            for version in VERSIONS:
                name = stage + '-' + version
                file = DEST / f'{mode}-{name}.jsonl'
                if name == 'relabel54-tolerant':
                    file = ROOT / f'stories35/controls/{mode}-mass38-{stage}-731/diagram.jsonl'
                data = file.read_bytes()
                rows = list(map(json.loads, data.splitlines()))
                assert len(rows) == len({r['id'] for r in rows}) == 300
                assert rows[0]['casesSha256'] == hashlib.sha256(source).hexdigest()
                weights = weights or rows[0]['weights']
                assert all(r['mode'] == mode and r['weights'] == weights for r in rows)
                identity = [tuple(row[key] for key in SHARED) for row in rows]
                if reference is None:
                    reference = identity
                assert identity == reference
                scores[name] = {r['id'] for r in rows if r['pass']}
                groups = sorted({r['group'] for r in rows})
                panels[name] = dict(file=str(file.relative_to(ROOT)), weights=weights,
                                    sha256=hashlib.sha256(data).hexdigest(), total=summarize(rows),
                                    lookupLabels=label_diagnostic(rows, cases),
                                    groups={g: summarize([r for r in rows if r['group'] == g]) for g in groups})
                print(mode, name, panels[name]['total'])
            pairs['tools-' + stage] = paired(scores[stage + '-strict'], scores[stage + '-tolerant'])
        for version in VERSIONS:
            pairs['weights-' + version] = paired(scores['lookup-' + version], scores['relabel54-' + version])
        result['profiles'][mode] = dict(panels=panels, changes=pairs)
    text = json.dumps(result, indent=2) + '\n'
    out = DEST / 'summary.json'
    if out.exists():
        assert out.read_text() == text
    else:
        with out.open('x') as dest:
            dest.write(text)


if __name__ == '__main__':
    main()
