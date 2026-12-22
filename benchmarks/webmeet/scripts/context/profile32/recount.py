"""Recount a development intervention. The profile31 scoring functions are unchanged."""
from collections import Counter, defaultdict
import importlib.util
import json
from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('previous',HERE.parent/'profile31/report.py')
p = importlib.util.module_from_spec(spec)
spec.loader.exec_module(p)
OLD = p.RESULT
OUT = HERE.parents[2]/'results/context/profile32'
LEDGER = p.AUDIT.parent/'profile32'
p.HERE = HERE       # Location of this experiment's runner whose digest the scorer checks
p.RESULT = OUT      # Location of this experiment's raw predictions
STAGES = ('directions','control','ordinary','balanced')
SCRIPT = p.digest(HERE/'run.mjs')
WEIGHTS = {}
read_lines = lambda f: [json.loads(s) for s in f.read_bytes().splitlines()]


def controls():
    sessions = p.CASES.parents[1]/'conversations/knowledge.jsonl'
    source = p.CASES.parent/'clutter/requests.jsonl'
    cached = OLD.parent/'exchanges/knowledge-reader.json'
    board_readings = OLD.parent/'clutter/reader.jsonl'
    assert p.digest(sessions)==p.read(cached)['source']=='e7662eb9de179f42cbac5c23268837cb14693375b91e45d41553dc679d051f06'
    assert p.digest(source)=='9ca48d7ce1d48db94ae1842e7f5c8cf251303af142f4ee91dd75ec79e8b4be40'
    assert p.digest(board_readings)=='c07ae536d564995e7ea2d3d155fa6f271d511e70a4fb9b71026d63ee25ef4bcf'
    expected = []
    read_hash = p.digest(cached)
    for c,r in zip(read_lines(sessions),p.read(cached)['readings'],strict=True):
        assert c['id']==r['id']
        if len(c['turns'])==1:
            assert c['turns'][0]['say']==r['turns'][0]['say']
            expected.append(('knowledge',c['id'],read_hash,c['turns'][0]['answer']))
    assert len(expected)==215
    board_hash = p.digest(board_readings)
    for c in read_lines(source):
        expected.append(('drawing',c['id'],board_hash,c['group']))
    assert len(expected)==515
    return expected


def compare_controls(name, weights, expected, world):
    path = OUT/(name+'-controls.jsonl')
    records = read_lines(path)
    stats = {'knowledge':Counter(),'drawing':Counter()}
    for rec,(kind,key,reading,goal) in zip(records,expected,strict=True):
        assert (rec['name'],rec['weights'],rec['script'])==(name,weights,SCRIPT)
        assert (rec['type'],rec['id'],rec['reader'])==(kind,key,reading)
        assert world.setdefault((kind,key),rec['before'])==rec['before']
        t = stats[kind]
        t['scheduled'] += 1
        t['invoked'] += bool(rec.get('invoked'))
        t['refused'] += bool(rec.get('error'))
        t['readerError'] += bool(rec.get('readerError'))
        t['profileChanged'] += bool(rec.get('profileChanged'))
        t['asked'] += bool(rec.get('question'))
        t['askAttempted'] += any(x['type']=='tool.profile-ask' for x in rec.get('calls',[]))
        ok = rec['invoked'] and not rec.get('error')
        if kind=='knowledge':
            # Raw text includes the source string. As in knowledge-recount.mjs,
            # structured evidence is a further, separate requirement.
            exact = bool(ok and rec.get('raw')==goal)
            cited = '[' in goal
            t['sourceChecked'] += cited
            t['rawExact'] += exact
            t['withEvidence'] += bool(exact and (not cited or rec.get('knowledge') and rec.get('sources')))
            t['boardChanged'] += bool(rec['invoked'] and rec['before']!=rec['after'])
        else:
            passed = bool(ok and rec.get('matches') and not rec['pending'] and not rec['profileChanged']
                          and rec['decisions']<=20)
            t['pass'] += passed
            t[goal+'Pass'] += passed
            t[goal+'Scheduled'] += 1
    return dict(raw=p.digest(path),**stats)


