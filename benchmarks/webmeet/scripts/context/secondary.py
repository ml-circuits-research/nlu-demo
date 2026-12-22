"""Offline cross-check of additional observations against two readers of the same reply."""
import json
import sys
from collections import Counter, defaultdict
from hashlib import sha256
from pathlib import Path
from statistics import mean

base = Path(__file__).resolve().parents[2]
root = base / 'results/context/next-visitors'
folder = base.parents[2] / 'sop-llm-dataset/datasets/common/simulation/tables/tables-v1/group-036'
digest = lambda p: sha256(p.read_bytes()).hexdigest()
rows = lambda p: map(json.loads, p.read_bytes().splitlines())
manifest = json.loads((root / 'report.json').read_bytes())
ledger = folder / 'evidence.jsonl'
assert digest(ledger) == manifest['evidence'] == '19cd346f0a4c68be00098fd7da24ed58f847623a47758fb15fd77091a4fa50cc'
jobs = {
    'toolVSS-interleaved-sum': 'gpu-9563cc4fde09', 'wireVSS-interleaved-copied': 'gpu-0f4b41d073f5',
    'toolVSS-refit16-sum': 'gpu-7c434ec30a4a', 'wireVSS-refit16-copied': 'gpu-9ccd20b2cec9',
    'toolVSS-control16-sum': 'gpu-c27fe1798bac', 'wireVSS-control16-copied': 'gpu-12fae8463670',
    'toolVSS-abstain16-sum': 'gpu-eb64e1be2be9', 'wireVSS-abstain16-copied': 'gpu-883336ca7709',
}
assert set(jobs) == set(manifest['results']) - {'words'}
refs, evidence, groups = {}, {}, defaultdict(list)
for row in rows(ledger):
    key = (row['visitor'], row['id'])
    assert key not in refs
    claims = {}
    for c in row['claims']:
        if c['primary'] or not c['complete'] or c['pair'] != 'agree':
            continue
        assert c['axis'] != row['id'] and c['axis'] not in claims
        assert c['value'] in (1, 2, 4, 5)
        sign = 1 if c['value'] > 3 else -1
        assert sign == c['opusDirection'] and sign * (c['score'] - 3) > 0
        if c['sheet'] is not None:
            assert c['solVsSheet'] == c['opusVsSheet'] == 'agree'
        claims[c['axis']] = sign
    evidence[key] = row
    refs[key] = claims
    groups[(row['id'], row['length'])].append(key)
assert len(refs) == 1080
freq = Counter(x for ref in refs.values() for x in ref.values())
out = dict(split='train', ledger=digest(ledger), positives=freq[1], negatives=freq[-1], policies={})
table = ['# Extra observations in single answers', '',
    'Post-hoc analysis on 20 training-side visitors, 54 separate real tool questions per person. '
    'Policies trained through visitor 16. Same 1,080 replies as the [primary analysis](README.md). '
    'Keep only secondary claims marked complete and agreed by SOL and Opus on this reply, consistent '
    'with the sheet where assigned. The first reader proposed the dimensions. Missing labels are unknown. '
    'Never count a match from a different turn as correct. Errors and programs above 20 decisions earn no hits. '
    'No hidden inputs or new model calls. [Raw counts, jobs and per-visitor results](secondary.json).', '',
    f'Agreed additional directions in the labels: {freq[1]} high and {freq[-1]} low. '
    'Hits counts exact axis and direction. Opposite counts the right axis and the wrong direction. '
    'Unknown counts committed extra observations outside this incomplete reference. High and low hits '
    'are split because the panel is strongly skewed.', '',
    '| Policy | Extra | High | Low | Hits | High hits | Low hits | Opposite | Unknown | Over 20 |',
    '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|']
paired = ['## Does the individual answer matter?', '',
    'Compare with the expected number of hits after exchanging the reference with another visitor who '
    'answered the same question in the same length class. Average over all such other visitors per trial. '
    'Use only rows that have a peer, including failures, for both columns. Differences may reflect the '
    'writers or readers. The comparison measures a dependency, without validating any personality claim.', '',
    '| Policy | Cases | Actual hits | Other visitors |', '|---|---:|---:|---:|']
for name, job in jobs.items():
    source = root / (name + '.jsonl')
    info = manifest['results'][name]
    assert digest(source) == info['raw']
    seen, visitors, axes = set(), defaultdict(Counter), Counter()
    for row in rows(source):
        key = (row['visitor'], row['axis'])
        assert key not in seen and row['input'] == evidence[key]['replyHash']
        assert row['weights'] == info['weights'] and row['split'] == 'train'
        seen.add(key)
        cnt = visitors[key[0]]
        cnt['cases'] += 1
        too_long = (row['decisions'] or 0) > 20
        cnt['over20'] += too_long
        obs = [] if too_long or row['error'] else row['observations']
        assert len(obs) == len({o['axis'] for o in obs})
        extra = {o['axis']: (o['score']>3)-(o['score']<3) for o in obs if o['axis'] != key[1]}
        for axis, value in extra.items():
            axes[axis] += 1
            cnt['extra'] += 1
            pole = {-1:'low', 0:'neutral', 1:'high'}[value]
            cnt[pole] += 1
            if axis not in refs[key]:
                cnt['unknown'] += 1
            elif refs[key][axis] == value:
                cnt['hits'] += 1
                cnt[pole+'Hits'] += 1
            elif value:
                cnt['opposite'] += 1
            else:
                cnt['neutralKnown'] += 1
        peers = [k for k in groups[(key[1], evidence[key]['length'])] if k != key]
        if peers:
            def hits(k):
                return sum(refs[k].get(a)==v for a,v in extra.items())
            cnt['matched'] += 1
            cnt['matchedHits'] += hits(key)
            cnt['other'] += mean(hits(k) for k in peers)
    assert seen == set(refs) and len(visitors) == 20
    total = Counter()
    for part in visitors.values():
        total.update(part)
    assert total['extra'] == sum(total[x] for x in ('unknown','hits','opposite','neutralKnown'))
    out['policies'][name] = dict(job=job, raw=info['raw'], weights=info['weights'], total=total,
                                 visitors=visitors, extraByAxis=axes)
    fields = ['extra','high','low','hits','highHits','lowHits','opposite','unknown','over20']
    table.append(f'| [{name}]({source.name}) | ' + ' | '.join(str(total[k]) for k in fields) + ' |')
    paired.append(f"| {name} | {total['matched']} | {total['matchedHits']} | {total['other']:.2f} |")
for ext, content in [('json',json.dumps(out,indent=2,sort_keys=True)), ('md','\n'.join(table+['']+paired))]:
    dest = root / ('secondary.' + ext)
    if '--check' in sys.argv:
        assert dest.read_text() == content + '\n'
    else:
        with dest.open('x') as file:
            file.write(content + '\n')
