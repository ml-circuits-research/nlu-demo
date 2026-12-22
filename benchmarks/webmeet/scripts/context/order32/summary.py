"""Pair final states on the originally frozen commands. Keep statistical units explicit."""
from pathlib import Path
from random import Random
from statistics import mean
import json,sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'fit31'))
import report as common

study='order33' if '--paired' in sys.argv else 'order32'
dest=common.web/'results/context'/study
audit=common.repo/'tests/lineage/simulation'/study
seeds=common.seeds
conditions=['repeat','scene','request']
def paired(arms,a,b,group):
    delta=[]
    per=[]
    for left,right in zip(arms[a],arms[b],strict=True):
        x=[int(q['exact']) for q in left[group]]
        y=[int(q['exact']) for q in right[group]]
        per.append(common.paired(x,y))
        delta.append([p-q for p,q in zip(x,y,strict=True)])
    rng=Random(731)
    n=len(delta[0])
    sampled=[]
    for _ in range(4000):
        draws=rng.choices(delta,k=3)
        ids=rng.choices(range(n),k=n)
        sampled.append(100*sum(row[j] for row in draws for j in ids)/(3*n))
    sampled.sort()
    return dict(percentagePoints=round(100*mean(map(mean,delta)),2),interval=[round(sampled[i],2) for i in (100,3899)],seeds=per)
def collect():
    direct=common.read(dest/'direct.json')
    runs={}
    changes={}
    for mode,ctx in [('toolVSS','sum'),('wireVSS','copied')]:
        parent=f'{mode}-input1-{ctx}'
        base=common.base/parent
        source=common.original[parent]['sha256']
        ref=common.records(base,'diagram',300,source)
        prior=common.records(base,'interruptions',108,source)
        groups={name:[] for name in conditions}
        schedule={}
        for arm in conditions:
            for seed in seeds:
                id=f'{mode}-{study}-{arm}-{seed}'
                directory=dest/id
                setup=common.read(audit/(id+'.json'))
                params=setup['params']
                assert params['seed']==seed and params['corpus']==arm and params['source']==source
                assert schedule.setdefault(seed,params['schedule'])==params['schedule']
                ptr=common.repo/'models'/mode/f'weights/candidates/fit31/{mode}-input1-contrast-{seed}.json'
                assert common.sha(ptr)==params['projectionFile']
                assert common.read(ptr)['sha256']==params['projectionArchive']
                cases=direct[id]
                common.direct[id]=cases['single']
                score=common.score(directory,setup['sha256'],ref,prior)
                assert score['counts']['exact']==sum(cases['scores'][k]['exact'] for k in ('single','pair'))
                assert score['counts']['pair']==cases['scores']['pair']['exact']
                assert common.read(directory/'check.jsonl')['weights']==setup['sha256']
                groups[arm].append(cases)
                runs[id]=dict(score=score,direct=cases['scores'],twoCalls=cases['twoCalls'])
        changes[mode]={f'{a}-{b}':{k:paired(groups,a,b,k) for k in ('single','pair')}
            for a,b in [('scene','repeat'),('request','scene'),('request','repeat')]}
    return dict(runs=runs,comparisons=changes)
def render(report):
    lines=['# Additional two-edit training and action order','',
    'The same visible 300 commands, in the same order, for each model. All outcomes are actual final boards. The paired diagnostic permits either valid order. The same three training seeds were used for each condition. The controls use the same argument projection per seed. [Prior study](../blend31/) and [per-command diagnostics](direct.json).','',
    '## Two independent edits, 50 requests','']+common.table(['Model','Two calls','Both types','Both fields','Both targets','Final board'])
    runs=report['runs']
    for id,r in runs.items():
        lines.append(common.line([f'[{id}]({id}/diagram.jsonl)',r['twoCalls'],*r['direct']['pair'].values()]))
    lines+=['','## Matched changes in exact boards','',
    'Percentage points, with a descriptive central 95% interval from 4,000 paired resamples of training seeds and commands. Commands share the same boards and prompt styles. The interval does not estimate generalization to new users. [Seed-specific wins, losses and ties](summary.json).','']+common.table(['Model','Change','Two edits','One edit'])
    for mode,rows in report['comparisons'].items():
        for what,grades in rows.items():
            lines.append(common.line([mode,what,*[str(grades[k]['percentagePoints'])+' '+str(grades[k]['interval']) for k in ('pair','single')]]))
    lines+=['','## Other commands and interruptions','']+common.table(['Model','Single / 250','All / 300','Unrelated profile changes','Knowledge / 215','Mixed / 31','Interruptions with board and right direction / 108'])
    for id,r in runs.items():
        score=r['score']
        know=score['knowledge']
        lines.append(common.line([id,r['direct']['single']['exact'],score['counts']['exact'],score['counts']['unrelated'],know['single'],know['mixed'],score['interruptions']['returnAndBoard']]))
    lines+=['','## What might flatter this result','',
    'These failures motivated the intervention. Developers have seen this panel. The writer uses fictional diagrams with constrained edits. SOL proposed one order of changes. When both orders reach the goal, the text alone may leave order unspecified. No blinded, public-release or human performance claim follows.','']
    return '\n'.join(lines)
if __name__=='__main__':
    assert not common.partial
    results=collect()
    common.output(dest/'summary.json',json.dumps(results,indent=2)+'\n')
    common.output(dest/'tables.md',render(results))
