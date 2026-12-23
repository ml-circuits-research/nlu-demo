"""A drawing judged by its steps, not as all or nothing.
usage: steps.py CASES.jsonl NAME=RESULT.json [NAME=RESULT.json ...]      CASES is - for the test of changes to a prepared drawing
RESULT.json is the table written by evaluate.sh. A step is one node or one arrow that the expected drawing adds to
the starting one or takes away from it. Where a case states colours and shapes, and in the test of changes, it is
also a colour, a shape, a size or a name.
  succeeded  the requested step is on the drawing
  ignored    the requested step is missing and nothing stands in its place
  wrong      something else was done: a node or an arrow that was not asked for (a wrong name and a reversed
             arrow are of this kind), or a part of the starting drawing that is gone
The three shares add up to 100. Score = succeeded - wrong: 0 for doing nothing, 100 for a perfect drawing, below 0
when more is spoilt than done. An ignored step costs nothing more than the missing point."""
import json, re, sys
norm = lambda s: re.sub(r'^(the|a|an) ', '', (s or '?').lower().strip())
def steps(case, row):
    old, was, nodes, arrows = case; got, links = set(row['got']), set(row['links'])
    done = ignored = wrong = 0
    for start, want, now in ((old, nodes, got), (was, arrows, links)):
        add, drop = want-start, start-want
        made = len(add & now)+len(drop-now); missing = len(add-now)+len(drop & now)
        unasked = len(now-start-want); lost = len((start & want)-now)
        done += made; wrong += unasked+lost
        # A wrong name or a reversed arrow stands in the place of a requested step: that step is wrong, not ignored.
        ignored += missing-min(len(add-now), unasked)
    # Colour and shape, where the case states them: a requested change is a step; any other change of look is wrong.
    for name, (colour, shape) in (row.get('wanted') or {}).items():
        have = row['look'].get(name)
        if have is None: continue
        for value, got_value, start_value in ((colour, have[0], 'grey'), (shape, have[1], 'rounded')):
            if value != start_value:
                if got_value == value: done += 1
                elif got_value == start_value: ignored += 1
                else: wrong += 1
            elif got_value != start_value: wrong += 1
    return done, ignored, wrong
def table(cases, results):
    yield '| Model | steps | succeeded | ignored | wrong | score | whole drawings |'
    yield '| --- | ---: | ---: | ---: | ---: | ---: | ---: |'
    for name, rows in results:
        d = i = w = whole = 0
        for r in rows:
            # The test of changes to a prepared drawing counts its own steps: colour, shape, size, name and arrows.
            a, b, c = (r['done'], r['ignored'], r['wrong']) if 'done' in r else steps(cases[r['id']], r)
            d += a; i += b; w += c; whole += not b and not c
        t = d+i+w; pct = lambda x: round(100*x/t)
        yield f'| {name} | {t} | {pct(d)}% | {pct(i)}% | {pct(w)}% | {pct(d)-pct(w)} | {whole} of {len(rows)} |'
def read(path):
    cases = {}
    for l in open(path):
        q = json.loads(l); edge = lambda e: '>'.join(map(norm, e))
        cases[q['id']] = ({norm(n) for n in q['board']['nodes']}, {edge(e) for e in q['board']['edges']}, {norm(n) for n in q['nodes']}, {edge(e) for e in q['edges']})
    return cases
if __name__ == '__main__':
    print('\n'.join(table({} if sys.argv[1] == '-' else read(sys.argv[1]), [(x.split('=', 1)[0], json.load(open(x.split('=', 1)[1]))['rows']) for x in sys.argv[2:]])))
