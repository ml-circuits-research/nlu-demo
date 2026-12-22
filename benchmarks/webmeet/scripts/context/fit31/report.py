"""Recount development outcomes from the frozen evaluation scripts and stored calls."""
from collections import Counter
from hashlib import sha256
from pathlib import Path
from random import Random
from statistics import mean
import json
import sys

web = Path(__file__).resolve().parents[3]
root = web.parents[2]
repo = root/'wireVM-webmeet'
base = web/'results/context/exchanges'
web31 = '--web31' in sys.argv
study = 'web31' if web31 else 'fit31'
dest = web/'results/context'/study
arms = ('replay','backward') if web31 else ('random','contrast')
control, treatment = arms
seeds = (731,732,733)
partial = '--partial' in sys.argv
check = '--check' in sys.argv


def read(file):
    return json.loads(file.read_bytes())


def rows(file):
    return list(map(json.loads,file.read_bytes().splitlines()))


def sha(file):
    return sha256(file.read_bytes()).hexdigest()


def output(path,text):
    if check:
        assert path.read_text() == text
    else:
        with path.open('x') as f:
            f.write(text)


def same(a,b,keys):
    for k in keys:
        assert a[k] == b[k], k


original = read(base/'primary.json')['arms']
questions = rows(web/'cases/conversations/knowledge.jsonl')
if not partial:
    direct = read(dest/'direct.json')


def records(folder,name,count,weights):
    file = folder/(name+'.jsonl')
    if partial and not file.is_file():
        return []
    if partial and len(file.read_bytes().splitlines()) != count:
        return []
    r = rows(file)
    assert len(r)==count and len({t['id'] for t in r})==count
    assert all(t['weights']==weights for t in r)
    return r


def knowledge(folder,weights):
    path = folder/'knowledge.json'
    if partial and not path.exists():
        return None
    data = next(iter(read(path).values()))
    assert data['weights']==weights and data['sha256']==sha(folder/'knowledge.jsonl')
    totals = Counter()
    for t,q in zip(records(folder,'knowledge',246,weights),questions,strict=True):
        assert t['id']==q['id']
        complete = True
        for call,expected in zip(t['turns'],q['turns'],strict=True):
            assert call['say']==expected['say']
            ans = expected['answer']
            correct = call.get('raw')==ans and call['invoked'] and call['status']!='refused'
            if '[' in ans:
                correct = correct and call['knowledge'] and bool(call['sources'])
            complete = complete and bool(correct)
            totals['profileChanged'] += bool(call.get('profileChanged'))
            totals['boardChanged'] += bool(call.get('boardChanged'))
        totals['single' if len(q['turns'])==1 else 'mixed'] += complete
    assert all(data['complete'][k]==totals[k] for k in ('single','mixed'))
    return dict(totals)


def interruptions(folder,weights,reference):
    raw = records(folder,'interruptions',108,weights)
    if not raw:
        return None
    counts = Counter()
    for r,q in zip(raw,reference,strict=True):
        same(r,q,['id','script','assignment','answer','expected','fixture','drawing','command','goal','initial'])
        turn = r['open']
        valid = turn['invoked'] and not turn['error'] and turn['boardMatches']
        counts['board'] += bool(valid)
        counts['profileChanged'] += turn['profileChanged']
        counts['both'] += bool(valid and not turn['profileChanged'])
        reply = r['reply']
        value = reply and reply['invoked'] and not reply['error'] and reply['score']
        sign = 0 if not value or value==3 else 1 if value>3 else -1
        counts['right'] += sign==r['expected']
        counts['opposite'] += sign==-r['expected']
        counts['unscored'] += not sign
        counts['returnAndBoard'] += valid and sign==r['expected']
    assert counts['right']+counts['opposite']+counts['unscored']==108
    return dict(counts)


def score(folder,weights,ref,prior):
    raw = records(folder,'diagram',300,weights)
    if not raw:
        return None
    counts = Counter()
    effects = []
    for r,q in zip(raw,ref,strict=True):
        same(r,q,['id','group','mode','condition','script','cache','syntax','before','fixtureSha256','casesSha256','deltaSha256'])
        if r['pass']:
            assert r['invoked'] and r['accepted'] and r['effect'] and r['decisions']<=20
            assert not r['pending'] and not r['profileChanged']
        effects.append(int(r['pass']))
        counts['accepted'] += r['accepted']
        counts['exact'] += r['pass']
        counts[r['group']] += r['pass']
        counts['unrelated'] += r.get('profileChanged',False)
    if not partial:
        records1 = direct[folder.name]
        assert len(records1)==250
        for item in records1:
            for stage in ('tools','fields','targets','exact'):
                counts['single_'+stage] += item[stage]
        assert counts['single_exact']+counts['pair']==counts['exact']
    data = dict(digest=weights,counts=dict(counts),effects=effects)
    if raw[0]['condition']=='input1':
        data.update(interruptions=interruptions(folder,weights,prior), knowledge=knowledge(folder,weights))
    data['files'] = {f.name:sha(f) for f in sorted(folder.glob('*.json*'))}
    return data


