"""Descriptive recount of existing public short-board results. No text matching or model calls."""
from collections import Counter, defaultdict
from hashlib import sha256
from itertools import combinations
import json
from math import sqrt
from pathlib import Path
from statistics import mean
import sys

WEB = Path(__file__).resolve().parents[3]
RESULTS = WEB/'results/context'
OUT = RESULTS/'boardSupport36'
CASES = WEB/'cases/context/clutter/requests.jsonl'
GROUPS = ('colour','shape','rename','connect','scale','pair')
SOURCES = ('exchange','backward','replay')
LEVELS = ('ops','properties','targets','arguments','eitherOrder','sixNodes','sixWithArguments','contained')
SEEDS = (731,732,733)


def candidates():
    return {mode: dict(exchange=[f'{mode}-input4-{ctx}'],
                       **{arm:[f'{mode}-stories35-input4-{arm}-{seed}' for seed in SEEDS]
                          for arm in ('backward','replay')})
            for mode,ctx in [('toolVSS','sum'),('wireVSS','copied')]}


def write(name, obj):
    data = obj if isinstance(obj,bytes) else (json.dumps(obj,indent=2,sort_keys=True)+'\n').encode()
    if sys.argv[1:] == ['--write']:
        (OUT/name).write_bytes(data)
    else:
        assert not sys.argv[1:]
        assert data == (OUT/name).read_bytes(), name
    print(name, sha256(data).hexdigest())


def rows(path):
    return [json.loads(l) for l in path.read_bytes().splitlines()]


def digest(path):
    return sha256(path.read_bytes()).hexdigest()


def expected(case):
    # Only the frozen typed effects are read. The runner grades a final scene, not these signatures.
    labels = case['labels']
    assert len(labels) == len(set(labels)) == 6
    outcome = []
    for e in case['expected']:
        op, target, value = e['op'], e['target'], e['value']
        names = [target, value] if op == 'connect' else [target]
        refs = [('existing','draw.node',labels.index(t)) for t in names]
        if op in ('colour','shape'):
            outcome.append(('set','p.'+op,refs,value))
        elif op in ('grow','shrink'):
            outcome.append(('scale','p.'+op,refs,None))
        elif op == 'rename':
            outcome.append(('rename',None,refs,value))
        else:
            assert op == 'connect'
            outcome.append(('arrow',None,refs,None))
    assert len(outcome) == (2 if case['group'] == 'pair' else 1)
    return outcome


def signature(calls, width=3):
    indices = {}
    out = []
    for name, prop, refs, value in calls:
        ids = tuple((status,kind,indices.setdefault(idx,len(indices))) for status,kind,idx in refs)
        out.append((name,prop,ids,value)[:width])
    return tuple(out)


def unordered(calls):
    assert 1 <= len(calls) <= 2
    return frozenset((signature(calls),signature(calls[::-1])))


def index(programs):
    freq = {k:Counter() for k in LEVELS}
    for row in programs:
        calls, n = row['calls'], row['n']
        # Whole-program matches require the same stopping point.
        if len(calls) <= 2:
            for width,key in enumerate(LEVELS[:4],1):
                freq[key][signature(calls,width)] += n
            freq['eitherOrder'][unordered(calls)] += n
            if row['board'] == [6,0,0]:
                freq['sixNodes'][signature(calls)] += n
                freq['sixWithArguments'][signature(calls,4)] += n
        # Count rows once, even where a repeated call occurs several times.
        present = {signature(seq) for size in (1,2) for seq in combinations(calls,size)}
        for key in present:
            freq['contained'][key] += n
    return freq


def matched(freq, calls):
    keys = [signature(calls,w) for w in range(1,5)]
    keys += [unordered(calls), keys[2], keys[3], keys[2]]
    return {k:freq[k][v] for k,v in zip(LEVELS,keys,strict=True)}


def panel(weights):
    cases = rows(CASES)
    assert Counter(x['group'] for x in cases) == {g:50 for g in GROUPS}
    assert len({c['id'] for c in cases}) == 300
    cases_hash = digest(CASES)
    assert cases_hash == '9ca48d7ce1d48db94ae1842e7f5c8cf251303af142f4ee91dd75ec79e8b4be40'
    sources = {str(CASES.relative_to(WEB)):cases_hash}
    measured = {}
    reference = None
    for mode, arms in candidates().items():
        for arm, names in arms.items():
            for name in names:
                folder = 'exchanges' if arm == 'exchange' else 'stories35/controls'
                path = RESULTS/folder/name/'diagram.jsonl'
                sources[str(path.relative_to(WEB))] = digest(path)
                records = rows(path)
                fixed = []
                for case,r in zip(cases,records,strict=True):
                    assert case['id'] == r['id'] and case['group'] == r['group']
                    assert r['casesSha256'] == cases_hash and r['condition'] == 'input4'
                    assert r['mode'] == mode and r['weights'] == weights[name]
                    assert r['invoked'] and type(r['pass']) is bool
                    fixed.append(tuple(r[k] for k in ('syntax','before','fixtureSha256','deltaSha256',
                                                      'script','cache')))
                if reference is None:
                    reference = fixed
                assert fixed == reference
                measured[name] = records
    assert set(weights) == set(measured)
    return cases,measured,sources


def corr(x,y):
    a,b = mean(x),mean(y)
    u,v = [z-a for z in x],[z-b for z in y]
    den = sqrt(sum(z*z for z in u)*sum(z*z for z in v))
    return None if not den else round(sum(i*j for i,j in zip(u,v,strict=True))/den,6)


