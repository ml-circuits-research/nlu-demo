"""Explain existing factual runs with successful earlier decisions. Offline only."""
from collections import Counter
from hashlib import sha256
from pathlib import Path
import json

ROOT = Path(__file__).resolve().parents[3]
LOGS = ROOT / 'results/context/stories35/controls'
DEST = ROOT / 'results/context/mass38/strict54/knowledge.json'
MODES = ('toolVSS', 'wireVSS')
EARLIER = ('names', 'authored', 'balanced45')
TOOLS = ['tool.knowledge-find', 'tool.knowledge-get']
files = {}


def read(path):
    data = path.read_bytes()
    files[str(path.relative_to(ROOT))] = sha256(data).hexdigest()
    return list(map(json.loads, data.splitlines()))


def success(t, question):
    return bool(t['invoked'] and t['status'] == 'accepted' and t['raw'] == question['answer']
                and t['knowledge'] and t['sources'])


def signature(t):
    if [c['type'] for c in t.get('calls', [])] != TOOLS:
        return None
    return tuple((i, k, v) for i, call in enumerate(t['calls']) for k, v in sorted(call['args'].items()))


def classify(turn, reference):
    actual = signature(turn)
    if not reference:
        return 'no prior success'
    if len(reference) != 1:
        return 'conflicting successful calls'
    if not actual:
        return 'different operations'
    known = next(iter(reference))
    diff = sorted({key for i, key, value in set(known) ^ set(actual)})
    if diff == ['query']:
        before, after = [next((v for i, k, v in sig if i == 0 and k == 'query'), '')
                         .removeprefix('literal.').split('_20') for sig in (known, actual)]
        if len(after) > len(before) and after[-len(before):] == before:
            return 'query only, extra prefix'
        if len(after) < len(before) and before[-len(after):] == after:
            return 'query only, missing prefix'
        return 'query only, other'
    return ' + '.join(diff) or 'same arguments'


def main():
    questions = read(ROOT / 'cases/conversations/knowledge.jsonl')
    panels = {}
    for mode in MODES:
        for stage in (*EARLIER, 'lookup', 'relabel54'):
            panel = read(LOGS / f'{mode}-mass38-{stage}-731/knowledge.jsonl')
            assert len(panel) == len(questions)
            panels[mode, stage] = panel
    groups = {}
    for mode in MODES:
        for stage in ('lookup', 'relabel54'):
            summary, errors, failures = Counter(), Counter(), []
            for i, case in enumerate(questions):
                if len(case['turns']) != 1:
                    continue
                question = case['turns'][0]
                assert '[' in question['answer']
                current = panels[mode, stage][i]
                assert all(p[i]['id'] == case['id'] and p[i]['turns'][0]['say'] == question['say']
                           and p[i]['reader'] == current['reader'] for p in panels.values())
                t = current['turns'][0]
                if success(t, question):
                    summary['correct'] += 1
                    continue
                refs = {}
                for other in MODES:
                    for earlier in EARLIER:
                        prev = panels[other, earlier][i]['turns'][0]
                        if success(prev, question) and signature(prev):
                            refs.setdefault(signature(prev), []).append(other + '-' + earlier)
                reason = classify(t, refs)
                summary[reason] += 1
                errors[t['error'] or 'unsupported answer'] += 1
                failures.append(dict(id=case['id'], reason=reason, error=t['error'],
                                     comparisonRuns=list(refs.values())))
            assert sum(summary.values()) == 215
            groups[mode + '-' + stage] = dict(counts=summary, executorErrors=errors, failures=failures)
            print(mode, stage, dict(summary))
    text = json.dumps(dict(files=files, groups=groups), indent=2) + '\n'
    if DEST.exists():
        assert text == DEST.read_text()
    else:
        with DEST.open('x') as output:
            output.write(text)


if __name__ == '__main__':
    main()
