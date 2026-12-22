"""Recount the three seed-matched combinations. No inference or selection."""
from pathlib import Path
import json
import sys

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'fit31'))
import report as shared

web = shared.web
repo = shared.repo
dest = web/'results/context/blend31'
ledger = repo/'tests/lineage/simulation/blend31'
arms = ('replay','backward')
seeds = (731,732,733)
if not shared.partial:
    shared.direct.update(shared.read(dest/'direct.json'))


def collect():
    comparisons = {}
    runs = {}
    for mode,variant in [('toolVSS','sum'),('wireVSS','copied')]:
        parent = mode+'-input1-'+variant
        old = shared.original[parent]
        cases = shared.records(shared.base/parent,'diagram',300,old['sha256'])
        prior = shared.records(shared.base/parent,'interruptions',108,old['sha256'])
        effects = {name:[] for name in ['pointer','replay','backward','replay+pointer','backward+pointer']}
        for seed in seeds:
            names = {}
            policy = f'{mode}-input1-contrast-{seed}'
            groups = [('pointer','fit31',policy)]
            for arm in arms:
                groups.extend([(arm,'web31',f'{mode}-web31-input1-{arm}-{seed}'),
                               (arm+'+pointer','blend31',f'{mode}-blend31-input1-{arm}-{seed}')])
            for value,study,name in groups:
                folder = dest.parent/study/name
                file = (ledger if study=='blend31' else repo/'models'/mode/'weights/candidates'/study)/(name+'.json')
                if shared.partial and not file.exists():
                    file = repo/'runs'/study/(name+'.json')
                    if not file.exists():
                        continue
                data = shared.read(file)
                params = data['params']
                assert params['source']==old['sha256'] and params['seed']==seed
                assert params['inputCondition']=='input1' and data['mode']==mode
                if study=='blend31':
                    assert data['name']==name and data['projection']==policy
                    assert params['projectionArchive']==names['pointer']
                    assert params['continued']==names[params['corpus']]
                    assert data['assembler']==shared.sha(repo/'tools/simulation/blend31/assemble.py')
                names[value] = data['sha256']
                rec = shared.score(folder,data['sha256'],cases,prior)
                if not rec:
                    continue
                rec.update(family=value,mode=mode,study=study,seed=seed)
                if not shared.partial:
                    for k in ('from','to','both','reversed'):
                        rec['counts'][k] = sum(t.get(k,False) for t in shared.direct[name])
                effects[value].append(rec['effects'])
                runs[name] = rec
                if shared.partial:
                    print(name,rec['counts']['exact'],'out of 300')
        if not shared.partial:
            pairs = [('backward+pointer','replay+pointer')]
            for arm in arms:
                pairs.extend([(arm+'+pointer','pointer'),(arm+'+pointer',arm)])
            assert all(len(rows)==3 for rows in effects.values())
            comparisons[mode] = [{'left':a,'right':b,**shared.intervals(effects[a],effects[b])} for a,b in pairs]
    if not shared.partial:
        assert len(runs)==30
    return dict(comparisons=comparisons,runs=runs)


def summary(data):
    txt = ['# Can both training changes help the same policy?', '',
           '[Registered comparison](https://github.com/ml-circuits-research/wireVM-webmeet/tree/main/tests/lineage/simulation/blend31/) · '
           '[Recount](../../../scripts/context/blend31/) · [Calls](direct.json) · [Matched outcomes](counts.json) · [Jobs](jobs.json)', '',
           'Each row uses one VSS policy and the full board plus the current request. The pointer is the learned '
           'fit31 contrast tensor. Replay and backward use the corresponding web31 continued weights. The combined '
           'versions keep both sets of parameters unchanged. Each comparison reuses the same training seed.', '',
           '## Paired differences on 300 inspected development boards','',
           'Entries report the first policy minus the second in percentage points. Descriptive intervals resample '
           'three paired training seeds and 300 matched commands together 4,000 times. The same development panel '
           'motivated this follow-up. Intervals exclude uncertainty in the original backbone fit and cross-command '
           'similarities. Wins, losses and ties compare the exact board outcome in seed order 731, 732 and 733.', '']
    line=shared.line
    table=shared.table
    fmt=lambda xs:' / '.join(map(str,xs))
    txt.extend(table(['Model','First','Second','Difference, pp','95% interval','Won','Lost','Tied']))
    for mode,rows in data['comparisons'].items():
        for c in rows:
            txt.append(line([mode,c['left'],c['right'],c['differencePP'],' to '.join(map(str,c['intervalPP'])),
                             *[fmt(s[k] for s in c['seeds']) for k in ('won','lost','tied')]]))
    txt.extend(['','## Exact final boards and direct calls','',
                'Accepted and Exact cover all 300 requests. The next four columns cover 250 single edits. '
                'Tools, Fields, Objects count successive requirements on the attempted direct call. '
                'From, To, Both and Reversed concern directed endpoints on the 50 connection requests. '
                'Final effects are graded independently, including the last column for the 50 two-edit messages.', ''])
    txt.extend(table(['Archive','Accepted','Exact','Tools','Fields','Objects','Exact / 250','From','To','Both','Reversed','Exact / 50']))
    checks = table(['Archive','Board / 108','Profile changed','Right','Opposite','Unscored','Single / 215','Mixed / 31','Profile changes','Board changes'])
    for key,entry in data['runs'].items():
        link = '['+key+'](../'+entry['study']+'/'+key+'/)'
        c = entry['counts']
        txt.append(line([link]+[c[k] for k in ('accepted','exact','single_tools','single_fields','single_targets',
                                             'single_exact','from','to','both','reversed','pair')]))
        q,i = entry['knowledge'],entry['interruptions']
        checks.append(line([link,i['board'],i['profileChanged'],i['right'],i['opposite'],i['unscored'],
                            q['single'],q['mixed'],q['profileChanged'],q['boardChanged']]))
    txt.extend(['','## Interruption and Knowledge checks','',
                'The first five counts are from 108 interruptions with 32 distinct drawing commands. '
                'The last four come from the 246 Knowledge conversations.', '',*checks,'',
                '## What could flatter these results?', '',
                'This follow-up was motivated by visible development results. The synthetic writing, repeated '
                'commands, shared training examples and reuse of the original backbones limit the independence '
                'of these outcomes. The single-command boards contain no history. The tests do not establish how '
                'the combined model behaves with long requests or new users.', ''])
    return '\n'.join(txt)


if __name__=='__main__':
    data = collect()
    if not shared.partial:
        shared.output(dest/'counts.json',json.dumps(data,indent=2)+'\n')
        shared.output(dest/'README.md',summary(data))
