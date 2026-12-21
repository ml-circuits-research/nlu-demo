"""Audit the published splits without reading anything from the retired repository."""
from pathlib import Path
import csv, gzip, json
here = Path(__file__).resolve().parents[2]
data = here.parents[2] / 'sop-llm-dataset' / 'datasets'
for suite, module in [('implicit','profiling'),('identity','profiling'),('knowledge','knowledge'),('paired','common')]:
    source = data/module/'assistant/editor-capabilities-v1'/suite
    def read(split):
        turns = {}
        for path in sorted(source.glob(split+'-*.csv.gz')):
            with gzip.open(path, 'rt', encoding='utf8') as stream:
                for row in csv.DictReader(stream):
                    assert row['split'] == split
                    turns.setdefault(row['session'], []).append(dict(say=row['text'], answer=row['expected']))
        assert turns
        return turns
    train, test = read('train'), read('test')
    cases = [json.loads(line) for line in (here/'cases'/'conversations'/(suite+'.jsonl')).read_text().splitlines()]
    assert cases == [dict(id=k, turns=v) for k,v in test.items()]
    history = lambda seq: tuple(t['say'] for t in seq)
    seen = {history(v) for v in train.values()}
    seen_turns = {line for seq in seen for line in seq}
    overlap = sum(history(v) in seen for v in test.values())
    repeated = sum(t['say'] in seen_turns for v in test.values() for t in v)
    print(suite, len(test), 'sessions,', overlap, 'full transcripts also in train,', repeated, 'turns also in train')
