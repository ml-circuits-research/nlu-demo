"""Describe only stored outcomes. No model selection or new grading."""
from pathlib import Path
import json
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'order32'))
from summary import paired,common

dest=common.web/'results/context/roles32'
ledger=common.repo/'tests/lineage/simulation/roles32'
seeds=common.seeds
arms=('all','order','linked')
tranches=('base','expanded')
conditions=['blend31']+[k+'-'+v for k in tranches for v in arms]
comparisons=[('base-all','blend31'),('base-linked','blend31'),('expanded-linked','blend31')]
comparisons.extend((s+'-'+b,s+'-'+a) for s in tranches for a,b in zip(arms,arms[1:]))
comparisons.extend(('expanded-'+k,'base-'+k) for k in arms)


def collect():
    direct=common.read(dest/'direct.json')
    results={}
    summary={}
    checks={}
    for mode,variant in [('toolVSS','sum'),('wireVSS','copied')]:
        parent=mode+'-input1-'+variant
        base=common.base/parent
        source=common.original[parent]['sha256']
        ref=common.records(base,'diagram',300,source)
        prior=common.records(base,'interruptions',108,source)
        for key,study in [(parent,'exchanges'),(mode+'-blend31-input1-backward-731','blend31')]:
            prior_hash=common.sha(dest.parent/study/key/'diagram.jsonl')
            checks[key]=prior_hash
        groups={k:[] for k in conditions}
        parents={}
        for arm in conditions:
            for seed in seeds:
                old=arm=='blend31'
                if old:
                    name=f'{mode}-blend31-input1-backward-{seed}'
                    folder=dest.parent/'blend31'/name
                    cfg=common.read(ledger.parent/'blend31'/(name+'.json'))
                else:
                    name=f'{mode}-roles32-{arm}-{seed}'
                    folder=dest/name
                    cfg=common.read(common.repo/'models'/mode/'weights/candidates/roles32'/(name+'.json'))
                params=cfg['params']
                assert cfg['name']==name and params['seed']==seed and params['source']==source
                assert parents.setdefault(seed,params['continued'])==params['continued']
                if not old:
                    tranche,model=arm.split('-')
                    assert params['tranche']==tranche and params['projection']==model
                    assert params['slots']==common.sha(ledger/tranche/f'toolVSS-{tranche}-731.slots.jsonl')
                rows=common.records(folder,'diagram',300,cfg['sha256'])
                for r,q in zip(rows,ref,strict=True):
                    common.same(r,q,['id','group','mode','condition','script','cache','syntax','before',
                                     'fixtureSha256','casesSha256','deltaSha256'])
                    if r['pass']:
                        assert r['invoked'] and r['accepted'] and r['effect'] and r['decisions']<=20
                        assert not r['profileChanged'] and not r['pending']
                audit=direct[name]
                scores=audit['scores']
                assert sum(q['pass'] for q in rows)==scores['single']['exact']+scores['pair']['exact']
                assert sum(q['pass'] for q in rows if q['group']=='connect')==scores['connections']['exact']
                assert sum(q['pass'] for q in rows if q['group']=='pair')==scores['pair']['exact']
                audit['total']=[dict(exact=r['pass']) for r in rows]
                groups[arm].append(audit)
                entry=results[name]=dict(scores=scores,twoCalls=audit['twoCalls'],archived=old,
                    weights=cfg['sha256'],invoked=sum(t['invoked'] for t in rows),
                    accepted=sum(t['accepted'] for t in rows),exact=sum(t['pass'] for t in rows),
                    profileChanged=sum(t.get('profileChanged',False) for t in rows),
                    families={family:sum(q['pass'] for q in rows if q['group']==family)
                              for family in ('colour','rename','connect','scale','shape','pair')},
                    files={f.name:common.sha(f) for f in sorted(folder.glob('*.json*'))})
                if old or arm=='expanded-linked':
                    entry['interruptions']=common.interruptions(folder,cfg['sha256'],prior)
                    entry['knowledge']=common.knowledge(folder,cfg['sha256'])
        summary[mode]={f'{a} vs {b}':{group:paired(groups,a,b,group)
            for group in ('single','pair','connections','total')} for a,b in comparisons}
    assert checks==common.read(dest/'compatibility.json')
    assert len(results)==42
    return dict(runs=results,comparisons=summary,compatibility=checks)


