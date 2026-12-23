"""Training-only audit of active input4 placement supervision. No model or reader."""
import gzip
from collections import Counter, defaultdict
from hashlib import sha256
import json
from pathlib import Path
import runpy
import sys
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[6]
WIRE = ROOT / 'wireVM-webmeet'
RUNS = WIRE / 'runs'
LOG = WIRE / 'tests/lineage/simulation'
PINS = {
    'blend86': '919eae928db8458a9fb69a3babed7e6396d143c3b5c7f9bc1136b65fa2b05a46',
    'paths100': 'e259f1af85b746c7ffa40ec65c58d63a3eb83cd7e6b303625661a4cb72fbc536',
    'repair112': '217927c4f22ba67781259da372d7c3aa8d3da9a558811240bd052d5d6e1afc08'
}
SOURCES = {}


def check(path, wanted=None):
    name = str(path.relative_to(ROOT))
    if name not in SOURCES:
        h = sha256()
        with path.open('rb') as f:
            for chunk in iter(lambda: f.read(1024 * 1024), b''):
                h.update(chunk)
        SOURCES[name] = h.hexdigest()
    if wanted is not None:
        assert SOURCES[name] == wanted, name
    return path


def read(path, wanted=None):
    return json.loads(check(path, wanted).read_bytes())


def line(record):
    return (json.dumps(record, sort_keys=True, separators=(',', ':')) + '\n').encode()


def collect(e, graph, calls, trace, row, key, tags, weight):
    ctx = trace.get('context', trace)
    assert ctx['condition'] == 'input4'
    assert graph.memory[row] == ctx['world']
    board, focus = e['board'](graph)
    e['annotate'](graph, calls, focus)
    syntax = e['syntax'](graph, ctx)
    syntax.pop('inventory')
    ops = [c['op'] for c in calls]
    visible = [c['op'] for c in calls if c['keep']]
    edits = [op for op in visible if op != 'find']
    for i, c in enumerate(calls):
        if c['op'] != 'place':
            continue
        t, a, r = (c['args'][k] for k in ('target', 'anchor', 'relation'))
        assert graph.kind(t) == graph.kind(a) == 'draw.node'
        assert graph.kind(r) == 'vm.value'
        owners = {}
        for role, ptr in [('target', t), ('anchor', a)]:
            prior = [x['op'] for x in calls[:i] if x['at'] <= ptr < x['end']]
            owners[role] = prior[0] if len(prior) == 1 else graph.scope(ptr)
        same_target = [x['op'] for x in calls[:i] if x['args'].get('target') == t]
        mode = 'created' if owners['target'] in ('node', 'shape', 'copy') else (
            'renamed' if 'rename' in same_target else 'existing' if graph.scope(t) == 'world' else 'unknown')
        yield dict(source=key, row=row, stages=tags, id=trace.get('id'), parent=trace.get('parent'),
                   writer=trace.get('writer'), active=c['keep'], weight=weight, position=i + 1,
                   calls=ops, visible=visible, excludingFind=edits, previousOnTarget=same_target,
                   targetMode=mode, targets=c['targets'], owners=owners, distinct=t != a,
                   direction=graph.constant(r), relationScope=graph.scope(r), result=c['receipt'],
                   context=dict(historyWires=ctx['history'], speakers=ctx['turns']),
                   board=board, syntax=syntax)


def count(rows, field):
    return dict(Counter(field(x) for x in rows))


def breakdown(rows):
    active = [r for r in rows if r['active']]
    vertical = [r for r in active if r['direction'] in ('above', 'below', 'up', 'down')]
    def split(items):
        return dict(calls=len(items), rows=len({(r['source'], r['row']) for r in items}),
                    parents=len({r['parent'] for r in items if r['parent']}),
                    unknownParent=sum(not r['parent'] for r in items),
                    weight=sum(r['weight'] for r in items), direction=count(items, lambda r: r['direction']),
                    outcome=count(items, lambda r: r['result']), target=count(items, lambda r: r['targetMode']),
                    scope=count(items, lambda r: r['owners']['target'] + '/' + r['owners']['anchor']),
                    priorAssistant=sum('assistant' in r['context']['speakers'] for r in items),
                    withEdges=sum(r['board']['edges'] > 0 for r in items),
                    multipleNonFind=sum(len(r['excludingFind']) > 1 for r in items),
                    withArrow=sum('arrow' in r['excludingFind'] for r in items),
                    withNode=sum('node' in r['excludingFind'] for r in items),
                    source=count(items, lambda r: r['source']),
                    syntax=count(items, lambda r: r['syntax']['frame']),
                    prefix=count(items, lambda r: ' '.join(r['calls'][:r['position'] - 1]) or 'first'),
                    programs=count(items, lambda r: ' '.join(r['excludingFind'])))
    return dict(masked=len(rows)-len(active), distinct=sum(r['distinct'] for r in active),
                all=split(active), vertical=split(vertical))


