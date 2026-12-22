"""Verify the visible first-turn comparison, without reader or model calls."""
from hashlib import sha256
import json
from pathlib import Path
from statistics import mean, median

HERE = Path(__file__).resolve().parent
HOME = HERE.parents[5] / 'sop-llm-dataset'
DEV = HOME / 'datasets/profiling/interview-v6/development'


def read(path, expected):
    data = path.read_bytes()
    assert sha256(data).hexdigest() == expected, path
    return data


def lines(path, expected):
    return [json.loads(s) for s in read(path, expected).splitlines()]


cases = lines(HERE / 'paired.jsonl', '37c7dde241be134dbcab89533cdb42b803b9f229e84a49ffab743d94e3cb86e2')
schedule = lines(DEV / 'balanced.jsonl', '0bcce6eedd0b2c9804588daf4067870c4d0429fc52ee657b8102051ce3a38fe2')
groups = json.loads(read(HOME / 'worlds/profiling/discovery/axes.json',
                         '20b6e5db9979a7e79392c73a5f4403fe538db723d04fe0fe1e582a22ade3ab93'))
bank = {a['id']: a for group in groups for a in group['axes']}
original = [v for name, digest in [
    ('dev-a', 'f3067b4718aaf94453074ea13748c1e2a1e6656be5216eed19ec9e2754b64ca2'),
    ('dev-b', '3ee5cc2f55e76ece56aecdac944e354cd1dc8f89674b4cd045b2d2e6b86419b5'),
    ('dev-c', 'fe28dca273d1eba1629f2725c45d1811cae40fdac6ec75fb5ef66533edeb9dfb')
] for v in lines(DEV / (name + '.jsonl'), digest)]
assert len(bank) == 54 and len(cases) == len({r['id'] for r in cases}) == 108
assert {(r['axis'], r['direction']) for r in cases} == {(a, d) for a in bank for d in (-1, 1)}
for row, case, visitor in zip(cases, schedule, original, strict=True):
    first = case['turns'][0]
    assert row['id'] == case['id'] == visitor['id']
    assert all(row[k] == first[k] for k in ('axis', 'direction', 'question'))
    assert row['question'] == bank[row['axis']]['question']
    row['medium'] = visitor['answers'][0]
fresh = {' '.join(r[k].lower().split()) for r in cases for k in ('short', 'long')}
assert len(fresh) == 216
assert fresh.isdisjoint(' '.join(a.lower().split()) for v in original for a in v['answers'])
for key, bounds in [('short', (1, 12)), ('medium', (13, 65)), ('long', (66, 105))]:
    for d in (-1, 1):
        words = [len(r[key].split()) for r in cases if r['direction'] == d]
        assert len(words) == 54 and bounds[0] <= min(words) <= max(words) <= bounds[1]
        print(key, 'low' if d == -1 else 'high', len(words), min(words), median(words), max(words), round(mean(words), 2))
