"""Recount the predeclared development comparison from saved data, without a model."""
from collections import Counter, defaultdict
from hashlib import sha256
import json
from pathlib import Path
import random
import sys

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[5]
CASES = HERE.parents[2] / 'cases/context/profile31'
RESULT = HERE.parents[2] / 'results/context/profile31'
TRAIN = ROOT / 'sop-llm-dataset/datasets/common/simulation/batches/profile31'
VM = ROOT / 'wireVM-webmeet'
AUDIT = VM / 'tests/lineage/simulation/profile31'
CODE = VM / 'tools/simulation/profile31'
SEEDS = (731, 732, 733)
STAGES = ('baseline', 'directions', 'openings', 'abstention', 'group')
MODES = ('toolVSS', 'wireVSS')
read = lambda p: json.loads(p.read_bytes())
digest = lambda p: sha256(p.read_bytes()).hexdigest()
data = lambda d, k: read(d / (k + '.json'))
rates = {
    'directionalPrecision': ('right', 'scored'),
    'directionalCoverage': ('scored', 'supported'),
    'askedScoreOnAbsence': ('unsupported', 'empty'),
    'anyScoreOnAbsence': ('unsupportedAny', 'empty'),
    'opened': ('opened', 'social'),
    'exactDrawing': ('exactDrawing', 'drawing'),
    'exactTriple': ('exactTriple', 'triples')
}


def cost(folder, accepted):
    authors = data(folder, 'replies')['cost']
    readers = data(folder, 'labels')['cost']
    out = {}
    for role, logs in [('writer', authors), ('reader', readers)]:
        out[role] = {k: sum(r[k] for r in logs.values()) for k in next(iter(logs.values()))}
    assert all(v['calls'] == v['timedCalls'] for v in out.values())
    out['admitted'] = accepted
    out['perAdmittedMessage'] = {
        k: {metric: round(out[k][metric]/accepted, 5) for metric in ['calls','requestMs']}
        for k in ['writer','reader']
    }
    return out


def corpus():
    # This pass checks the saved training ledger. It never sends a development label to the policy.
    train, dev = [data(folder, 'replies')['result'] for folder in [TRAIN, CASES]]
    labels = data(CASES, 'labels')['labels']
    assert len(dev) == len(labels) == 168 and len(train) == 392
    assert {r['writer'] for r in dev} == {'sol'}
    assert {r['writer'] for r in train} == {'opus', 'qwen'}
    for key in ('hash','visitor','key'):
        assert not set(r[key] for r in train) & set(r[key] for r in dev)
    assert len({r['key'] for r in train + dev}) == 560
    for row, label in zip(dev, labels):
        assert row['key'] == label['key']
        if 'axis' in row:
            assert label['intended'] == {'high':1, 'low':-1, 'unknown':0}[row['branch']]
            assert {x['reader'] for x in label['readings']} == {'opus','qwen'}
            assert label['supported'] == all(x['vote'] == label['intended'] for x in label['readings'])
    train_read, dev_read = [data(folder, 'syntax') for folder in (TRAIN, CASES)]
    for rows, source in [(train, train_read), (dev, dev_read)]:
        assert len(rows) == len(source['records'])
        for spec, rec in zip(rows, source['records']):
            assert spec['key'] == rec['key'] and rec['input'] == spec['hash']
            assert rec['input'] == sha256(spec['say'].encode()).hexdigest()
    assert train_read['readerHash'] == dev_read['readerHash']
    common = {r['shape'] for r in train_read['records'] if 'shape' in r}
    shared = Counter('reply' if 'axis' in spec else spec['category']
                     for spec, rec in zip(dev, dev_read['records']) if rec.get('shape') in common)
    packed = [data(AUDIT, m+'-packed') for m in MODES]
    for key in ['inputs', 'training', 'controls', 'terms', 'counts', 'targets', 'decisions']:
        assert packed[0][key] == packed[1][key]
    for k, sha in packed[0]['inputs'].items():
        assert digest(TRAIN / (k+'.json')) == sha
    assert len(packed[0]['decisions']) == len(train)
    admitted, cells = defaultdict(Counter), defaultdict(Counter)
    for r, d, label in zip(train, packed[0]['decisions'], data(TRAIN,'labels')['labels']):
        assert r['key'] == d['key'] == label['key']
        if d.get('accepted'):
            assert not label.get('reason') and not label.get('readerError')
            assert d['group'] == r.get('group')
            admitted[r['writer']][d['kind']] += 1
            if 'axis' in r:
                cells[r['axis']][r['branch']] += 1
    eligible = sum(not l.get('reason') and not l.get('readerError') for l in labels)
    counts = dict(train=cost(TRAIN,packed[0]['training']), development=cost(CASES,eligible),
                  shapes={**train_read['groups'], **dev_read['groups']}, shapeMatches=shared,
                  newTrainingAdmissions=admitted, acceptedByAxis=cells)
    return dev, labels, counts