def main(destination):
    destination.mkdir(parents=True, exist_ok=False)
    check(Path(__file__).resolve())
    codec = WIRE / 'tools/simulation/effects92/inspect.py'
    check(codec, '908f5ac243e700d2a46ed678e50893092dab4408376d71353bf286409f832ad3')
    e = runpy.run_path(str(check(WIRE/'tools/simulation/factors94/evidence.py',
        'f41593abc5712e32e434ad8aea16c67ff950142ef5d7d7ad99c6c6bf0b9b3648')))
    arrays, Graph, programs = e['arrays'], e['Graph'], e['programs']
    arr = e['codec']['array_view']
    classes = read(LOG/'coverage/classes.json', '84566acf36d88cb3310f0a6ff8cef0d7f8cffa335df11e171ba03188b21732ab')
    product = read(LOG/'product38/menu.json', 'dcf9aa0f163d46946437f9138a52f52a9597503284c7c88c41b9e48401b79ec6')
    condition = 'tool.draw-place'
    menu_item = next(o for o in product['operations'] if o['op'] == condition)
    specs, sources, archive = {}, {}, {}
    used = defaultdict(list)
    for name, pin in PINS.items():
        schedule = read(LOG/name/'schedule.json', pin)
        assert schedule['stage'] == name
        check(LOG/'product38/menu.json', schedule['menu'])
        info = read(LOG/name/'audit.json')
        assert info['rows'] == schedule['rows'] == sum(v['rows'] for v in schedule['sources'].values())
        specs[name] = schedule
        archive[name] = info['archives']['wireVSS']
        for key, entry in schedule['sources'].items():
            if not entry['rows']:
                continue
            fields = {k: entry.get(k) for k in ('rows', 'trace', 'packed', 'weights', 'weightFile', 'metadata')}
            assert sources.setdefault(key, fields) == fields
            used[key].append(name)
    placements, coverage = [], {}
    for number, (key, entry) in enumerate(sources.items()):
        path = RUNS / key
        meta = read(path/'input4.json', entry['metadata'])
        log = check(path/'input4.jsonl', entry['trace'])
        assert meta['trace'] == entry['trace'] and meta['rows'] == entry['rows']
        packed = check(path/'input4.npz', entry['packed'])
        menu = meta['menu']
        assert menu['dataset'] == classes['dataset']
        op = menu['ops'].index(condition)
        assert op == menu_item['index']
        assert menu['constants'] == len(product['constants'])
        assert menu['slots'][op] == [s['key'] for s in menu_item['slots']]
        for j, slot in enumerate(menu_item['slots']):
            assert [t for t, yes in zip(classes['classes'], menu['domain'][op][j]) if yes] == slot['types']
        with ZipFile(packed) as z:
            dev = arr(z, 'dev', '|b1')
            assert len(dev) == entry['rows'] and not any(dev)
            gold = arr(z, 'gold', '<i4', 7)
            indices = [gold[j] for j in range(0, len(gold), 7) if gold[j+2] == op]
            assert sum(x == 0 for x in gold[2::7]) == entry['rows']
            del dev, gold
        coverage[key] = dict(stages=used[key], rows=entry['rows'], labels=len(indices),
                             packedPinned=entry['packed'] is not None, metadataPinned=entry['metadata'] is not None)
        if indices:
            g = Graph(arrays(packed), classes['classes'], product['constants'])
            selected = set(indices)
            weights = None
            if entry['weights']:
                weights = memoryview(check(LOG/entry['weightFile'], entry['weights']).read_bytes()).cast('f')
                assert len(weights) == entry['rows']
            seen = []
            with log.open('rb') as f:
                for (row, calls), record in zip(programs(g, menu), f, strict=True):
                    if row in selected:
                        w = float(weights[row]) if weights is not None else 1.0
                        assert w > 0
                        for item in collect(e, g, calls, json.loads(record), row, key, used[key], w):
                            placements.append(item)
                            seen.append(row)
            assert indices == seen, key
            del g
        if number % 25 == 0:
            print(number + 1, len(sources), len(placements), flush=True)
    stats = {}
    for name, spec in specs.items():
        selected = [p for p in placements if name in p['stages']]
        result = breakdown(selected)
        assert result['all']['calls'] == spec['operations'][condition]
        stats[name] = dict(rows=spec['rows'], schedule=PINS[name], model=archive[name], **result)
        print(name, result['all']['calls'], result['vertical']['calls'], result['vertical']['target'], flush=True)
    raw = gzip.compress(b''.join(line(x) for x in placements), mtime=0)
    with (destination/'placements.jsonl.gz').open('xb') as f:
        f.write(raw)
    register = dict(scope='train-only', sourceFiles=SOURCES, coverage=coverage,
                    weights='per active label before repeated epochs', placements=sha256(raw).hexdigest(),
                    contract=menu_item, stages=stats)
    with (destination/'inventory.json').open('xb') as f:
        f.write((json.dumps(register, sort_keys=True, indent=2)+'\n').encode())


if __name__ == '__main__':
    main(Path(sys.argv[1]))
