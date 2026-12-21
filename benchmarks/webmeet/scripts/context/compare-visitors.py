"""Descriptive analysis of ten inspected development arms, resampling whole visitors."""
from pathlib import Path
import hashlib,json,random
ROOT=Path(__file__).resolve().parents[2]/'results/context'
dest=ROOT/'visitors'
jobs={'wireVSS':'8ba0ffac8f4e 22c994aa6dd8 38ce46799420 2b4f187702a4 4031f9c547c0',
      'toolVSS':'364f2c1206a8 364f2c1206a8 0b99b837bf9a c593a4478dee b009525f1a91'}
arms=['full','state','adjacent','lexical','withoutKinds']
lines=['# Development interviews and matched direction estimates','',
       '108 fictional visitors with five scheduled replies each. The reader and question schedule are shared. These are visible data. Only the first two toolVSS arms were in the [initial registration](preregistration.md). All further comparisons and intervals here are exploratory. Each cell for a prefix gives correct directions over attempts on the intended axis, accumulated across visitors. Coverage counts all 540 scheduled replies, including blocked replies. The comparator always picks the more frequent training direction for that axis and is scored on exactly the same replies.','',
       '| Policy | After 1 | After 2 | After 3 | After 5 | Coverage | Majority after 5 | No estimate | Blocked | Extra | Job |',
       '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|']
question=['# Paired short replies','',
          'Each of the [16 development replies](../../../cases/context/questions.jsonl) occurs after two distinct real questions, in fresh sessions. Each decision sees the active question record. This tests whether the question changes the answer appropriately. It cannot isolate use of syntax from the typed axis. rVSS gpu-d079834cdd6d, wireVSS gpu-57c1b437665f and toolVSS gpu-303527cdce85.','',
          '| Policy | Axis / 32 | Correct / 32 | Both correct / 16 | Failures |',
          '|---|---:|---:|---:|---:|']
intervals=[]
for mode,ids in jobs.items():
    for arm,job in zip(arms,ids.split(),strict=True):
        name=f'{mode}-{arm}'
        summary=json.loads((dest/(name+'.summary.json')).read_text())
        data=(dest/(name+'.jsonl')).read_bytes()
        assert hashlib.sha256(data).hexdigest()==summary['results']
        vis=[json.loads(s) for s in data.splitlines()]
        assert len(vis)==108==len(set(v['id'] for v in vis))
        cols=[]
        for prefix in summary['prefixes']:
            r=prefix['reply']
            assert prefix['k']*108==r['scheduled']==r['scored']+r['blocked']+r['noEstimate']
            cols.append(str(r['correct'])+'/'+str(r['scored']))
        cols.extend([str(r['scored'])+'/540',str(r['majorityCorrectScored'])+'/'+str(r['scored']),
                     str(r['noEstimate']),str(r['blocked']),str(r['extraScores']),'gpu-'+job])
        lines.append('| ['+name+']('+name+'.jsonl) | '+' | '.join(cols)+' |')
        diff=[]
        for v in vis:
            attempts=[t for t in v['turns'] if t['score'] is not None]
            diff.append((sum(int((t['score']-3)*t['expected']['direction']>0)-
                             int(t['majority']==t['expected']['direction']) for t in attempts),len(attempts)))
        d=sum(j for j,n in diff)
        assert d==r['correct']-r['majorityCorrectScored'] and sum(n for j,n in diff)==r['scored']
        rng=random.Random(731)
        draws=[]
        for _ in range(10000):
            sample=rng.choices(diff,k=len(diff))
            n=sum(v for _,v in sample)
            if n:draws.append(100*sum(x for x,_ in sample)/n)
        draws.sort()
        low,high=(draws[int(p*(len(draws)-1))] for p in [.025,.975])
        intervals.append(f'| {name} | {100*d/r["scored"]:+.2f} | {low:+.2f} to {high:+.2f} | {10000-len(draws)} |')
        item=json.loads((ROOT/'questions'/(name+'.json')).read_text())
        assert item['weights']==summary['weights']
        q=item['summary']
        question.append(f'| [{name}]({name}.json) | {q["axisObserved"]} | {q["directionCorrect"]} | {q["bothDirections"]} | {q["failures"]} |')
lines.extend(['','## Direction accuracy above the matched majority, percentage points','',
              'Paired percentile intervals resample 108 whole visitors with replacement, 10,000 draws with seed 731. Report the 2.5th to 97.5th percentiles of the valid draws. Empty draws have no estimates. These intervals omit variation across training seeds, model selection and author styles. They do not establish performance on a sealed set.','',
              '| Policy | Difference | Interval | Empty draws |','|---|---:|---:|---:|',*intervals,
              '', 'Every summary JSON contains separate active profile snapshots, reader failures, missing follow-ups, input lengths, archive hashes and committed calls. A follow-up is supplied by the real question tool after the model asks. The topic schedule is controlled, so results do not measure free selection of the next question.'])
for folder,content in [(dest,lines),(ROOT/'questions',question)]:
    (folder/'README.md').write_text('\n'.join(content)+'\n')