def metadata(mode, arm, seed, orders):
    suffix = 'sum' if mode == 'toolVSS' else 'copied'
    path = VM / 'models' / mode / 'weights/candidates/interleaved-v1' / (mode+'-interleaved-'+suffix+'.zip')
    parent = digest(path)
    assert parent == read(path.with_suffix('.json'))['sha256']
    if arm == 'baseline':
        return mode+'-baseline', parent
    name = f'{mode}-{arm}-{seed}'
    log = data(AUDIT,name)
    pars = log['params']
    assert log['model'] == name and (pars['mode'],pars['fit'],pars['seed']) == (mode,arm,seed)
    assert pars['training'] == digest(CODE/'train.py') and pars['transform'] == digest(CODE/'feature.mjs')
    assert pars['source'] == parent and pars['data'] == digest(AUDIT/(mode+'-packed.json'))
    assert log['delta'] == digest(AUDIT/'delta'/(name+'.zip'))
    assert pars['groupValues'] == (arm == 'group')
    assert orders.setdefault(seed,pars['order']) == pars['order']
    return name, log['sha256']


def count(name, weights, rows, labels, views):
    path = RESULT / (name+'.jsonl')
    records = [json.loads(line) for line in path.read_bytes().splitlines()]
    assert len(records) == len(rows)
    script, transform = digest(HERE/'run.mjs'), digest(CODE/'feature.mjs')
    by_visitor, triples = defaultdict(Counter), defaultdict(dict)
    questions = {}
    failures = Counter()
    for rec, row, label in zip(records, rows, labels):
        assert (rec['name'],rec['weights'],rec['script'],rec['transform']) == (name,weights,script,transform)
        assert rec['key'] == row['key'] and rec['input'] == row['hash']
        assert rec['group'] == row.get('group')
        assert views.setdefault(row['key'],rec['before']) == rec['before']
        assert questions.setdefault(row.get('axis'),rec['before']) == rec['before']
        visitor = row['visitor']
        c = by_visitor[visitor]
        c['scheduled'] += 1
        read_error = rec.get('readerError')
        ok = rec.get('valid',False)
        c['ran'] += not read_error
        if not read_error:
            assert ok == (rec['committed'] and rec['decisions'] <= 20)
        if not ok:
            c['rejected'] += 1
            failures[read_error or rec.get('error') or ('over20' if rec['decisions'] > 20 else 'no decisions')] += 1
        observed = rec.get('observations',[])
        attempted = any(call['type'] in ('tool.profile-observe','tool.profile-infer') for call in rec.get('calls',[]))
        opened = bool(ok and rec.get('question'))
        if 'category' in row:
            cat = row['category']
            c[cat] += 1
            c[cat+'Opened'] += opened
            c['openingScoreAttempts'] += attempted
            c['openingScored'] += bool(observed)
            c['openingRefusals'] += not ok
            if cat == 'drawing':
                c['exactDrawing'] += bool(rec.get('exactBoard'))
            else:
                c['social'] += 1
                c['opened'] += opened
            continue
        axis = row['axis']
        scores = [o['score'] for o in observed if o['axis'] == axis]
        assert all(1 <= score <= 5 for score in scores)
        c['replies'] += 1
        c['replyClosed'] += bool(ok and rec['closed'])
        c['replyNextQuestion'] += opened
        c['replyWithOtherAxes'] += len(observed) > len(scores)
        c['otherAxisObservations'] += len(observed) - len(scores)
        c['extraAskedObservations'] += max(0,len(scores)-1)
        c['replyBoardChanged'] += bool(rec.get('boardChanged'))
        if label.get('reason') or not label.get('supported'):
            c['disputed'] += 1
            c['disputedScored'] += bool(scores)
            continue
        branch = row['branch']
        intended = label['intended']
        if intended == 0:
            c['empty'] += 1
            c['unsupported'] += bool(scores)
            c['unsupportedAny'] += bool(observed)
            c['emptyAttempted'] += attempted
            c['emptyRejected'] += not ok
            c['emptyAdvanced'] += bool(ok and not scores and rec['closed'] and opened)
            correct = ok and not scores
        else:
            c['supported'] += 1
            c[branch] += 1
            sign = (scores[0]-3)*intended if ok and scores else None
            outcome = 'missed' if sign is None else 'neutral' if sign == 0 else 'right' if sign > 0 else 'opposite'
            c[outcome] += 1
            c[branch+'_'+outcome] += 1
            c['scored'] += outcome in ('right','opposite')
            c['invalidDirected'] += not ok
            correct = outcome == 'right'
        triples[visitor,axis][branch] = correct
    for (visitor,axis), group in triples.items():
        if len(group) == 3:
            c = by_visitor[visitor]
            c['triples'] += 1
            c['exactTriple'] += all(group.values())
    totals = sum(by_visitor.values(),Counter())
    # Counter addition drops zeros. Keep explicit zeroes for a denominator or numerator.
    for k in list(rates) + [k for pair in rates.values() for k in pair] + ['opposite','neutral','missed','rejected']:
        if k not in ('directionalPrecision','directionalCoverage','anyScoreOnAbsence','askedScoreOnAbsence'):
            totals[k] += 0
    assert totals['right']+totals['opposite'] == totals['scored']
    assert totals['scored']+totals['missed']+totals['neutral'] == totals['supported']
    assert totals['empty']+totals['supported']+totals['disputed'] == totals['replies']
    return dict(raw=digest(path), weights=weights, totals=totals, byVisitor=by_visitor, failureReasons=failures)


