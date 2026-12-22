"""Inspect paired changes after binding transfer with no checkpoint selection."""
from pathlib import Path
import sys,json
scripts=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(scripts/'order32'))
import summary
common=summary.common
dest=common.web/'results/context/transfer33'
ledger=common.repo/'tests/lineage/simulation/transfer33'
direct=common.read(dest/'direct.json')
report={'runs':{},'deltas':{}}
text=['# Learned argument transfer after training on two edits','',
      'All requests were visible during development. The starting boards, commands, grading criteria and comparison seeds stay fixed. The operation and STOP weights are unchanged within each comparison. Subsequent decisions can still change because the model receives the calls it chose. [Protocol](https://github.com/ml-circuits-research/wireVM-webmeet/tree/main/tests/lineage/simulation/transfer33) · [Raw comparisons](summary.json) · [pworker IDs](jobs.json)','']
for mode,ctx in [('toolVSS','sum'),('wireVSS','copied')]:
    parent=mode+'-input1-'+ctx
    base=common.base/parent
    h=common.original[parent]['sha256']
    ref=common.records(base,'diagram',300,h)
    prior=common.records(base,'interruptions',108,h)
    for study,arm in [('order32','scene'),('order33','request')]:
        pair={'before':[],'after':[]}
        title=mode+' '+study
        text+=['## '+title,'']+common.table(['Seed and model','Single / 250','Pair / 50','Arrow endpoints / 50','Arrow effect / 50','All / 300','Knowledge / 215','Mixed / 31','Return and board / 108'])
        for seed in common.seeds:
            before=f'{mode}-{study}-{arm}-{seed}'
            after=f'{mode}-transfer33-{study}-{seed}'
            metadata=common.read(ledger/(after+'.json'))
            assert metadata['source']==before and metadata['params']['seed']==seed
            sources=common.repo/'tests/lineage/simulation'/study
            older=common.read(sources/(before+'.json'))
            assert metadata['params']['continued']==older['sha256']
            for stage,name,folder,record in [('before',before,common.web/'results/context'/study/before,older),
                                              ('after',after,dest/after,metadata)]:
                rows=direct[name]
                common.direct[name]=rows['single']
                score=common.score(folder,record['sha256'],ref,prior)
                arrows=[q for q in rows['single'] if q['group']=='connect']
                assert len(arrows)==50
                assert sum(q['exact'] for q in rows['pair'])==score['counts']['pair']
                counts=dict(arrowEndpoints=sum(q['targets'] for q in arrows),arrowEffects=sum(q['exact'] for q in arrows))
                report['runs'][name]={**score,**counts}
                pair[stage].append({**rows,'connect':arrows})
                path='../'+study+'/'+name if stage=='before' else name
                text.append(common.line([f'[{seed} {stage}]({path}/diagram.jsonl)',score['counts']['single_exact'],
                     score['counts']['pair'],counts['arrowEndpoints'],counts['arrowEffects'],score['counts']['exact'],
                     score['knowledge']['single'],score['knowledge']['mixed'],score['interruptions']['returnAndBoard']]))
        delta={k:summary.paired(pair,'after','before',k) for k in ['pair','single','connect']}
        report['deltas'][title]=delta
        text+=['','Changes in percentage points, with paired 95% intervals over commands and three training orders.','']
        for k,q in delta.items():
            text.append(f"* {k} {q['percentagePoints']} pp {q['interval']}")
        text+=['']
text+=['## What could flatter this result','',
       'The expanded projection uses the same source diagrams that trained the operation weights. Reusing them can favor familiar styles. This comparison also changes the amount of pointer supervision and the alternatives used for fitting. These public diagnostics cannot certify transfer to novel, long or crowded diagrams.','']
common.output(dest/'summary.json',json.dumps(report,indent=2)+'\n')
common.output(dest/'README.md','\n'.join(text))
