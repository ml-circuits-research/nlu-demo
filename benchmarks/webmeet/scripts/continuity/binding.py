"""Compare positions in original SOP labels with the failed paired cases, offline only."""
import json
import re
from collections import Counter
from run import HERE
from data import PIN,training_groups

raw = HERE.parents[1]/'results/continuity/diagnostics/visibility.jsonl'
rows = list(map(json.loads,raw.read_text().splitlines()))
assert len(rows) == 121
labels = set()
counts = {}
for mode in ('toolVSS','wireVSS'):
    summary = Counter()
    for row in rows:
        if row['mode'] != mode:
            continue
        summary['correctPrefix'] += 1
        summary['allFourLabelsPresentOnObjects'] += all(a['visible'] for a in row['addresses'])
        summary['bothLabelsAndOnlyThosePresentInInput'] += (
            {a['label'] for a in row['addresses'] if a['inputHits']} == set(row['requested']))
        labels.update(a['label'] for a in row['addresses'])
    counts[mode] = summary

# Only inspect typed annotations. Restrict positional claims to first turns,
# where the original board and its identifiers are those used for the request.
node = re.compile(r'@(obj[0-9]+) draw\.node id="\1" label=("(?:[^"\\]|\\.)*")')
edge = re.compile(r'@t1 tool.draw-arrow from=\$(obj[0-9]+) to=\$(obj[0-9]+)')
distribution, continuation = Counter(), Counter()
positions, lengths = Counter(), Counter()
seen = set()
for group in training_groups(['diagram','profiling','knowledge'],['train']):
    first = group[0]
    if first['source'] in PIN['weak_labels']:
        continue
    for t in group:
        if t.get('example') == 'context':
            continue
        if 'tool.draw-complete-link' in t['calls'].split():
            continuation[int(t['turn'])] += 1
        if 'tool.draw-arrow' in t['calls'].split():
            lengths[int(t['turn'])] += 1
    if first.get('example') == 'context' or 'initial_world' not in first:
        continue
    items = {k:json.loads(name) for k,name in node.findall(first['initial_world'])}
    seen.update(set(items.values()) & labels)
    match = edge.fullmatch(first['calls'])
    if not match or not set(match.groups()) <= items.keys():
        continue
    distribution[len(items)] += 1
    if set(items) == {'obj1','obj2','obj3','obj4'}:
        positions['/'.join(match.groups())] += 1
print(json.dumps(dict(visibility=counts, distinctPairedLabels=len(labels),
    seenOnInitialTrainingNodes=len(seen), firstTurnSingleArrowByNodeCount=distribution,
    firstTurnSingleArrowFourConsecutiveIds=positions,
    anyArrowByZeroBasedTurn=lengths, completionByZeroBasedTurn=continuation),indent=2,sort_keys=True))