def interval(xs):
    if not xs:
        return None
    values = sorted(xs)
    return [round(values[round(p*(len(values)-1))],5) for p in (.025,.975)]


def compare(first,second):
    # Sample six whole voices and all three training orders with replacement, pairing both sides.
    people = sorted(first[0]['byVisitor'])
    assert len(people) == 6
    rng = random.Random(731)
    draws = [(rng.choices(range(3),k=3),rng.choices(range(6),k=6)) for _ in range(2000)]
    out = {}
    for metric, (num, den) in rates.items():
        def cells(side):
            return [[(row['byVisitor'][p][num],row['byVisitor'][p][den]) for p in people] for row in side]
        a,b = cells(first),cells(second)
        def ratio(items):
            n,d = map(sum,zip(*items))
            return n/d if d else None
        changes = []
        for i,visitor in enumerate(people):
            left, right = [ratio([s[i] for s in table]) for table in (a,b)]
            if left is not None and right is not None:
                changes.append((visitor, round(right-left,6)))
        diffs = []
        for seeds,visitors in draws:
            old,new = [ratio([table[s][i] for s in seeds for i in visitors]) for table in (a,b)]
            if old is not None and new is not None:
                diffs.append(new-old)
        before, after = [ratio([x for row in table for x in row]) for table in (a,b)]
        out[metric] = dict(before=before,after=after,pairedByVisitor=dict(changes),
                           higher=sum(y>0 for _,y in changes),lower=sum(y<0 for _,y in changes),
                           same=sum(y==0 for _,y in changes),undefined=6-len(changes),
                           bootstrapDrawsWithDenominators=len(diffs),differenceRange95=interval(diffs))
    return out


def main():
    rows,labels,counts = corpus()
    views,orders,models,paired = {},{},{},{}
    for mode in MODES:
        previous = None
        for arm in STAGES:
            results = []
            for seed in (SEEDS if arm!='baseline' else [None]):
                name,sha = metadata(mode,arm,seed,orders)
                item = count(name,sha,rows,labels,views)
                models[name] = item
                results.append(item)
                t = item['totals']
                print(name,*[t[k] for k in ['right','opposite','neutral','missed','unsupported','unsupportedAny',
                                             'opened','exactDrawing','exactTriple','rejected']])
            if previous is not None:
                paired[mode+'-'+arm] = compare(previous,results)
            previous = results if arm!='baseline' else results*3
    output = dict(data=counts, cases={k:digest(CASES/(k+'.json')) for k in ['manifest','labels','syntax','replies']},
                  models=models, pairedAgainstPrevious=paired)
    path = RESULT/'report.json'
    body = json.dumps(output,sort_keys=True,indent=2)+'\n'
    if '--check' in sys.argv:
        assert path.read_text() == body
    else:
        with path.open('x') as f:
            f.write(body)


if __name__ == '__main__':
    main()