def paired(a,b):
    diff = [x-y for x,y in zip(a,b,strict=True)]
    return dict(won=diff.count(1),lost=diff.count(-1),tied=diff.count(0),delta=sum(diff))


def intervals(a,b):
    # A single set of resampled commands is shared across matched seed pairs in each replicate.
    delta = [[x-y for x,y in zip(u,v,strict=True)] for u,v in zip(a,b,strict=True)]
    rng = Random(731)
    vals = []
    for _ in range(4000):
        draws = rng.choices(delta,k=len(seeds))
        commands = rng.choices(range(300),k=300)
        vals.append(sum(r[i] for r in draws for i in commands)/9)
    vals.sort()
    return dict(intervalPP=[round(vals[i],2) for i in (100,3899)],
                differencePP=round(sum(map(sum,delta))/9,2),
                seeds=[paired(u,v) for u,v in zip(a,b,strict=True)])


def collect():
    runs = {}
    paired_summary = {}
    drawn = {}
    for mode,ctx in [('toolVSS','sum'),('wireVSS','copied')]:
        for condition in ('input1','input5','input4'):
            name = mode+'-'+condition
            ref = name+'-'+ctx
            if web31:
                name = mode+'-web31-'+condition
            old = original[ref]
            for filename,checksum in old['files'].items():
                assert sha(base/ref/filename)==checksum
            weights = old['sha256']
            cases = records(base/ref,'diagram',300,weights)
            previous = records(base/ref,'interruptions',108,weights)
            reference = runs[ref] = score(base/ref,weights,cases,previous)
            assert reference['counts']['exact']==old['counts']['board']
            if condition == 'input1':
                assert reference['interruptions']['right']==old['counts']['return']
                assert reference['knowledge']['mixed']==old['counts']['multi']
            effects = {'parent':[reference['effects']]*3}
            for arm in arms:
                effects[arm] = []
                for seed in seeds:
                    key = f'{name}-{arm}-{seed}'
                    file = repo/'models'/mode/'weights/candidates'/study/(key+'.json')
                    if partial and not file.exists():
                        file = repo/'runs'/study/(key+'.json')
                        if not file.exists():
                            continue
                    candidate = read(file)
                    params = candidate['params']
                    assert params['source']==weights and params['seed']==seed
                    assert params['inputCondition']==condition and candidate['mode']==mode
                    if web31:
                        assert candidate['name']==key and params['corpus']==arm
                        assert drawn.setdefault((name,seed),params['schedule'])==params['schedule']
                    else:
                        assert params['projection']==arm
                        assert drawn.setdefault(seed,params['draw'])==params['draw']
                    result = score(dest/key,candidate['sha256'],cases,previous)
                    if result:
                        runs[key]=result
                        result['againstParent']=paired(result['effects'],reference['effects'])
                        effects[arm].append(result['effects'])
                        if partial:
                            print(key,result['counts']['exact'],result['againstParent'])
            if not partial:
                paired_summary[name] = {a+'-'+b:intervals(effects[a],effects[b])
                    for a,b in [(treatment,control),(control,'parent'),(treatment,'parent')]}
    if not partial:
        assert len(runs)==42 and len(paired_summary)==6
    return dict(runs=runs,comparisons=paired_summary)


def line(fields):
    return '| '+' | '.join(str(v) for v in fields)+' |'


def table(head):
    return [line(head),line(['---']+['---:']*(len(head)-1))]


