"""Use the exact review script with the candidate training shards, excluding visitors."""
import json
import subprocess
import sys
from hashlib import sha256
from pathlib import Path
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[2]
WORK = ROOT.parents[2]
SCRIPT = WORK / 'wireVM-webmeet/tools/pattern-overlap.py'
DATA = WORK / 'sop-llm-dataset/datasets'
files = ['diagram/joint-v1/train.jsonl','diagram/joint-v1/links.jsonl',
         'profiling/joint-v1/memory.jsonl','knowledge/joint-v1/train.jsonl']


def source(path):
    return dict(file=str(path.relative_to(WORK)), sha256=sha256(path.read_bytes()).hexdigest())


def write(path, texts):
    entries = [t.replace('\r', ' ').replace('\n', ' ') for t in texts]
    path.write_text(''.join(t+'\n' for t in entries), encoding='utf-8')
    return len(entries)


def cases(path):
    data = path.read_text()
    sessions = json.loads(data) if path.suffix == '.json' else map(json.loads, data.splitlines())
    for session in sessions:
        for turn in session['turns']:
            if path.name != 'tours.json' or (turn['module'] == 'diagram' and 'say' in turn):
                yield turn['say']


with TemporaryDirectory() as d:
    train, test = Path(d)/'train.txt', Path(d)/'test.txt'
    rows = write(train, (json.loads(line)['text'] for f in files
                         for line in (DATA/f).read_text().splitlines()))
    report = dict(script=source(SCRIPT), candidates=[source(DATA/f) for f in files],
                  count=rows, comparisons=[])
    for name in ('stories/tours.json','model-only/visitors.json','credibility/drawing.jsonl'):
        path = ROOT / 'cases' / name
        write(test, cases(path))
        result = subprocess.check_output([sys.executable, SCRIPT, train, test], text=True)
        report['comparisons'].append(dict(**source(path), output=result.strip()))
    print(json.dumps(report, indent=2))