def render(data):
    table,line=common.table,common.line
    txt=['# Learning action and argument order', '',
         '[Protocol](https://github.com/ml-circuits-research/wireVM-webmeet/tree/main/tests/lineage/simulation/roles32/) · '
         '[Job IDs](jobs.json) · [Paired outcomes](counts.json) · [Direct calls](direct.json) · [Recount](../../../scripts/context/roles32/)', '',
         'Each archive uses one VSS policy with the real board and current request. Its own predictions determine '
         'the next action. The two backbones are the web31 backward policies for each of three seeds. The previous '
         'blend31 projection provides the reference. All trains against the full typed argument domain. Order '
         'adds learned position and direction coefficients. Linked adds learned address reuse coefficients. '
         'The expanded tranche adds independently verified examples while keeping each backbone frozen.', '',
         '## Paired differences in exact final effects', '',
         'The first condition minus the second in percentage points, followed by a descriptive 95% interval. '
         'Each of 4,000 replicates resamples matched seeds and shared requests. Similar phrasings are correlated. '
         'The 50 connections belong to the 250 single edits. The 50 two-edit requests are separate.', '']
    txt.extend(table(['Model','Conditions','All / 300','Single / 250','Connect / 50','Two edits / 50']))
    for mode,comps in data['comparisons'].items():
        for label,c in comps.items():
            txt.append(line([mode,label,*[str(c[g]['percentagePoints'])+' '+str(c[g]['interval'])
                                         for g in ('total','single','connections','pair')]]))
    txt.extend(['','## Connections on 50 requests','',
                'Direct tracks exactly one arrow call. Same means both endpoints refer to one object. '
                'Both requires the requested direction. Exact grades the final board independently.', ''])
    txt.extend(table(['Archive','Direct','From','To','Same','Reversed','Both','Exact']))
    singles=table(['Archive','Invoked / 300','Accepted / 300','Exact / 300','Profile changes','Tools','Fields','Targets','Exact / 250'])
    pairs=table(['Archive','Two calls','Tools','Fields','Targets','Exact / 50'])
    side=table(['Archive','Board / 108','Profile changed','Right','Opposite','Unscored','Single / 215','Mixed / 31','Profile changes','Board changes'])
    for name,r in data['runs'].items():
        link='['+name+']('+('../blend31/' if r['archived'] else '')+name+'/)'
        c=r['scores']['connections']
        txt.append(line([link]+[c[k] for k in ['tools','from','to','same','reversed','targets','exact']]))
        singles.append(line([link,r['invoked'],r['accepted'],r['exact'],r['profileChanged'],*r['scores']['single'].values()]))
        pairs.append(line([link,r['twoCalls'],*r['scores']['pair'].values()]))
        if 'knowledge' in r:
            i,k=r['interruptions'],r['knowledge']
            side.append(line([link,i['board'],i['profileChanged'],i['right'],i['opposite'],i['unscored'],
                              k['single'],k['mixed'],k['profileChanged'],k['boardChanged']]))
    txt.extend(['','## All outcomes and single edit diagnostics','',
                'Tools, Fields and Targets count successive requirements for direct calls on the 250 single edits.',
                '',*singles,'','## Two edits','',
                'Both direct call orders are allowed for these diagnostics. Only the resulting board decides Exact.',
                '',*pairs,'','## Side effects','',
                'The first five counts concern interruptions. The last four concern Knowledge. These checks cover '
                'only the expanded linked arm and its matched blend31 reference.',
                '',*side,'','## What could flatter the result?', '',
                'The inspected board commands motivated these changes. Familiar synthetic names, a consistent '
                'style of editing and the reuse of the same six backbone fits limit what the comparisons can show. '
                'The expanded training tranche also changes the mixture of tasks. It cannot isolate a pure data '
                'volume effect. The three seeds are training runs, not new sets of commands.', ''])
    families=table(['Archive','Colour','Rename','Connect','Scale','Shape','Two edits'])
    for name,r in data['runs'].items():
        assert sum(r['families'].values())==r['exact']
        families.append(line([name,*r['families'].values()]))
    txt.extend(['## Final effects by operation','',
                'This additional breakdown of the existing board grades follows review 32. Each column covers 50 commands. No node creation requests occur in this panel.',
                '',*families,''])
    return '\n'.join(txt)


if __name__=='__main__':
    assert not common.partial
    report=collect()
    common.output(dest/'counts.json',json.dumps(report,indent=2)+'\n')
    common.output(dest/'README.md',render(report))
