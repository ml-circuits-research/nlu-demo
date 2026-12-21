"""Independently check checkpoint reports against their compressed traces and dev split."""
import gzip,json,sys
from collections import Counter
from hashlib import sha256
from pathlib import Path
from run import HERE
from data import training_groups

def verify(path):
    summary=json.loads((path/'selection.json').read_bytes())
    assert summary['split']=='dev' and not summary['probe']
    modules=set()
    for result in summary['results']:
        stream=path/result['trace']
        assert sha256(stream.read_bytes()).hexdigest()==result['traceSha256']
        correct,total=Counter(),Counter()
        sessions=0
        with gzip.open(stream) as raw:
            traces=map(json.loads,raw)
            for conversation in training_groups(['diagram','profiling','knowledge'],['dev']):
                sessions+=1
                for r in conversation:
                    t=next(traces)
                    assert (t['source'],t['session'],t['turn'])==(r['source'],r['session'],int(r['turn']))
                    assert t['decisions']>0 and isinstance(t['ok'],bool)
                    if t['ok']:assert 'error' not in t and t['decisions']==len(t['calls'])+1
                    if r.get('example')=='context':continue
                    modules.add(t['module'])
                    total[t['module']]+=1
                    correct[t['module']]+=t['ok']
            assert next(traces,None) is None
        assert sessions==summary['sessions']
        assert dict(total)==result['counts'] and dict(correct)==result['solved']
        print(summary['mode'],result['file'],dict(correct),dict(total))
    for module in modules:
        rows=summary['results']
        maximum=max(x['solved'][module] for x in rows)
        assert summary['bestByModule'][module]==[x['weights'] for x in rows if x['solved'][module]==maximum]

if __name__=='__main__':
    for path in sys.argv[1:] or [HERE.parents[1]/'results/continuity/development'/mode for mode in ('toolVSS','wireVSS')]:
        verify(Path(path))
