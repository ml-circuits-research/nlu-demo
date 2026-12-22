"""Describe already logged policy calls. Read no sealed material and never invoke the policy."""
import argparse
from collections import Counter
import gzip
from hashlib import sha256
import json
from pathlib import Path

BASE = Path(__file__).resolve().parents[3]
CASES = BASE / 'cases/context'
RESULTS = BASE / 'results/context'
OUT = RESULTS / 'mass38'
TARGETS = CASES / 'clutter/requests.jsonl'
ORIGINAL = CASES / 'invariance35'
SOURCES = {
    TARGETS: '9ca48d7ce1d48db94ae1842e7f5c8cf251303af142f4ee91dd75ec79e8b4be40',
    ORIGINAL / 'goals.jsonl.gz': '99efeb4d570faf96290f762bcb5bdd7fa15de45cc8d69e563a1047729eee761b',
    ORIGINAL / 'inputs.jsonl.gz': '2ff6634da6ce07fcdc6a6483fc3591f795dee0ade4c77da1867902bfe8da9339',
    BASE / 'scripts/context/clutter-check.mjs': '38f471d0ca131db4e45b3c03fba39d973afbbbd0a834241a07220556c158e0b2'
}
FIND = 'tool.draw-find'
VALUE_SLOT = {'tool.draw-set': 'value', 'tool.draw-scale': 'direction', 'tool.draw-rename': 'name'}


def digest(raw):
    return sha256(raw).hexdigest()


def json_bytes(row):
    return json.dumps(row, ensure_ascii=False, separators=(',', ':')).encode()


def read(path):
    with (gzip.open(path, 'rt') if path.suffix == '.gz' else path.open()) as source:
        return [json.loads(line) for line in source]


def save(path, raw):
    if path.exists():
        assert path.read_bytes() == raw, f'Different existing report at {path}'
    else:
        with path.open('xb') as target:
            target.write(raw)


def frozen():
    for path, pinned in SOURCES.items():
        assert digest(path.read_bytes()) == pinned, path
    goals = [q for q in read(ORIGINAL / 'goals.jsonl.gz') if q['arm'] == 'original']
    inputs = [q for q in read(ORIGINAL / 'inputs.jsonl.gz') if q['arm'] == 'original']
    cases = read(TARGETS)
    assert len(goals) == len(inputs) == len(cases) == len({q['id'] for q in cases}) == 300
    panel = {}
    for goal, start, case in zip(goals, inputs, cases, strict=True):
        assert goal['id'] == start['id'] == case['id'] and goal['error'] is None
        assert goal['expected'] == case['expected'] and goal['group'] == case['group']
        assert start['say'] == case['say']
        objects = start['scene']['objects']
        labels = {o['id']:o['label'] for o in objects}
        assert list(labels.values()) == case['labels']
        assert {o['colour'] for o in objects} == {'grey'}
        # The pinned fixture checker certifies that the literal labels are present.
        # No assignment of a linguistic reference category from the message here.
        for call, effect in zip(goal['calls'], goal['expected'], strict=True):
            args = call['args']
            if effect['op'] == 'connect':
                assert labels[args['from']] == effect['target'] and labels[args['to']] == effect['value']
            else:
                assert labels[args['target']] == effect['target']
        panel[case['id']] = dict(group=goal['group'], labels=labels, expected=goal['calls'],
                                before=digest(json_bytes(start['scene'])), syntax=digest(start['syntax'].encode()))
    return panel


def label_text(wire):
    """Invert the typed literal handle encoding. No request text enters this function."""
    if not wire or not wire.startswith('literal.'):
        return None
    parts = wire.removeprefix('literal.').split('_')
    b = bytearray(parts[0].encode('ascii'))
    for p in parts[1:]:
        b.append(int(p[:2], 16))
        b.extend(p[2:].encode('ascii'))
    return b.decode()


def literal_match(name, lookup):
    value = label_text(lookup)
    if value is not None:
        if value.casefold() == name.casefold():
            return 'full'
        if value.casefold() in name.casefold().split():
            return 'oneWord'
    return 'other'


def lookup_outcome(label, preceding):
    matches = [literal_match(label, c['args'].get('query')) for c in preceding]
    return next((k for k in ('full','oneWord','other') if k in matches), 'noLookup')


def compare(expected, actual, preceding, labels):
    want = expected['args']
    args = actual['args'] if actual else {}
    roles = {}
    for key in (('from','to') if 'from' in want else ('target',)):
        label = labels[want[key]]
        roles[key] = dict(label=label, got=labels.get(args.get(key)), words=len(label.split()),
                          right=args.get(key) == want[key], lookup=lookup_outcome(label, preceding))
    slot = VALUE_SLOT.get(expected['type'])
    tool = bool(actual and actual['type'] == expected['type'])
    op = tool and args.get('property') == want.get('property')
    nodes = all(r['right'] for r in roles.values())
    val = args.get(slot) == want[slot] if slot else None
    return dict(issued=actual is not None, tool=tool, operation=op, nodes=nodes, value=val,
                operationAndNodes=op and nodes, operationAndValue=op and val if slot else None,
                exact=actual == expected, roles=roles, precedingFind=len(preceding))


