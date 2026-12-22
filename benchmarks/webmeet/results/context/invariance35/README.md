# R33.4 · Changes to unrelated objects and target names

The selected seed 731 policies reproduced all earlier calls, errors and board outcomes on the original 300 requests. **toolVSS stayed correct on 181 of its 184 originally correct requests across all four irrelevant changes. wireVSS kept 171 of 180.** Asking for the opposite targets exposed more failures. Exchanging two names in a request lost 9 of 35 originally correct requests for toolVSS and 9 of 38 for wireVSS.

These are paired observations on visible development material. All tests, proof and grading rules were frozen in nlu-demo `5273a41` before running the interventions. The author had inspected the existing results and all transformed sentences. [Cases and definitions](../../../cases/context/invariance35/README.md) · [Original messages](../../../cases/context/clutter/requests.jsonl) · [Changed messages](../../../cases/context/invariance35/swaps.jsonl) · [Replay](../../../scripts/context/invariance35/README.md)

## Changes that should be irrelevant

The following counts use 300 pairs per row. A lost case passed on the original board and failed on the variant. A gain went the other way. The same original underlies all four comparisons. A program change includes altered operation, argument, unavailable slot or stop choice.

| Policy | Change | Programs changed | Lost | Gained | Both boards correct | Variant correct |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| toolVSS | Unrelated name | 4 | 1 | 1 | 183 | 184 |
| toolVSS | Unrelated colour | 8 | 2 | 1 | 182 | 183 |
| toolVSS | Reverse order in memory | 0 | 0 | 0 | 184 | 184 |
| toolVSS | One extra node | 10 | 2 | 1 | 182 | 183 |
| wireVSS | Unrelated name | 7 | 0 | 1 | 180 | 181 |
| wireVSS | Unrelated colour | 18 | 4 | 0 | 176 | 176 |
| wireVSS | Reverse order in memory | 14 | 3 | 4 | 177 | 181 |
| wireVSS | One extra node | 16 | 2 | 2 | 178 | 180 |

Identical decisions across all four transformations occurred on 285 requests for toolVSS and 264 for wireVSS. In 104 and 94 of these respectively, every board was wrong. Raw observation logs and paired outcomes are linked below.

## Changes that must affect the targets

Each row has 100 pairs, split between 50 single arrows and 50 two-edit requests. The board and request interventions require the same exchanged object IDs. A program follows the exchange when the original used a designated address and both accepted programs differ by exactly that exchange. A program can follow the exchange and still be wrong.

| Policy | Where the names changed | Original correct | Programs changed | Followed exchange | Lost | Gained | Both boards correct | Both correct, arrows | Both correct, two edits |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| toolVSS | Board | 35 | 88 | 67 | 2 | 3 | 33 | 29 | 4 |
| toolVSS | Request | 35 | 82 | 43 | 9 | 10 | 26 | 24 | 2 |
| wireVSS | Board | 38 | 93 | 71 | 3 | 3 | 35 | 26 | 9 |
| wireVSS | Request | 38 | 90 | 45 | 9 | 7 | 29 | 22 | 7 |

The two transformed programs were identical on 52 of 100 cases for each policy. When the wording changed, 7 previously correct toolVSS programs and 1 wireVSS program stayed unchanged despite the target reversal. The predeclared 98-pair sensitivity view still lost 9 previously correct requests for each policy. It retained 25 and 28 pairs correct on both sides.

The request change affected both the words and their syntax reading. These data suggest testing how the policies associate each name with an argument in a sentence, especially in two-edit requests. The experiment cannot separate reader error, representation and training.

## Examples of observed failures

- **clutter-102** asks for an arrow from Transmitter to Backup Tower. After the visitor swapped the names, both models continued to draw that original arrow. The requested direction was now reversed.
- **clutter-124** asks for Guest Wifi to point to Router. Reversing the order of the unchanged objects made wireVSS choose Wifi as its source. Both labels were present on both boards.
- **clutter-154** asks to enlarge Contract. Adding Woodtrack to the board changed the toolVSS decision from grow to shrink.
- **clutter-053** asks to rename Antenna to Aerial. With Remote coloured red, toolVSS wrote Aerial as the assistant's name instead. Across its 1,700 trials, toolVSS changed active conversation memory 11 times, affecting this request once and clutter-065 and clutter-070 five times each. None passed. wireVSS made zero such writes. Neither model changed the interview profile.

## Raw evidence

Both policies used the transfer33 order32 input 1 archives. The recorder invoked the selected model on all 1,700 inputs per architecture. The offline scorer matched every original trace from [transfer33](../transfer33/). It then reproduced the new grade files byte for byte. Timings include loading, recording, grading and verification on shared pworker resources.

| Model | Job | UTC start, 22 December 2026 | Seconds | Evidence |
| --- | --- | --- | ---: | --- |
| toolVSS | gpu-1a2635b85b17 | 10:30:10.885 | 31.323 | [Raw](primary/toolVSS/observed.jsonl.gz) · [Paired](primary/toolVSS/paired.jsonl) · [Summary](primary/toolVSS/summary.json) |
| wireVSS | gpu-d556fb2a430f | 10:30:10.892 | 107.403 | [Raw](primary/wireVSS/observed.jsonl.gz) · [Paired](primary/wireVSS/paired.jsonl) · [Summary](primary/wireVSS/summary.json) |

## What could flatter this result

The many stable errors inflate apparent invariance. Changing an object name by a predetermined permutation leaves the grammar almost identical. The panel has one request per board and six starting objects. There is one seed per model. Repeated comparisons on these known boards are useful for development, with no guarantee of transfer to longer conversations.
