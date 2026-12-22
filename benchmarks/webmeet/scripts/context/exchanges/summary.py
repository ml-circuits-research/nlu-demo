"""Generate links and separate outcome tables from already recounted files."""
from pathlib import Path
import json,sys
base=Path(__file__).resolve().parents[3]
folder=base/'results/context/exchanges'
reader=lambda file:json.loads((folder/file).read_bytes())
group='primary' if '--primary' in sys.argv else 'five'
data=reader(group+'.json')
pairs=reader('pairs/counts.json')
link='https://github.com/ml-circuits-research/wireVM-webmeet'
text=['# Which earlier turns help?', '',
      f'[Protocol]({link}/tree/main/tests/lineage/simulation/exchanges) · [Calls and reader jobs](jobs.json) · [Counts and paired outcomes]({group}.json) · [Two-turn commands](../../../cases/context/exchanges/drawing-pairs.jsonl) · [Two-turn scores](pairs/counts.json)', '',
      'Every row is a separate five-pass adaptation of the same parent per architecture. The model selects all calls, arguments and stopping. All panels are visible development. Each conversation follows the model’s own committed state. No combined score. Click the archive name to inspect its logs and training digest.','',
      'All conditions include the current request and any calls and observations already made within that request. The primary comparison keeps the real board and profile, including any question text stored there. Input 1 uses the world only, 5 adds past requests, and 4 adds assistant replies in order. Outputs can duplicate the world. This experiment changes both the training and inference representation. It does not compare against the public joint100 checkpoint, which has additional fitted projections.','']
if group=='five':
    text+=['Inputs 2 (requests) and 3 (whole conversation) are secondary controls. The sequence excludes the world. Anonymous ordinal output keys and the typed legality mask keep references executable. Identical first-decision vectors on four boards are required for these controls. Later operations see their own execution results. This output interface differs from the ordinary world pointers.','']
def header(title,description,labels):
    text.extend(['## '+title,'',description,'','| Archive | '+' | '.join(labels)+' |','|---|'+'---:|'*len(labels)])
def numbers(items):
    for name,run in data['arms'].items():
        c=run['counts']
        fields=[str(c[key]) if key in c else '0' for key in items]
        text.append(f'| [{name}]({name}/) | '+' | '.join(fields)+' |')
    text.append('')
header('Profile','The first question is supplied. The 108 interviews have 540 scheduled answers. Only the 497 confirmed directions enter the right, opposite and other columns. Other includes neutral, omitted, blocked and over-20 decisions. Later counts only answers 2 to 5. Finished means the fifth answer was committed.',
       ['Right / 497','Opposite / 497','Other / 497','Right after first / 400','Right at end / 497','Finished / 108'])
numbers(['right','opposite','other','afterFirst','end','finished'])
header('Drawing','The 300 independent commands start on six-node boards with no prior messages. The separate interruption test repeats 32 shorter commands across 108 interviews. Return counts the correct direction after the interruption. The same command can contribute to several visitors.',
       ['Accepted / 300','Exact / 300','Exact two edits / 50','During interview / 108','Return / 108','Both / 108'])
numbers(['boardAccepted','board','board_pair','open','return','both'])
header('Knowledge','Exact executor reply plus evidence for a cited question. The 31 four-turn conversations include personal memory and sourced facts. Matching all four is stricter than matching one answer.',
       ['Single / 215','Turns / 124','Complete / 31'])
numbers(['single','multiTurns','multi'])
header('Additional drawing diagnostic','These prompts use the same generator family as older training examples. Both the first operation and its continuation must have the correct effect. This panel was added after seeing initial board results. [Selection and scoring](../../../scripts/context/exchanges/pairs.md).',
       ['Select then edit / 200','Ask then connect / 24'])
for name,entry in pairs.items():
    c=entry['counts']
    text.append(f"| [{name}](pairs/{name}.jsonl) | {c['tool.draw-select']['both']} | {c['tool.draw-ask-link']['both']} |")
text.append('')
header('Paired profile differences','Wins and losses count cases where only one model got the direction right. Intervals are descriptive 95% bootstrap intervals in percentage points, resampling whole visitors 4,000 times with seed 731. They do not measure training variability. Each model has one training seed.',
       ['Won','Lost','Difference, pp','95% interval, pp'])
for label,r in data['pairs'].items():
    v=r['direction']
    d=(v['wins']-v['losses'])*100/497
    a,b=v['intervalPP']
    text.append(f"| {label} | {v['wins']} | {v['losses']} | {d:+.1f} | {a} to {b} |")
text+=['','## What can make these results look better?', '',
       'The opening question and subsequent question choices are arranged for the visitor. The training replay uses correct earlier effects. Several development families overlap the training generator, and repeated commands are correlated. Reaching five answers does not mean the profile is accurate. A supplied question does not test opening a conversation spontaneously.','']
raw='\n'.join(text)
path=folder/('primary.md' if group=='primary' else 'README.md')
if '--check' in sys.argv:assert path.read_text()==raw
else:
    with path.open('x') as f:f.write(raw)
