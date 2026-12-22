"""Freeze exact-text overlap exclusions without showing dev text to the trainer."""
import json
import sys
from pathlib import Path
from hashlib import sha256

webmeet = Path(__file__).resolve().parents[3]
root = webmeet.parents[2]
train = root / 'sop-llm-dataset/datasets/common/simulation/batches/backward31/accepted.jsonl'
dev = webmeet / 'cases/context'
checks = [dev / 'references31/pairs.jsonl', dev / 'clutter/requests.jsonl']


def digest(path):
    return sha256(path.read_bytes()).hexdigest()


def utterances(path):
    for item in map(json.loads, path.read_bytes().splitlines()):
        if 'branches' in item:
            yield item['last']
            if item.get('detour'):
                yield item['detour']
            yield from (branch['request'] for branch in item['branches'])
        else:
            yield item['say']


def key(s):
    return sha256(' '.join(s.split()).casefold().encode()).hexdigest()


def main():
    dev_keys = {key(s) for path in checks for s in utterances(path)}
    count = 0
    hits = []
    for row in map(json.loads,train.read_bytes().splitlines()):
        assert row['split'] == 'train'
        count += 1
        if any(key(q['say']) in dev_keys for q in [*row['history'],row]):
            hits.append(dict(id=row['id'],parent=row['parent']))
    out = dict(accepted=digest(train),rows=count,
               development={str(p.relative_to(dev)):digest(p) for p in checks},
               matches=hits,excludeParents=sorted({h['parent'] for h in hits}))
    with Path(sys.argv[1]).open('x') as f:
        json.dump(out,f,indent=2)
        f.write('\n')


if __name__ == '__main__':
    main()
