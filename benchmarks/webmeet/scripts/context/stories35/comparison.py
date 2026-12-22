"""Recount all measured story continuations and independent control panels, without inference."""
import json,sys
from pathlib import Path
from itertools import product
from collections import Counter
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here.parent/'fit31'))
import report as common
from report import read,sha,records,rows,base,original,knowledge,interruptions
site=here.parents[2]
repo=site.parents[2]/'wireVM-webmeet'
dest=site/'results/context/stories35'
check=read(site/'cases/context/stories35/check.json')
def save(path,body):
    if '--check' in sys.argv or path.exists():assert path.read_text()==body,path
    else:
        with path.open('x') as f:f.write(body)
def controls(path,digest,ref,full=True):
    data=records(path,'diagram',300,digest)
    tests=records(base/ref,'diagram',300,original[ref]['sha256'])
    for trial,prior in zip(data,tests,strict=True):
        common.same(trial,prior,['id','group','mode','condition','script','cache','syntax','before','fixtureSha256','casesSha256','deltaSha256'])
        if trial['pass']:assert trial['accepted'] and trial['invoked'] and not trial['profileChanged'] and trial['effect']
    result={'short':sum(t['pass'] for t in data),'diagramDigest':sha(path/'diagram.jsonl')}
    if full:
        prior=records(base/ref,'interruptions',108,original[ref]['sha256'])
        result.update(interruptions=interruptions(path,digest,prior),knowledge=knowledge(path,digest),
                      mixedDigest=sha(path/'interruptions.jsonl'),knowledgeDigest=sha(path/'knowledge.jsonl'))
    return result
def study(name,mode,ref,variant):
    folder=dest/'runs'/name
    a=read(folder/'summary.json')
    study='source36' if variant=='source' else 'stories35'
    manifest=(repo/'tests/lineage/simulation'/study if variant else repo/'models'/mode/'weights/candidates/stories35')/(name+'.json')
    info=read(manifest)
    assert a['weights']==info['sha256'] and a['mode']==mode and a['completions']==168
    assert info['params']['source']==original[ref]['sha256']
    assert a['proof']==check['proof'] and a['record']==sha(here/'record.mjs') and a['scorer']==sha(here/'score.mjs')
    assert a['log']==sha(folder/'observed.jsonl.gz') and a['grades']==sha(folder/'grades.jsonl')
    grades=rows(folder/'grades.jsonl')
    assert len(grades)==168
    result=dict(weights=a['weights'],grades=a['grades'],observed=a['log'])
    for h in ('own','prepared'):
        r=[x for x in grades if x['history']==h]
        assert len(r)==len({t['id'] for t in r})==84 and sum(q['count'] for q in r)==299
        data=a[h]['turns']
        for k,f in [('exact','pass'),('effects','matched'),('orderedOperations','opOverlap'),('orderedCalls','callOverlap'),('firstVote','firstVote'),('firstCall','firstCall')]:
            assert sum(x[f] for x in r)==data[k]
        result[h]=dict(turns=data,opening=a[h]['opening'],conversations=a[h].get('conversations'),
                 firstMismatch=Counter(q['divergence'] or 'none' for q in r))
    result.update(controls(dest/'controls'/name,a['weights'],ref,not variant))
    return result
def main():
    out={}
    main=['# Conversation training and its controls','',
          'All 14 [conversations](../../../cases/context/stories35/messages.jsonl) and all 300 [short edits](../../../cases/context/clutter/requests.jsonl) are visible development cases. Same 2,488 initial contexts in both arms. Rehearsal repeats the earlier request. Expanded examples ask for a different end state. The matched training runs use three passes, seeds 731–733, the real board and both speakers in order. There are 12,300 versus 11,805 decisions including STOP per pass. The controls are independent. [Raw runs](runs/) · [Controls](controls/) · [Jobs](continuations-jobs.json) · [Counts and hashes](continuations.json)','',
          '## Long requests','',
          'Each pair shows autonomous / correct prefix. The first two columns count first choices on 84 turns. The next three count ordered matches and observed changes among 299 requested effects. A whole turn requires a correct resulting board. The last columns count complete turns, complete conversations and separately the 300 single-message commands on six nodes.','']
    head=['| Archive | First tool | First call | Tools | Calls | Effects | Whole /84 | Stories /14 | Short /300 |','|---|---:|---:|---:|---:|---:|---:|---:|---:|']
    main+=head
    other=['## Retention after training on drawing alone','',
           'Separate outcomes on the original factual questions and interview interruptions. An interruption is counted when the board matches and no profile data was changed. A correct return means the next response scores the expected direction.','',
           '| Archive | One question /215 | Multiple /31 | Interruption /108 | Right return /108 | Opposite | Unscored |','|---|---:|---:|---:|---:|---:|---:|']
    variants='--attachments' in sys.argv
    extra=['# Additional learned argument scores','',
          'These are opt-in experimental model parameters. Compare each row with the unmodified expanded archive of the same architecture and seed. [Source feature data](source-jobs.json) · [Object projections](linked-jobs.json) · [Raw measurements](attachments.json)','',
          'Full and repeat use the same scoring architecture for object addresses with the two training schedules. Counted additionally sees how often a candidate has been used in each argument slot. Source learns to select dynamic values, such as a label, from graph structure. Source was registered after seeing initial development errors and only runs on seed 731. No attachment runs jointly with another. Results are autonomous / prepared.','']+head
    opening=['## Opening from an empty board','',
             '| Archive | Correct first tool /14 | Correct first call /14 | Requested changes /103 | Complete /14 |','|---|---:|---:|---:|---:|']
    def link(name):return '['+name.replace('-stories35-input4','')+'](runs/'+name+'/summary.json)'
    def row(values):return '| '+' | '.join(map(str,values))+' |'
    def retention(name,data):
        k=data['knowledge'];i=data['interruptions']
        other.append(row([name,k['single'],k['mixed'],i['both'],i['right'],i['opposite'],i['unscored']]))
    for mode,ctx in [('toolVSS','sum'),('wireVSS','copied')]:
        ref=f'{mode}-input4-{ctx}'
        if not variants:
            out[ref]=controls(base/ref,original[ref]['sha256'],ref)
            retention(ref,out[ref])
        for seed in (731,732,733):
            options=[('replay',''),('backward','')] if not variants else [('backward',v) for v in ['','repeat','full','counted']+(['source'] if seed==731 else [])]
            for arm,variant in options:
                name=f'{mode}-stories35-input4-{arm}-{seed}'+('-'+variant if variant else '')
                a=out[name]=study(name,mode,ref,variant)
                def pair(f,group='turns'):return '/'.join(str(a[h][group][f]) for h in ('own','prepared'))
                linkname=link(name)
                (extra if variants else main).append(row([linkname]+[pair(f) for f in ('firstVote','firstCall','orderedOperations','orderedCalls','effects','exact')]+[a['own']['conversations']['allTurns'],a['short']]))
                op=a['own']['opening']
                opening.append(row([linkname]+[op[f] for f in ('firstVote','firstCall','effects','exact')]))
                if not variant:retention(linkname,a)
    name='attachments' if variants else 'continuations'
    table=extra+['']+opening if variants else main+['']+other+['']+opening
    table+=['','## Limits','',
      'The same messages occur across runs. Effects may be fragments of a wrong board. The prepared state removes consequences of earlier mistakes. The three training orders do not provide three independent test sets. No archive in this comparison has been promoted.','']
    save(dest/(name+'.json'),json.dumps(out,indent=2,ensure_ascii=False)+'\n')
    save(dest/(name+'.md'),'\n'.join(table))
if __name__=='__main__':main()