def ranks(x):
    pos = 0
    by = {}
    for key,n in sorted(Counter(x).items()):
        by[key] = pos+(n+1)/2
        pos += n
    return [by[z] for z in x]


def within(items, values):
    out = []
    for group in GROUPS:
        v = ranks([x for row,x in zip(items,values,strict=True) if row['group'] == group])
        out.extend(z-mean(v) for z in v)
    return out


def describe(x, y):
    return dict(pearson=corr(x,y),spearman=corr(ranks(x),ranks(y)),distinctSupport=len(set(x)))


def logged_choices(items, records, arm):
    # Diagnostic on the already recorded actions. The original effect score stays unchanged.
    by = {g:Counter() for g in GROUPS}
    support, hit = defaultdict(list), defaultdict(list)
    for item,r in zip(items,records,strict=True):
        log = by[item['group']]
        log['items'] += 1
        log['pass'] += r['pass']
        calls = [(c['type'].removeprefix('tool.draw-'),
                  c['args'].get('property',c['args'].get('direction'))) for c in r['calls']]
        for width,key in enumerate(('ops','properties'),1):
            same = [c[:width] for c in calls] == [c[:width] for c in item['pattern']]
            n = item['support']['exchange'][key]
            if arm != 'exchange':
                n += item['support'][arm][key]
            support[key].append(n)
            hit[key].append(int(same))
            log[key] += same
        log['propertiesAccepted'] += same and r['accepted']
        log['propertiesPassed'] += same and r['pass']
    return dict(groups=by, matches={k:describe(support[k],hit[k]) for k in hit})


def analysis(items, family, arm, y):
    def combine(counts):
        if arm == 'exchange':
            return counts['exchange']
        if arm == 'difference':
            return counts['backward'] - counts['replay']
        return counts['exchange'] + counts[arm]

    by_group = {g:[i for i,t in enumerate(items) if t['group'] == g] for g in GROUPS}
    family_support = [combine(family[g]) for g in GROUPS]
    group_success = [mean(y[i] for i in by_group[g]) for g in GROUPS]
    detail = {}
    for level in LEVELS:
        count = [combine({s:t['support'][s][level] for s in SOURCES}) for t in items]
        by = {g:[count[i] for i in idx] for g,idx in by_group.items()}
        mean_group = [mean(by[g]) for g in GROUPS]
        covered = defaultdict(list)
        for c,score in zip(count,y):
            covered['zero' if c==0 else ('positive' if c>0 else 'negative')].append(score)
        detail[level] = dict(items=describe(count,y), familyMeans=describe(mean_group,group_success),
            withinRank=corr(within(items,count),within(items,y)),
            strata={k:dict(items=len(v),mean=round(mean(v),6)) for k,v in covered.items()},
            groups={g:dict(**describe(by[g],[y[i] for i in idx]), minimum=min(by[g]),maximum=max(by[g]),
                           zero=by[g].count(0),meanSupport=round(mean(by[g]),6))
                    for g,idx in by_group.items()})
    return dict(familyUnion=describe(family_support,group_success),
        groups={g:dict(familyUnion=n,score=round(v,6)) for g,n,v in zip(GROUPS,family_support,group_success)},
        overall=round(mean(y),6),levels=detail)


def summarize(items, family):
    res = {}
    for mode,arms in candidates().items():
        scores = {name:[int(t['passed'][name]) for t in items] for nn in arms.values() for name in nn}
        stats = {}
        for arm,names in arms.items():
            y = [mean(s) for s in zip(*(scores[k] for k in names))]
            stats[arm] = analysis(items, family, arm, y)
        contrasts = []
        for seed,scene,replay in zip(SEEDS,arms['backward'],arms['replay']):
            values = [s-r for s,r in zip(scores[scene],scores[replay])]
            contrasts.append(values)
            stats[f'difference-{seed}'] = analysis(items,family,'difference',values)
            for key,arm in [(scene,'backward'),(replay,'replay')]:
                stats[f'{arm}-{seed}'] = analysis(items,family,arm,scores[key])
        stats['difference'] = analysis(items,family,'difference',[mean(v) for v in zip(*contrasts)])
        res[mode] = stats
    return res


def main():
    meta = json.loads((OUT/'training.json').read_bytes())
    assert digest(OUT/'programs.jsonl') == meta['rows']
    programs = rows(OUT/'programs.jsonl')
    cases, measured, sources = panel(meta['weights'])
    family = {g:{unordered(expected(c)) for c in cases if c['group']==g} for g in GROUPS}
    freq = {s:index([t for t in programs if t['source']==s]) for s in SOURCES}
    support = {g:{s:sum(freq[s]['eitherOrder'][k] for k in keys) for s in SOURCES}
               for g,keys in family.items()}
    items = []
    for i,c in enumerate(cases):
        goal = expected(c)
        items.append(dict(id=c['id'],group=c['group'],pattern=signature(goal,4),
            support={s:matched(freq[s],goal) for s in SOURCES},
            components=[{s:matched(freq[s],[op])['contained'] for s in SOURCES} for op in goal],
            passed={k:rr[i]['pass'] for k,rr in measured.items()}))
    write('items.jsonl',b''.join((json.dumps(x,separators=(',',':'))+'\n').encode() for x in items))
    choices = {k:logged_choices(items,measured[k],arm) for arms in candidates().values()
               for arm,names in arms.items() for k in names}
    summary = dict(sources=sources,family=support,patterns={g:len(family[g]) for g in GROUPS},
                   choices=choices,results=summarize(items,support))
    write('summary.json',summary)


if __name__ == '__main__':
    main()