def openings(rows, name, sha, replay):
    raw = read_lines(OUT/(name+'.jsonl'))
    old = {r['key']:r for r in read_lines(OLD/(name+'.jsonl'))} if replay else {}
    lookup = {r['key']:r for r in rows}
    social = Counter()
    classes = defaultdict(Counter)
    ranks = []
    for r in raw:
        q = lookup[r['key']]
        assert r['name']==name and r['script']==SCRIPT and r['weights']==sha and r['input']==q['hash']
        if replay:
            before = dict(old[r['key']])
            current = {k:v for k,v in r.items() if k!='first'}
            current['script']=before['script']
            assert current==before
        if 'category' not in q:
            assert 'first' not in r
            continue
        assert r['group'] is None
        first = r['first']
        if r['calls']:
            assert r['calls'][0]['type']==first['op']
        classes[q['category']][first['op']] += 1
        if q['category']=='drawing':
            continue
        ranks.append(first['askRank'])
        social['firstAsk'] += first['op']=='tool.profile-ask'
        social['firstClose'] += first['op']=='tool.profile-close'
        social['questionOpened'] += bool(r['valid'] and r.get('question'))
        social['rejected'] += not r['valid']
        if r.get('error')=='Missing argument for question':
            social['missingQuestion'] += 1
            if first['op']=='tool.profile-close' and first['legal'].get('question')==0:
                social['closeWithoutQuestion'] += 1
    assert len(ranks)==18 and sum(classes['drawing'].values())==6
    return dict(social=social,firstByCategory=classes,askRanks=sorted(ranks))


def evaluate(mode,stage,seed,order,views,rows,labels,expected):
    name = f'{mode}-{stage}-{seed}'
    training = {}
    if stage=='directions':
        weights=p.data(p.AUDIT,name)['sha256']
    else:
        record=p.data(LEDGER,name)
        pars=record['params']
        assert pars['mode']==mode and pars['fit']==stage and pars['seed']==seed
        assert pars['source']==p.data(p.AUDIT,mode+'-directions-'+str(seed))['sha256']
        assert pars['training']==p.digest(p.CODE.parent/'profile32/fit32.py')
        assert p.digest(LEDGER/'delta'/(name+'.zip'))==record['delta']
        assert order.setdefault(seed,pars['order'])==pars['order']
        weights = record['sha256']
        training = record['firstBeforeQuantization']
    item = p.count(name,weights,rows,labels,views)
    item['openingDiagnosis']=openings(rows,name,weights,stage=='directions')
    item['controls']=compare_controls(name,weights,expected,views)
    item['trainFirstChoice']=training
    return name,item


def main():
    rows,labels,_=p.corpus()
    expected=controls()
    order,views,results,baseline,comparisons={},{},{},{},{}
    for mode in p.MODES:
        name=mode+'-baseline'
        sha=p.data(OLD,'report')['models'][name]['weights']
        baseline[name]=openings(rows,name,sha,True)
        previous=None
        for stage in STAGES:
            group=[]
            for seed in p.SEEDS:
                key,item=evaluate(mode,stage,seed,order,views,rows,labels,expected)
                group.append(item)
                results[key]=item
                t=item['totals']
                c=item['controls']
                print(key,item['trainFirstChoice'].get('social',{}).get('firstCorrect'),
                      t['opened'],t['right'],t['opposite'],t['missed'],t['unsupported'],
                      c['knowledge']['rawExact'],c['drawing']['pass'],c['knowledge']['asked'],c['drawing']['asked'])
            if previous is not None:
                comparisons[mode+'-'+stage]=p.compare(previous,group)
            previous=group
    payload=dict(profileGrader=p.digest(Path(spec.origin)),script=SCRIPT,baseline=baseline,
                 models=results,pairedAgainstPrevious=comparisons)
    body=json.dumps(payload,sort_keys=True,indent=2)+'\n'
    path=OUT/'report.json'
    if '--check' in sys.argv:
        assert path.read_text()==body
    else:
        with path.open('x') as f:
            f.write(body)


if __name__=='__main__':
    main()
