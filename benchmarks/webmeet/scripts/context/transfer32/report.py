"""Recount fixed-parent estimates and their three applications to continued policies."""
from pathlib import Path
import json
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'order32'))
from summary import paired,common

dest=common.web/'results/context/transfer32'
ledger=common.repo/'tests/lineage/simulation/transfer32'
seeds=common.seeds


def collect():
    direct=common.read(dest/'direct.json')
    prior=common.read(dest.parent/'roles32/direct.json')
    outcomes={}
    comparisons={}
    for mode,context in [('toolVSS','sum'),('wireVSS','copied')]:
        parent=f'{mode}-input1-{context}'
        source=common.original[parent]['sha256']
        ref=common.records(common.base/parent,'diagram',300,source)
        interruptions=common.records(common.base/parent,'interruptions',108,source)
        models=common.repo/'models'/mode/'weights/candidates'
        options={}
        for tranche in ('base','expanded'):
            for arm in ('all','linked'):
                key=f'{mode}-transfer32-{tranche}-{arm}'
                ref_file=models/'transfer32'/(key+'.json')
                recipe=common.read(ref_file)
                nums={}
                for seed in (None,*seeds):
                    name=key if seed is None else key+'-'+str(seed)
                    cfg=recipe if seed is None else common.read(ledger/(name+'.json'))
                    params=cfg['params']
                    assert cfg['name']==name and params['source']==source
                    assert params['projection']==arm and params['tranche']==tranche
                    assert params['coefficients']==recipe['params']['coefficients']
                    records=direct[name]
                    directory=dest/name
                    raw=common.records(directory,'diagram',300,cfg['sha256'])
                    for r,q in zip(raw,ref,strict=True):
                        common.same(r,q,['id','group','mode','condition','script','cache','syntax','before',
                                         'fixtureSha256','casesSha256','deltaSha256'])
                        if r['pass']:
                            assert r['invoked'] and r['accepted'] and r['effect'] and r['decisions']<=20
                            assert not r['profileChanged'] and not r['pending']
                    records['total']=[dict(exact=r['pass']) for r in raw]
                    result=outcomes[name]=dict(sha256=cfg['sha256'],original=seed is None,
                        scores=records['scores'],twoCalls=records['twoCalls'],exact=sum(t['pass'] for t in raw),
                        invoked=sum(t['invoked'] for t in raw),accepted=sum(t['accepted'] for t in raw),
                        profileChanged=sum(t.get('profileChanged',False) for t in raw),
                        families={family:sum(q['pass'] for q in raw if q['group']==family)
                                  for family in ('colour','rename','connect','scale','shape','pair')},
                        files={p.name:common.sha(p) for p in sorted(directory.glob('*.json*'))})
                    assert result['exact']==records['scores']['single']['exact']+records['scores']['pair']['exact']
                    if seed is None:
                        assert params['backbone']==source
                        continue
                    assert seed==params['seed'] and params['recipe']==common.sha(ref_file)
                    prev=f'{mode}-roles32-{tranche}-{arm}-{seed}'
                    earlier=common.read(models/'roles32'/(prev+'.json'))
                    assert earlier['params']['continued']==params['backbone']
                    assert earlier['params']['slots']==params['slots']
                    assert earlier['log']['pairsSHA']==recipe['log']['pairsSHA']
                    baseline=prior[prev]
                    prev_rows=common.records(dest.parent/'roles32'/prev,'diagram',300,earlier['sha256'])
                    baseline['total']=[dict(exact=r['pass']) for r in prev_rows]
                    nums.setdefault('roles32',[]).append(baseline)
                    nums.setdefault('transfer32',[]).append(records)
                    if tranche=='expanded' and arm=='linked':
                        result['interruptions']=common.interruptions(directory,cfg['sha256'],interruptions)
                        result['knowledge']=common.knowledge(directory,cfg['sha256'])
                options[(tranche,arm)]=nums
                comparisons[key]={k:paired(nums,'transfer32','roles32',k) for k in ('total','single','connections','pair')}
        for arm in ('all','linked'):
            arms={t:options[t,arm]['transfer32'] for t in ('base','expanded')}
            comparisons[f'{mode}-expanded-vs-base-{arm}']={k:paired(arms,'expanded','base',k)
                for k in ('total','single','connections','pair')}
    assert len(outcomes)==32
    return dict(runs=outcomes,comparisons=comparisons)


def render(data):
    line,table=common.line,common.table
    txt=['# Estimating the projection before continued training','',
         '[Protocol](https://github.com/ml-circuits-research/wireVM-webmeet/tree/main/tests/lineage/simulation/transfer32/) · '
         '[Recount](../../../scripts/context/transfer32/) · [Matched outcomes](counts.json) · '
         '[Direct calls](direct.json) · [Jobs](jobs.json)','',
         'The projection is estimated once on the original exchange policy and then reused with the three '
         'matching web31 backward continuations. Each archive is a single VSS that predicts operations, '
         'arguments and STOP. Every result uses the inspected development boards.', '',
         '## Transfer compared with estimating on the continued policy','',
         'Transfer minus [roles32](../roles32/) in percentage points. The last two rows for each model compare '
         'the two training tranches within transfer32. Descriptive 95% intervals use 4,000 paired resamples of '
         'training seeds and commands. The 50 arrow requests are part of the 250 single edits. Seed-specific '
         'wins, losses and ties are in the matched outcomes file.', '']
    txt.extend(table(['Condition','All / 300','Single / 250','Connections / 50','Two edits / 50']))
    for k,groups in data['comparisons'].items():
        txt.append(line([k,*[str(g['percentagePoints'])+' '+str(g['interval']) for g in groups.values()]]))
    side=table(['Archive','Board / 108','Profile changed','Right','Opposite','Unscored','Single / 215','Mixed / 31','Profile changes','Board changes'])
    for original,heading in [(True,'Original parent with fitted projection'),(False,'Transfer to each continued parent')]:
        txt.extend(['','## '+heading,'',
                    'Same counts direct arrow calls with identical endpoints. Both means the intended endpoints '
                    'in the right order. The final connection grade is independent. Two calls and Both targets '
                    'refer to the 50 paired edit requests.', ''])
        txt.extend(table(['Archive','Exact / 300','Profile changed','Single / 250','Same','Both','Connect / 50','Two calls','Both targets','Two edits / 50']))
        for name,r in data['runs'].items():
            if r['original']!=original:continue
            label='['+name+']('+name+'/)'
            x=r['scores']
            c=x['connections']
            txt.append(line([label,r['exact'],r['profileChanged'],x['single']['exact'],c['same'],
                             c['targets'],c['exact'],r['twoCalls'],x['pair']['targets'],x['pair']['exact']]))
            if 'knowledge' in r:
                i,k=r['interruptions'],r['knowledge']
                side.append(line([label,i['board'],i['profileChanged'],i['right'],i['opposite'],i['unscored'],
                                  k['single'],k['mixed'],k['profileChanged'],k['boardChanged']]))
    txt.extend(['','## Checks on the expanded Linked transfers','',
                'The first five counts concern interruptions. The last four concern Knowledge.',
                '',*side,'','## What could flatter these results?', '',
                'The earlier results motivated the experiment. Each projection is shared across three continued '
                'seeds. The same development commands and original policy are reused. The two training tranches '
                'differ in both size and content. This analysis cannot isolate a pure volume effect or characterize '
                'unseen visitors. Changes in projection strength may also reflect the scale of the parent logits.', ''])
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
    data=collect()
    common.output(dest/'counts.json',json.dumps(data,indent=2)+'\n')
    common.output(dest/'README.md',render(data))
