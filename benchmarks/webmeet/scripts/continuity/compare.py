"""Locate the first changed score in each panel. Compare both paths to the published implementation."""
import gzip,json,sys,os,subprocess,tempfile
from pathlib import Path
from run import HERE,generated
from sol import selected

ROOT=HERE.parents[4]
PUBLISHED='915f6d107eb2a54760962da74f52c6314307fadf'
MOVED='06b29eb2559f1ec53e71f6a90630b1c3a672c4d9'
RESULTS=HERE.parents[1]/'results/continuity'

def traces(folder,panel,mode):
    with gzip.open(RESULTS/folder/f'{panel}-{mode}.jsonl.gz') as f:
        for line in f:yield json.loads(line)

def firsts(mode):
    for panel,folder in [('sol','before-fix'),('generated','before-fix')]:
        changes={}
        cases={}
        for a,b in zip(traces(folder,panel,mode),traces('full-state',panel,mode),strict=True):
            assert all(a[k]==b[k] for k in ['session','source','turn','domain','text'])
            for k in (['own','prepared'] if panel=='sol' else ['own']):
                left,right=(a,b) if k=='own' else (a[k],b[k])
                if a['example']=='context' or left['ok']==right['ok']:continue
                key=(a['domain'],k)
                changes[key]=changes.get(key,0)+1
                cases.setdefault(key,(a,b))
        for group in (generated() if panel=='generated' else selected()):
            for key,(a,b) in list(cases.items()):
                if (group[0]['source'],group[0]['session'])!=(a['source'],a['session']):continue
                assert group[a['turn']]['text']==a['text']
                yield dict(mode=mode,domain=key[0],history=key[1],changes=changes[key],before=a,after=b,
                           rows=group[:a['turn']+1])
                cases.pop(key)
        assert not cases

def checkout(path,repo,revision,*parts):
    with subprocess.Popen(['git','-C',ROOT/repo,'archive',revision,*parts],stdout=subprocess.PIPE) as source:
        subprocess.run(['tar','-xf','-','-C',path],stdin=source.stdout,check=True)
        assert source.wait()==0

if __name__=='__main__':
    with tempfile.TemporaryDirectory() as work:
        checkout(work,'nlu-demo',PUBLISHED,*['docs/model-comparison/'+f for f in
            ('browser','experiments','sopworld','manifest.json','build/nlu/morph.mjs','build/sql/sql.mjs')])
        checkout(work,'wireVM-webmeet',MOVED,'wireVMTools','models')
        for mode in sys.argv[1:] or ['toolVSS','wireVSS']:
            cases=list(firsts(mode))
            print(mode,[(c['domain'],c['history'],c['changes']) for c in cases],flush=True)
            report=subprocess.check_output(['node',HERE/'compare.mjs',work,mode],
                input=json.dumps(cases).encode(),env={**os.environ,'SOP_LLM_DATASET':str(ROOT/'sop-llm-dataset')})
            with (RESULTS/'full-state'/f'first-differences-{mode}.json').open('xb') as f:f.write(report)