def report(data):
    runs = data['runs']
    links = []
    intervention = []
    groups = []
    for name,run in runs.items():
        link = f'[{name}](' + ('../exchanges/' if name in original else '') + name + '/)'
        c = run['counts']
        d = run.get('againstParent')
        links.append(line([link,c['accepted'],c['exact'],c['single_tools'],c['single_fields'],c['single_targets'],
                           c['single_exact'],c['pair'],d['won'] if d else '',d['lost'] if d else '',d['tied'] if d else '']))
        groups.append(line([link]+[c[k] for k in ['colour','rename','connect','scale','shape','pair','unrelated']]))
        if 'knowledge' in run:
            i,k = run['interruptions'],run['knowledge']
            intervention.append(line([link,i['board'],i['profileChanged'],i['right'],i['opposite'],i['unscored'],
                                      k['single'],k['mixed'],k['profileChanged'],k['boardChanged']]))
    txt = ['# Learning object references on backward diagrams','',
           '[Protocol](https://github.com/ml-circuits-research/wireVM-webmeet/tree/main/tests/lineage/simulation/fit31) · '
           '[Counts and paired outcomes](counts.json) · [Recount](../../../scripts/context/fit31/) · '
           '[Reference pairs](../references31/) · [Jobs](jobs.json)','',
           'The full selected VSS policy chooses calls, arguments and stopping. Each candidate appends one learned '
           'argument projection to a frozen parent. Input 1 gives the real world, 5 adds prior requests and 4 adds '
           'assistant replies. These single commands have no prior chat. The 300 development requests were inspected '
           'before this experiment. Results do not estimate performance on real visitors.','',
           '## Matched comparisons','',
           'The delta is the mean exact-board difference in percentage points. Each interval uses 4,000 paired '
           'bootstrap resamples of the three training draws and 300 shared commands with seed 731. It excludes '
           'backbone initialization variability and does not account for families of similar requests. '
           'The first two columns show the range of exact successes across seeds, out of 300.','']
    if web31:
        txt = ['# Continued training on backward diagrams', '',
               '[Study](README.md) · [Matched outcomes](counts.json) · [Recount](../../../scripts/context/fit31/)', '',
               'The two continued fits share the same parent and training schedule for each seed. '
               'The same 300 inspected development commands and final-board checks are used throughout.', '',
               *txt[6:]]
    txt.extend(table(['Input',control.title(),treatment.title(),f'{treatment.title()} − {control}, pp',
                      '95% interval',f'{treatment.title()} − parent, pp','95% interval']))
    for prefix,group in data['comparisons'].items():
        ranges = []
        for arm in arms:
            values = [runs[f'{prefix}-{arm}-{seed}']['counts']['exact'] for seed in seeds]
            ranges.append(f'{min(values)} to {max(values)}')
        row = [prefix,*ranges]
        for k in (treatment+'-'+control,treatment+'-parent'):
            d=group[k]
            row.extend([d['differencePP'],' to '.join(map(str,d['intervalPP']))])
        txt.append(line(row))
    txt.extend(['','## Final boards and direct calls','',
                'Exact requires the requested final board and no unintended profile change. On the 250 single edits, '
                'Tools, Fields and Targets successively require the expected direct tool, property or resize direction, '
                'and target object or directed endpoints. These diagnostics count attempted calls even on a refusal. '
                'The final board grade stays independent. Won, lost and tied use the same 300 commands against the parent.',''])
    txt.extend(table(['Archive','Accepted','Exact / 300','Tools','Fields','Targets','Exact / 250','Exact / 50','Won','Lost','Tied']))
    txt.extend(links)
    txt.extend(['','## Operation families','',
                'Each family has 50 requests. Profile change counts collateral changes over all 300 boards.',''])
    txt.extend(table(['Archive','Colour','Rename','Connect','Scale','Shape','Two edits','Profile change']))
    txt.extend(groups)
    txt.extend(['','## Side effects for input 1','',
                'The 108 drawing interruptions reuse 32 commands. Board matches the original board-only criterion. '
                'Right, opposite and unscored are the next profile answer. The last two columns count changes on '
                'Knowledge turns. The same checks for 4 and 5 remain open.',''])
    txt.extend(table(['Archive','Board / 108','Profile changed','Right','Opposite','Unscored','Single / 215','Mixed / 31','Profile changes','Board changes']))
    txt.extend(intervention)
    txt.extend(['','## What could flatter these results?','',
                'The admitted examples come from synthetic writers and a second reader. Successful round trips may '
                'select easier language. Repeated draws of one diagram do not add independent speakers. A gain in '
                'editing these boards does not by itself establish better conversation or planning.',''])
    return '\n'.join(txt)


if __name__=='__main__':
    counted = collect()
    if not partial:
        output(dest/'counts.json',json.dumps(counted,indent=2)+'\n')
        output(dest/('tables.md' if web31 else 'README.md'),report(counted))
