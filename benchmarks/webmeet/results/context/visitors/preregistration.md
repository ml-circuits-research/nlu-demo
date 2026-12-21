# Scheduled interviews on visible development data

Recorded before candidate evaluation on 21 December 2026. The first comparison uses the archived simulation policies toolVSS-full and toolVSS-state at 4,096 positions. Each gets one run in visitor order. This measures interpretation and continuation given a schedule. It cannot measure autonomous selection of topics. The reference is a fictional visitor's intended direction on one axis per reply. Other dimensions and strength lack independent labels. These results are exploratory development evidence.

## Inputs locked by SHA-256

| Input | Digest |
| --- | --- |
| sim-1/toolVSS-full.zip | 0f99d1afe0d829a2a61af8a8767d8f3f1dfdfdf1203e1c0492ec5dc3fdc6c861 |
| sim-1/toolVSS-state.zip | 5d680d9e76254c0e69f080e36af7d03425c1d651449bf505252dc5d9b56779ba |
| development/balanced.jsonl | 0bcce6eedd0b2c9804588daf4067870c4d0429fc52ee657b8102051ce3a38fe2 |
| development/dev-a.jsonl | f3067b4718aaf94453074ea13748c1e2a1e6656be5216eed19ec9e2754b64ca2 |
| development/dev-b.jsonl | 3ee5cc2f55e76ece56aecdac944e354cd1dc8f89674b4cd045b2d2e6b86419b5 |
| development/dev-c.jsonl | fe28dca273d1eba1629f2725c45d1811cae40fdac6ec75fb5ef66533edeb9dfb |
| development/readings/rvss.jsonl | 9e9d92e06b51ad492a6b672c9c6a271df92a6fb043853c5e923cb53fcabab90b |
| rVSS archive | 23342f01014c631b3e9fc6275711ea44344f70e47f6b5e6bf7aa76facdc66f1c |
| tests/lineage/interview-cohort/counts.json | 2ee96b1ec83d9ec7eae180c70ecee1284ae341d4c63446ffb78416a43cdbb05e |

## Procedure

Start each visitor with an empty board. Use the real interview tool to ask the scheduled opening question at turn zero. Only feed the next stored rVSS reading when the newest committed question is open and matches both the axis and prompt. Keep the actual session, including history, across replies. Limit the tool's available bank to the next scheduled question, then on the fifth reply allow all unused topics. The candidate sees that new question only if it calls the tool to ask. Record follow-ups even after the fifth reply. Log any follow-up without closure and continue if the actual question matches.

Retain failed readings. Reading failures, rejected transactions and other inference failures earn no observation for the current attempt. No retry or replacement. Mark the remaining slots blocked after a failure or a missing or mismatched question. Record every slot including blocked ones, with attempt status, question, calls, decision lengths, committed observations and any error. Discard no visitors.

## Endpoints

Report cumulative prefixes of 1, 2, 3 and 5 scheduled slots for all 108 visitors. Count blocked slots separately, preserving a denominator of 108 times prefix length. Also give numbers of visitors reaching and committing the full prefix.

* Primary reply measure. Count both stated and inferred observations committed on the intended axis in the actual reply. Count additional observations on other axes separately without directional judgment. A missing intended score is no estimate. On a five-point scale, values below three are low, values above three high. Three is balanced, reported separately and counted as scored without directional credit. Report correct, opposite, balanced, no estimate, blocked, correct per scored dimension and scored per scheduled slot.
* Profile snapshot. At each prefix, also read the active tool state, using the tool's mean after any retractions. Report the number of active dimensions out of 54 per visitor and score directions against the cumulative intended axes of committed replies. Keep uncommitted attempts and blocked slots separate. Report active dimensions beyond these labelled axes separately. Preserve the last actual state if the interview stopped.
* Baseline. For each axis use the more frequent direction from training counts, high on ties including zero against zero. Report correct counts over all scheduled labels and over the exact scored subsets for each measure. The full schedule has 54 low and 54 high labels by paired axis at every turn.
* Process. Count reader failures, rejected transactions, other failures, close status, omitted follow-ups, requests without closure, extra scores, and positions used by the selected policy. Preserve full tool calls, including rejected attempts. No reference labels or future replies enter inference.