def diagnose(record, ref):
    calls = record['calls']
    expected = ref['expected']
    pos = 0
    steps = []
    for want in expected:
        start = pos
        while pos < len(calls) and calls[pos]['type'] == FIND:
            pos += 1
        got = calls[pos] if pos < len(calls) else None
        steps.append(dict(index=pos if got else None, **compare(want, got, calls[start:pos], ref['labels'])))
        pos += int(got is not None)
    exact = len(calls) == len(expected) and calls == expected
    return dict(id=record['id'], group=ref['group'], mode=record['mode'], invoked=record['invoked'],
                accepted=record['accepted'], error=record['error'], officialPass=record['pass'],
                expected=expected, actual=calls, steps=steps, firstRawExact=bool(calls and calls[0] == expected[0]),
                rawAllExact=exact, remaining=len(calls)-pos, lookups=sum(c['type']==FIND for c in calls))


def steps_summary(items):
    return dict(n=len(items), **{k:sum(bool(d[k]) for d in items)
                for k in ('issued','tool','operation','nodes','operationAndNodes','exact')},
                valueDenominator=sum(d['value'] is not None for d in items),
                value=sum(bool(d['value']) for d in items),
                operationAndValue=sum(bool(d['operationAndValue']) for d in items))


def role_summary(roles):
    summary = {'n':len(roles), 'right':sum(r['right'] for r in roles)}
    for name, multi in [('multiword',True),('oneWordName',False)]:
        subset = [r for r in roles if (r['words'] > 1) == multi]
        lookups = Counter(r['lookup'] for r in subset)
        summary[name] = dict(n=len(subset), right=sum(r['right'] for r in subset),
                             lookup={k:lookups[k] for k in ('full','oneWord','other','noLookup')})
    return summary


def summarize(rows):
    pairs = [r for r in rows if r['group'] == 'pair']
    singles = [r for r in rows if len(r['steps']) == 1 and r['group'] != 'connect']
    arrows = [r for r in rows if r['group'] == 'connect']
    assert (len(singles),len(arrows),len(pairs)) == (200,50,50)
    roles = [role for r in rows for step in r['steps'] for role in step['roles'].values()]
    assert len(roles) == 411 and sum(r['words'] > 1 for r in roles) == 148
    known = [r['steps'][0]['roles']['target'] for r in singles]
    after_first = [r for r in pairs if r['steps'][0]['exact']]
    return dict(n=len(rows), invoked=sum(r['invoked'] for r in rows),
        officialPass=sum(r['officialPass'] for r in rows), accepted=sum(r['accepted'] for r in rows),
        rawAllExact=sum(r['rawAllExact'] for r in rows),
        lookupCalls=sum(r['lookups'] for r in rows),
        leadingLookupRequests=sum(r['steps'][0]['precedingFind'] > 0 for r in rows),
        labelPresent=role_summary(roles), byColour=None, byPosition=None,
        singleTarget=role_summary(known), singles=steps_summary([r['steps'][0] for r in singles]),
        arrows=steps_summary([r['steps'][0] for r in arrows]),
        pairs=dict(n=len(pairs), officialPass=sum(r['officialPass'] for r in pairs),
                   firstRawExact=sum(r['firstRawExact'] for r in pairs),
                   first=steps_summary([r['steps'][0] for r in pairs]),
                   second=steps_summary([r['steps'][1] for r in pairs]),
                   secondGivenFirstExact=steps_summary([r['steps'][1] for r in after_first]),
                   reversedRawExact=sum(r['actual'] == r['expected'][::-1] for r in pairs),
                   bothActionsExact=sum(all(t['exact'] for t in r['steps']) for r in pairs),
                   extraCalls=sum(bool(r['remaining']) for r in pairs)))


def report(stage, panel):
    source = {str(k.relative_to(BASE)):v for k,v in SOURCES.items()}
    data = []
    stats = {}
    for mode in ('toolVSS','wireVSS'):
        name = f'{mode}-mass38-{stage}-731'
        path = RESULTS/'stories35/controls'/name/'diagram.jsonl'
        source[str(path.relative_to(BASE))] = digest(path.read_bytes())
        original = read(path)
        assert len(original) == len(panel) and {r['id'] for r in original} == panel.keys()
        assert len({r['weights'] for r in original}) == 1
        detail = []
        for r in original:
            ref = panel[r['id']]
            assert r['mode'] == mode and r['condition'] == 'input4'
            assert r['casesSha256'] == SOURCES[TARGETS]
            assert all(r[k] == ref[k] for k in ('before','syntax','group'))
            detail.append(diagnose(r,ref))
        data.extend(detail)
        stats[mode] = dict(key=name, weights=original[0]['weights'], **summarize(detail))
    raw = gzip.compress(b''.join(json_bytes(r)+b'\n' for r in data),mtime=0)
    save(OUT/f'short-{stage}.jsonl.gz',raw)
    result = dict(stage=stage, sources=source, diagnosticSha256=digest(raw), models=stats)
    save(OUT/f'short-{stage}.json',(json.dumps(result,indent=2)+'\n').encode())
    for mode, summary in stats.items():
        pair = summary['pairs']
        second = pair['second']
        print(stage,mode,'board',summary['officialPass'],'roles',summary['labelPresent']['right'],
              'single',summary['singleTarget']['right'],'multi',summary['labelPresent']['multiword']['lookup'],
              'pair',pair['officialPass'],'first',pair['first']['exact'],'second',second)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('stages', nargs='+', choices=['joint','query','pairs','arrows','names'])
    options = parser.parse_args()
    panel = frozen()
    for stage in options.stages:
        report(stage, panel)
