# Conversation training and its controls

All 14 [conversations](../../../cases/context/stories35/messages.jsonl) and all 300 [short edits](../../../cases/context/clutter/requests.jsonl) are visible development cases. Same 2,488 initial contexts in both arms. Rehearsal repeats the earlier request. Expanded examples ask for a different end state. The matched training runs use three passes, seeds 731–733, the real board and both speakers in order. There are 12,300 versus 11,805 decisions including STOP per pass. The controls are independent. [Raw runs](runs/) · [Controls](controls/) · [Jobs](continuations-jobs.json) · [Counts and hashes](continuations.json)

## Long requests

Each pair shows autonomous / correct prefix. The first two columns count first choices on 84 turns. The next three count ordered matches and observed changes among 299 requested effects. A whole turn requires a correct resulting board. The last columns count complete turns, complete conversations and separately the 300 single-message commands on six nodes.

| Archive | First tool | First call | Tools | Calls | Effects | Whole /84 | Stories /14 | Short /300 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-replay-731](runs/toolVSS-stories35-input4-replay-731/summary.json) | 38/37 | 9/6 | 108/106 | 28/28 | 2/6 | 0/0 | 0 | 20 |
| [toolVSS-backward-731](runs/toolVSS-stories35-input4-backward-731/summary.json) | 39/43 | 12/5 | 117/103 | 28/24 | 4/8 | 0/0 | 0 | 22 |
| [toolVSS-replay-732](runs/toolVSS-stories35-input4-replay-732/summary.json) | 37/37 | 9/6 | 109/101 | 30/28 | 9/9 | 0/0 | 0 | 20 |
| [toolVSS-backward-732](runs/toolVSS-stories35-input4-backward-732/summary.json) | 39/37 | 12/4 | 120/100 | 32/28 | 12/14 | 0/0 | 0 | 21 |
| [toolVSS-replay-733](runs/toolVSS-stories35-input4-replay-733/summary.json) | 41/37 | 11/7 | 118/109 | 33/32 | 6/9 | 0/0 | 0 | 21 |
| [toolVSS-backward-733](runs/toolVSS-stories35-input4-backward-733/summary.json) | 36/38 | 11/4 | 119/105 | 32/28 | 13/13 | 0/0 | 0 | 18 |
| [wireVSS-replay-731](runs/wireVSS-stories35-input4-replay-731/summary.json) | 41/48 | 15/17 | 120/108 | 37/48 | 28/28 | 0/0 | 0 | 39 |
| [wireVSS-backward-731](runs/wireVSS-stories35-input4-backward-731/summary.json) | 43/46 | 16/13 | 117/110 | 41/42 | 29/31 | 0/1 | 0 | 38 |
| [wireVSS-replay-732](runs/wireVSS-stories35-input4-replay-732/summary.json) | 43/45 | 14/11 | 112/114 | 39/43 | 28/32 | 0/1 | 0 | 34 |
| [wireVSS-backward-732](runs/wireVSS-stories35-input4-backward-732/summary.json) | 47/48 | 15/14 | 117/113 | 37/43 | 29/27 | 0/1 | 0 | 31 |
| [wireVSS-replay-733](runs/wireVSS-stories35-input4-replay-733/summary.json) | 45/50 | 18/14 | 125/119 | 49/47 | 30/31 | 0/1 | 0 | 35 |
| [wireVSS-backward-733](runs/wireVSS-stories35-input4-backward-733/summary.json) | 46/48 | 16/15 | 144/131 | 55/59 | 51/47 | 0/1 | 0 | 38 |

## Retention after training on drawing alone

Separate outcomes on the original factual questions and interview interruptions. An interruption is counted when the board matches and no profile data was changed. A correct return means the next response scores the expected direction.

