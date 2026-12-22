"""Report request equivalence, support and rank correlations on the unchanged development data."""
from pathlib import Path
from collections import Counter
import sys,json
base=Path(__file__).resolve().parents[3]/'results/context/stories35'
load=lambda path:list(map(json.loads,(base/path).read_bytes().splitlines()))
cases=load('support-cases.jsonl')
stats=load('associations.jsonl')
lines=['# What did training show for the 84 requests?','',
       '**Training frequency is more predictive of the first tool than of a completed drawing.** All twelve unmodified continuations finished zero whole requests in autonomous state. A correlation with that outcome is undefined. We can still measure intermediate outcomes and count missing combinations.','',
       '[Visitor wording](../../../cases/context/stories35/messages.jsonl) · [Desired calls](../../../cases/context/stories35/goals.jsonl) · [One record per request](support-cases.jsonl) · [Every association](associations.jsonl) · [All continuations](continuations.md) · [300 short requests](../boardSupport36/)','',
       '## What counts as a match?','',
       'The levels are different questions. For instance a chain and a fork can share every tool code. Exact order can also hide another valid construction. All columns count requests with **at least one** matching training row. Repeating a row cannot add coverage.','',
       '| Source | Tool sequence /84 | Plus property, direction, relation /84 | Plus object relations /84 | Same relations in any order /84 | Core graph /14 |',
       '|---|---:|---:|---:|---:|---:|']
def table(cells):return '| '+' | '.join(map(str,cells))+' |'
for label,source in [('Editor inventory only','editor'),('Exchange parent stage','exchange'),('Repeated stories','replay'),('Expanded stories','backward'),('Exchange or expanded','union')]:
    def count(key):
        inputs=['backward','exchange'] if source=='union' else [source]
        if any(key not in cases[0]['support'][k] for k in inputs):return '—'
        return sum(any(r['support'][k].get(key,0)>0 for k in inputs) for r in cases)
    lines.append(table([label]+[count(k) for k in ('ops','typed','ordered','unordered','graph')]))
lines+=['','The [training census](https://github.com/ml-circuits-research/wireVM-webmeet/tree/main/tests/lineage/simulation/topology36) reports the 895,889 eligible editor rows separately. The actual exchange stage had 9,822 turns including duplicates. Counts for both story arms are per pass over 2,488 examples from 161 parents. The inherited initialization is outside this analysis. Dashes mean the older aggregate does not recover that detail.','',
        'Object relations retain operation, property, direction, relative placement, repeated targets, existing or newly emitted objects and kind. Names, colours and other assigned literal values are variables. The ordered view also preserves creation order. The unordered view relabels objects and permutes typed calls while preserving the references. It does not prove that every reordering can execute. Core graph counts only the directed connections on an initially empty board, ignoring decoration.','',
        '## Missing requests by intended change','',
        'The classification uses the expected typed state and program. Edits can serve several purposes. We assign removal before extension, extension before renaming, and renaming before styling. A change affecting an edge is counted as arrow editing when it has none of those higher-priority changes.','',
        '| Intent | Requests | Tool order seen | Same ordered relations | Same relations in any order |','|---|---:|---:|---:|---:|']
for family in sorted({t['signature']['family'] for t in cases}):
    subset=[x['support']['backward'] for x in cases if x['signature']['family']==family]
    lines.append(table([family,len(subset)]+[sum(r[k]>0 for r in subset) for k in ('ops','ordered','unordered')]))
lines+=['','## Same number of nodes, different outcome','',
        'The final two columns count **training examples**. A positive graph count can coexist with zero matches for the complete plan, for example when the visitor also requests styling.','',
        '| Opening | Intent | Directed graph after relabelling | Core graph | Ordered relations |','|---|---|---|---:|---:|']
for x in cases:
    t=x['signature']
    if t['graph']:lines.append(table([x['id'],t['family'],t['graph'],x['support']['backward']['graph'],x['support']['backward']['ordered']]))
lines+=['','## How closely does frequency track success?','',
        'Spearman rank correlation using the number of training rows with the same tools, properties, directions and relations in order, before matching object identity. The outcome is the three-seed average per request on the model’s own board. We rank ties at their midpoint. Effects and ordered matches are fractions of the individual request. Intervals are exploratory 2.5th and 97.5th percentiles from 2,000 resamples of the 14 **whole conversations**. The last column reranks within each exact requested call count, centers those ranks by count and pools the residuals.','',
        '| Policy | Outcome | Correlation | Cluster interval | Within length |','|---|---|---:|---:|---:|']
fmt=lambda x:'undefined' if x is None else f'{x:+.3f}'
for r in stats:
    if (r['history'],r['arm'],r['panel'],r['exposure'])!=('own','backward','all','typed'):continue
    lines.append(table([r['mode'],r['outcome'],fmt(r['rho']),' to '.join(map(fmt,r['interval'])) if r['interval'] else '—',fmt(r['withinLength'])]))
lines+=['','## Paired change relative to repetition','',
        'Do the requests gaining more matching examples also gain more visible effects? Both sides are differences between expanded and repeated training. Correlating those differences reduces some variation in request difficulty. Few requests change support. Even the sign depends on how we count a match.','',
        '| Policy | Match | Requests whose count changed | Correlation | Cluster interval |','|---|---|---:|---:|---:|']
for r in stats:
    if (r['history'],r['arm'],r['panel'],r['outcome'])!=('own','change','all','matched') or r['exposure'] not in ('typed','ordered','unordered'):continue
    k=r['exposure']
    lines.append(table([r['mode'],k,sum(x['support']['backward'][k]!=x['support']['replay'][k] for x in cases),fmt(r['rho']),' to '.join(map(fmt,r['interval'])) if r['interval'] else '—']))
lines+=['','## Limits and reproduction','',
        'These visible development cases, example wording and several results had already been inspected. There are many tied zeros. Some resamples have no variation and are excluded from the interval, with the valid count in the raw file. Reused parents, difficulty, repeated sequencing, reference style and role ambiguity all affect the associations. Many measures are reported. A correlation here cannot establish the effect of adding data. No case was rewritten or used to create labels.','',
        'From nlu-demo run the following commands with NumPy and the two sibling repositories. No model or network is needed.','',
        '```sh','python3 -B benchmarks/webmeet/scripts/context/stories35/support.py --check','python3 -B benchmarks/webmeet/scripts/context/stories35/support_report.py --check','python3 -B benchmarks/webmeet/scripts/context/stories35/comparison.py --check','python3 -B benchmarks/webmeet/scripts/context/stories35/comparison.py --attachments --check','```','']
path=base/'support.md'
if path.exists() or '--check' in sys.argv:assert path.read_text()=='\n'.join(lines)
else:
    with path.open('x') as f:f.write('\n'.join(lines))
