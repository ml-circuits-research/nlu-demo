"""Offline association between actual profile37 supervision and development outcomes."""
from collections import Counter, defaultdict
from hashlib import sha256
from math import sqrt
from statistics import mean
import json
import sys

from compare import p, OUT, OLD, AUDIT, PRIOR, evidence, verify, read_lines


def persist(path, data, lines=False):
    path.parent.mkdir(parents=True, exist_ok=True)
    if lines:
        body = ''.join(json.dumps(r, sort_keys=True)+'\n' for r in data)
    else:
        body = json.dumps(data, indent=2, sort_keys=True)+'\n'
    if '--check' in sys.argv:
        assert path.read_text() == body
    else:
        with path.open('x') as stream:
            stream.write(body)
    return sha256(body.encode()).hexdigest()


def teaching(mode):
    _, positions, proof = evidence(mode)
    fits = [verify(mode, seed, positions) for seed in p.SEEDS]
    course = p.data(AUDIT, mode+'-teaching')['rows']
    packed = p.data(p.AUDIT, mode+'-packed')['decisions']
    sources = p.data(p.TRAIN, 'replies')['result']
    raw = [d for d in packed if d.get('accepted') and d['kind'] == 'direction']
    texts = {d['key']: d for d in sources}
    cells = defaultdict(list)
    for record, source in zip(course, raw, strict=True):
        t = texts[record['key']]
        assert t['key'] == source['key'] and t['visitor'] == record['visitor']
        assert t['split'] == 'train' and t['hash'] == record['request']
        calls = [c for c in source['calls'] if c['type'] == 'tool.profile-infer']
        assert len(calls) == 1
        args = calls[0]['args']
        assert args['score'] == 'score.'+str(record['direction']+3)
        assert args['axis'] == 'axis.'+t['axis']
        pole = 'high' if record['direction'] > 0 else 'low'
        assert pole == t['branch']
        cells[(t['axis'], pole)].append(dict(key=t['key'], request=t['hash'], visitor=t['visitor'],
            group=t['group'], syntax=record['syntax'], target=record['targetHash'], writer=t['writer']))
    assert len(course) == len({t['request'] for t in course}) == 205
    assert proof['high'] == 102 and proof['low'] == 103
    details = {fit['name']:dict(parent=fit['params']['parent'], parentSha=fit['params']['source'],
        candidateSha=fit['sha256'], passes=len(fit['stats']['lossByEpoch'])) for fit in fits}
    return cells, details


def corr(x, y):
    x0, y0 = mean(x), mean(y)
    xs = [v-x0 for v in x]
    ys = [v-y0 for v in y]
    denom = sqrt(sum(v*v for v in xs)*sum(v*v for v in ys))
    if not denom:
        return None
    return round(sum(a*b for a, b in zip(xs, ys, strict=True))/denom, 6)


def rank(values):
    groups = Counter(values)
    pos, ranks = 0, {}
    for v in sorted(groups):
        ranks[v] = pos + (groups[v]+1)/2
        pos += groups[v]
    return [ranks[v] for v in values]


def center(values, rows):
    groups = defaultdict(list)
    for v, t in zip(values, rows, strict=True):
        groups[t['visitor'],t['pole']].append(v)
    return [v-mean(groups[t['visitor'],t['pole']]) for v,t in zip(values, rows, strict=True)]


def associations(rows):
    x = [t['matched'] for t in rows]
    visitors = sorted({r['visitor'] for r in rows})
    out = {}
    for k in ['baseline', 'pointer', 'delta', 'attempted']:
        y = [t[k] for t in rows]
        omit = {}
        for v in visitors:
            keep = [t for t in rows if t['visitor'] != v]
            if keep:
                omit[v] = corr([t['matched'] for t in keep], [t[k] for t in keep])
        out[k] = dict(pearson=corr(x,y), spearman=corr(rank(x),rank(y)),
            withinVisitorAndPole=corr(center(x,rows),center(y,rows)), omitVisitor=omit)
    return out


def counts(rows):
    result = dict(replies=len(rows), attempts=len(rows)*len(p.SEEDS))
    for k in ['baseline', 'pointer', 'delta', 'attempted', 'fixed', 'lost']:
        result[k] = sum(t[k] for t in rows)
    result['missed'] = result['attempts']-result['attempted']
    return result


def summary(rows):
    buckets = {str(n): counts([r for r in rows if r['matched'] == n])
               for n in sorted(set(t['matched'] for t in rows))}
    by_cell = defaultdict(list)
    for t in rows:
        by_cell[t['axis'], t['pole']].append(t)
    collapsed = [(k[0], k[1], group) for k, group in sorted(by_cell.items())]
    cell_x = [g[0]['matched'] for _,_,g in collapsed]
    cell = {k:corr(cell_x, [mean(t[k] for t in g) for _,_,g in collapsed])
            for k in ('baseline','pointer','delta')}
    return dict(counts=counts(rows), byMatchedCount=buckets, replyAssociation=associations(rows),
                distinctCells=len(collapsed), equalCellPearson=cell)


