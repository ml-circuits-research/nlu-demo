"""Recover the immutable, independently reviewed Sol selection from its public traces."""
from collections import defaultdict
import csv,gzip,io,json,sys
from hashlib import sha256
from pathlib import Path
from data import ROOT

sys.path.append(str(Path(__file__).resolve().parents[5]/'wireVM-webmeet/history/experiments/simulated_conversation'))
from archive import original

SOURCE='simulated-conversation-human-sol-new-dialogue-transfer-v1'
BANK=ROOT/'datasets/misc/assistant'
ORIGINAL=BANK/SOURCE
REVIEW=BANK/'simulated-reviews-v1'/SOURCE
def read(path,digest):
    raw=gzip.decompress(path.read_bytes()) if path.suffix=='.gz' else path.read_bytes()
    if sha256(raw).hexdigest()!=digest:
        raise ValueError('Changed Sol evaluation input '+str(path))
    return raw.decode()

def rows(path,digest):
    return csv.DictReader(io.StringIO(read(path,digest)))

def selected():
    review=json.loads(read(REVIEW/'review.json','ef9710f01328d59afd975eaa7e859c5490478be4e7f10029479a26402f1a4140'))
    assert review['purpose']=='evaluation' and review['source']==SOURCE
    votes={(v['session'],v['turn']):v['verdict'] for v in rows(REVIEW/'verdicts.csv.gz',review['sha256'])}
    tags=defaultdict(set)
    for t in rows(REVIEW/'tags.csv',review['tags_sha256']):
        tags[t['session'],t['turn']].add(t['category'])
    blocked=set()
    candidates=defaultdict(list)
    sessions=defaultdict(list)
    for part in rows(ORIGINAL/'manifest.csv',review['manifest']):
        if not part['part'].startswith('turns/'):continue
        for r in rows(ORIGINAL/part['part'],part['sha256']):
            r={k:original(v) for k,v in r.items()}
            if r['reader_error'] or r['error']:continue
            sid=r['session']
            vote=votes.pop((sid,r['turn']))
            if vote=='reject':blocked.add(sid)
            if sid in blocked:continue
            assert vote in ('accept','context') and r['response'].strip()
            group=sessions[sid]
            entry=dict(module='simulated',source=SOURCE,session=sid,turn=len(group),originalTurn=int(r['turn']),
                       text=r['text'],syntax=r['syntax'],calls=r['program'],expected=r['response'],example='context')
            group.append(entry)
            if vote=='accept':
                assert tags[sid,r['turn']]
                candidates[r['public_context']].append((entry,r['after']))
    # In this edition the only collisions are identical first turns with
    # identical programs and effects. The historical tie-break is lexical ID.
    assert not votes and len(candidates)==515 and sum(map(len,candidates.values()))==518
    for identical in candidates.values():
        assert len({(e['calls'],e['expected'],s) for e,s in identical})==1
        if len(identical)>1:assert all(e['turn']==0 for e,s in identical)
        winner=min((e for e,s in identical),key=lambda e:(e['session'],e['turn']))
        winner['example']='target'
    assert sum(map(len,sessions.values()))==638
    for group in sessions.values():
        assert any(e['example']=='target' for e in group)
        yield group