| Archive | One question /215 | Multiple /31 | Interruption /108 | Right return /108 | Opposite | Unscored |
|---|---:|---:|---:|---:|---:|---:|
| toolVSS-input4-sum | 165 | 8 | 103 | 55 | 43 | 10 |
| [toolVSS-replay-731](runs/toolVSS-stories35-input4-replay-731/summary.json) | 168 | 8 | 57 | 0 | 3 | 105 |
| [toolVSS-backward-731](runs/toolVSS-stories35-input4-backward-731/summary.json) | 142 | 6 | 59 | 0 | 0 | 108 |
| [toolVSS-replay-732](runs/toolVSS-stories35-input4-replay-732/summary.json) | 169 | 9 | 50 | 0 | 2 | 106 |
| [toolVSS-backward-732](runs/toolVSS-stories35-input4-backward-732/summary.json) | 146 | 6 | 57 | 0 | 0 | 108 |
| [toolVSS-replay-733](runs/toolVSS-stories35-input4-replay-733/summary.json) | 168 | 8 | 57 | 0 | 2 | 106 |
| [toolVSS-backward-733](runs/toolVSS-stories35-input4-backward-733/summary.json) | 136 | 4 | 62 | 0 | 0 | 108 |
| wireVSS-input4-copied | 204 | 23 | 108 | 55 | 41 | 12 |
| [wireVSS-replay-731](runs/wireVSS-stories35-input4-replay-731/summary.json) | 189 | 16 | 83 | 3 | 3 | 102 |
| [wireVSS-backward-731](runs/wireVSS-stories35-input4-backward-731/summary.json) | 174 | 13 | 69 | 0 | 1 | 107 |
| [wireVSS-replay-732](runs/wireVSS-stories35-input4-replay-732/summary.json) | 188 | 18 | 75 | 1 | 2 | 105 |
| [wireVSS-backward-732](runs/wireVSS-stories35-input4-backward-732/summary.json) | 183 | 11 | 72 | 0 | 0 | 108 |
| [wireVSS-replay-733](runs/wireVSS-stories35-input4-replay-733/summary.json) | 190 | 17 | 82 | 2 | 1 | 105 |
| [wireVSS-backward-733](runs/wireVSS-stories35-input4-backward-733/summary.json) | 169 | 14 | 63 | 0 | 0 | 108 |

## Opening from an empty board

| Archive | Correct first tool /14 | Correct first call /14 | Requested changes /103 | Complete /14 |
|---|---:|---:|---:|---:|
| [toolVSS-replay-731](runs/toolVSS-stories35-input4-replay-731/summary.json) | 14 | 2 | 0 | 0 |
| [toolVSS-backward-731](runs/toolVSS-stories35-input4-backward-731/summary.json) | 14 | 2 | 1 | 0 |
| [toolVSS-replay-732](runs/toolVSS-stories35-input4-replay-732/summary.json) | 14 | 2 | 6 | 0 |
| [toolVSS-backward-732](runs/toolVSS-stories35-input4-backward-732/summary.json) | 14 | 2 | 7 | 0 |
| [toolVSS-replay-733](runs/toolVSS-stories35-input4-replay-733/summary.json) | 14 | 2 | 3 | 0 |
| [toolVSS-backward-733](runs/toolVSS-stories35-input4-backward-733/summary.json) | 14 | 2 | 8 | 0 |
| [wireVSS-replay-731](runs/wireVSS-stories35-input4-replay-731/summary.json) | 13 | 3 | 9 | 0 |
| [wireVSS-backward-731](runs/wireVSS-stories35-input4-backward-731/summary.json) | 13 | 2 | 16 | 0 |
| [wireVSS-replay-732](runs/wireVSS-stories35-input4-replay-732/summary.json) | 13 | 3 | 15 | 0 |
| [wireVSS-backward-732](runs/wireVSS-stories35-input4-backward-732/summary.json) | 14 | 2 | 10 | 0 |
| [wireVSS-replay-733](runs/wireVSS-stories35-input4-replay-733/summary.json) | 13 | 3 | 17 | 0 |
| [wireVSS-backward-733](runs/wireVSS-stories35-input4-backward-733/summary.json) | 14 | 3 | 30 | 0 |

## Limits

The same messages occur across runs. Effects may be fragments of a wrong board. The prepared state removes consequences of earlier mistakes. The three training orders do not provide three independent test sets. No archive in this comparison has been promoted.