def main():
    dev, labels, _ = p.corpus()
    history = p.data(OUT, 'report')
    sources = {}
    records, results = [], {}
    reference = None
    for mode in p.MODES:
        cells, fits = teaching(mode)
        sources[mode] = dict(fits=fits, packed=p.digest(p.AUDIT/(mode+'-packed.json')),
                           teaching=p.digest(AUDIT/(mode+'-teaching.json')))
        shared = {(axis, pole):[a['key'] for a in group] for (axis, pole),group in cells.items()}
        if reference is None:
            reference = shared
        assert reference == shared
        rows = {}
        for seed in p.SEEDS:
            prior, new = f'{mode}-domain-{seed}', f'{mode}-pointer-{seed}'
            log_a, log_b = OLD/(prior+'.jsonl'), OUT/(new+'.jsonl')
            traces = [read_lines(path) for path in (log_a, log_b)]
            scores = {s['key']:s for s in history['pairs'][new]['scored']}
            sources[mode]['fits'][new].update(baselineTrace=p.digest(log_a), candidateTrace=p.digest(log_b))
            for i,(r,l,a,b) in enumerate(zip(dev,labels,*traces,strict=True)):
                assert a['key'] == b['key'] == r['key'] == l['key']
                if r['key'] not in scores:
                    continue
                assert not l.get('reason') and l['supported'] and l['intended'] in (-1,1)
                axis, side = r['axis'], r['branch']
                assert a['before'] == b['before']
                assert a['weights'] == fits[new]['parentSha'] and b['weights'] == fits[new]['candidateSha']
                old, new_score = (next((o['score'] for o in d['observations'] if o['axis'] == axis),None)
                                  if d['valid'] else None for d in (a,b))
                check = scores[r['key']]
                assert (check['before'],check['after'],check['pole']) == (old,new_score,side)
                good = lambda s: int(s is not None and (s-3)*l['intended'] > 0)
                left, right = good(old), good(new_score)
                assert (check['old']=='right') == bool(left)
                assert (check['new']=='right') == bool(right)
                assert (old in (None,3)) == (new_score in (None,3))
                group = cells[axis,side]
                row = rows.setdefault(r['key'],dict(mode=mode, key=r['key'], line=i+1,
                    visitor=r['visitor'], axis=axis, pole=side, group=r['group'],
                    matched=len(group), matchedVisitors=len({t['visitor'] for t in group}),
                    opposite=len(cells[axis,'low' if side=='high' else 'high']),
                    teachingKeys=[t['key'] for t in group], seeds=[]))
                row['seeds'].append(dict(seed=seed,before=old,after=new_score,
                    baseline=left,pointer=right,delta=right-left,attempted=int(old not in (None,3)),
                    fixed=int(left<right), lost=int(left>right)))
            assert len(rows)==91
            for name, k in [(prior,'baseline'),(new,'pointer')]:
                totals=history['models'][name]['totals']
                assert totals['right']==sum(t['seeds'][-1][k] for t in rows.values())
                assert totals['supported']==len(rows)
        for t in rows.values():
            assert len(t['seeds'])==3
            for k in ['baseline','pointer','delta','attempted','fixed','lost']:
                t[k]=sum(s[k] for s in t['seeds'])
        rows = list(rows.values())
        records.extend(rows)
        results[mode] = {pole:summary([t for t in rows if pole=='both' or pole==t['pole']])
                         for pole in ['both','low','high']}
        results[mode]['perSeed'] = {}
        for i,seed in enumerate(p.SEEDS):
            sample=[{**t,**t['seeds'][i]} for t in rows]
            results[mode]['perSeed'][str(seed)] = associations(sample)
        dist = Counter(len(g) for g in reference.values())
        print(mode, 'training cell distribution', sorted(dist.items()))
        for side in ['both','low','high']:
            group=results[mode][side]
            print(side,group['counts'],{k:v['pearson'] for k,v in group['replyAssociation'].items()})
        print(results[mode]['both']['byMatchedCount'])
    proof = dict(training=p.digest(p.TRAIN/'replies.json'), cases=p.digest(p.CASES/'replies.json'),
                 labels=p.digest(p.CASES/'labels.json'), previous=p.digest(OUT/'report.json'),
                 sources=sources, supervision=[dict(axis=a,pole=k,keys=v) for (a,k),v in sorted(reference.items())])
    proof_sha=persist(AUDIT/'exposure.json', proof)
    raw=persist(OUT/'exposure'/'replies.jsonl',records,lines=True)
    report=dict(exploratory=True, raw=raw, evidence=proof_sha, results=results)
    persist(OUT/'exposure'/'report.json',report)


if __name__=='__main__':
    main()
