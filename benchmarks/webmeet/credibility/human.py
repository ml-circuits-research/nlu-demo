"""Select first turns by input alone, before reading any candidate reply. Do not publish source text."""
from pathlib import Path
import hashlib, sys, csv, json, re, tarfile, io

out=Path(sys.argv[1])
def digest(b): return hashlib.sha256(b).hexdigest()
def sample(pool):
    seen=set()
    selected=[]
    for case in sorted(pool,key=lambda c:digest(('webmeet-human-v1/'+c['id']).encode())):
        text=case['turns'][0]['say']
        if not (34<=len(text)<=210 and '?' not in text and re.search(r'\b(i|my|we|our)\b',text,re.I)):continue
        if text.lower() in seen:continue
        seen.add(text.lower())
        selected.append(case)
        if len(selected)==60:break
    assert len(selected)==60
    return selected
def record(key,say,reply):
    assert say and reply
    return {'id':key,'turns':[{'say':say,'reference':reply}]}
p=out/'people.json'
assert digest(p.read_bytes())=='cb7ed87a0724498ac7de420967ea707d0159cd2b88091e9810e01169e85f2758'
persona=sample([record('persona-'+str(i),*entry['utterances'][1]['history'][:2]) for i,entry in enumerate(json.loads(p.read_text())['valid'])])
e=out/'empathy.tgz'
assert digest(e.read_bytes())=='56f234d77b7dd1f005fd365bb17769cfe346c3c84295b69bc069c8ccb83be03d'
dialogs={}
with tarfile.open(e) as archive:
    for row in csv.DictReader(io.TextIOWrapper(archive.extractfile('empatheticdialogues/test.csv'))):
        if row['context'] in ('proud','content','excited','joyful','confident','hopeful','anticipating','grateful','prepared','impressed'):
            dialogs.setdefault(row['conv_id'],[]).append(row['utterance'].replace('_comma_',','))
empathy=sample([record('empathetic-'+key,*v[:2]) for key,v in dialogs.items() if len(v)>=2])
chosen=persona+empathy
(out/'human.jsonl').write_text(''.join(json.dumps(x,ensure_ascii=False)+'\n' for x in chosen))
print(len(chosen),digest((out/'human.jsonl').read_bytes()))
