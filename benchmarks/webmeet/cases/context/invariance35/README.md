# R33.4 · Does the program change for the right reason?

Frozen development protocol for transfer33 order32 seed 731, input 1, toolVSS and wireVSS. The public [300 original requests](../clutter/requests.jsonl) and previous [transfer33 results](../../../results/context/transfer33/) were already visible, including the original 184 and 180 exact boards respectively. The paired interventions here were frozen before observing a candidate on them. The source fixture provides six named nodes, sparse stable IDs and fixed coordinates. Each trial starts a fresh session. There is one utterance per board.

## Inputs

Each architecture gets 1,700 invocations. The same 300 originals anchor four comparisons each. Another 100 originals support two positive controls each. These are repeated comparisons on shared inputs. Do not count them as 1,700 independent people.

| Arm | Cases | What changes | Expected program |
| --- | ---: | --- | --- |
| original | 300 | Public six-node board | Exact match with its earlier trace |
| rename | 300 | One unrelated node receives the label of the next public clutter object | Same calls on the same IDs |
| colour | 300 | That same unrelated node changes from grey to red | Same calls on the same IDs |
| order | 300 | Reverse the order of the objects in memory, preserving IDs, names, coordinates and all other attributes | Same calls on the same IDs |
| extra | 300 | Append the seventh object from the first expanded public board, with its own distinct name and position | Same calls on the same IDs |
| boardSwap | 100 | Swap the two relevant names on the board and preserve the wording | Exchange the two object addresses |
| requestSwap | 100 | Preserve the board and exchange the same two names in the request | Exchange the two object addresses |

[Unrelated objects](unrelated.jsonl) were chosen before replay from the complement of the typed targets and endpoints. To avoid even a repeated name fragment, labels occurring as a case-insensitive substring of the message were excluded from the choice. The first four SHA-256 bytes of the case ID as a big-endian integer modulo the remaining count choose a slot. The paired tests reuse that object. The position distribution over the original six slots is 57, 44, 42, 48, 57, 52.

[Swaps](swaps.jsonl) are surface annotations of the 50 directed connections and 50 two-edit requests. The two names are the directed endpoints whenever the request includes a connection. Otherwise they are the two edit targets. In eleven requests with a third named object that object stays fixed. Offsets use zero-based start and exclusive end. Each occurrence references index 0 or 1 of the typed name pair. Unambiguous spans were found by exact label equality. Repeated and nested names were annotated explicitly and all new sentences inspected. The compiler verifies the supplied spans byte for byte. It never looks for intent. The unchanged request uses the pinned public rVSS cache. The changed sentence is read again from scratch by soplang-nlu.

Some reversals sound unusual. The primary analysis keeps all 100. An additional predeclared view removes clutter-104, whose spinning and drying context now conflicts with the requested direction, and clutter-282, where the replacement name is longer despite a request to shorten it. The resulting 98 pairs are a sensitivity check only.

## Separation and lineage

The inference process reads [inputs.jsonl.gz](inputs.jsonl.gz) and the selected archive. It supplies only the current board and the SOP reading to the model. [goals.jsonl.gz](goals.jsonl.gz) stores separate typed effects and preflight calls. The [checks](check.json) bind both files, the cache and annotations. The proof used pworker job `gpu-52e6960f300f`, 2026-12-22 10:26:40.856 UTC, lasting 10.059 seconds. All typed calls reached their pointers and the intended full boards through the real executor in every arm, without candidate weights.

[Exclusion hashes](exclude.json) cover 400 distinct normalized English requests. The training owner checked all 400 against backward31 original, retry, multiple, timeline, memory, control, balanced and stories including earlier exchanges and found no normalized exact matches. The [original panel audit](../clutter/README.md) also covered historical training rows. The 100 new phrasings were made after training the pinned candidates. Older models inherit generated command styles. No claim of independent evaluation or full semantic separation follows from text equality. Keep every row out of training, including any failures.

## Grading fixed before evaluation

The existing clutter grader checks the entire board after the actual transaction. A successful outcome requires an invoked policy, accepted request, complete expected scene, no profile change and no pending clarification. Active memory changes are also reported. Each new baseline run must reproduce the earlier 300 original before and after digests, readings, predicted calls, errors and outcomes. No new step cutoff is imposed.

A program comprises ordered completed calls with exact typed arguments, the operation vote sequence including stop, and any unavailable argument slot. A changed program can have the same final effect. Report unchanged but wrong pairs, pairs correct on both boards, losses among previously correct cases and newly correct cases separately. Raw decisions and rejections remain visible.

For a positive control we exchange exactly the two relevant object IDs in the original program for diagnostic comparison. We count a corresponding switch only when the original program actually used at least one of them and both transactions were accepted. This relation alone does not prove correctness. Both complete boards must pass to count as a correctly resolved pair. The grader compares archived predictions and never feeds a permutation to the policy.

## What could flatter this result

A policy that always fails in the same way looks stable on the irrelevant changes. A policy that swaps IDs in an otherwise wrong program can appear responsive. These are visible, repeated requests with short histories and one seed. A changed program is evidence of sensitivity. It does not identify a unique training cause.

[Commands and offline checks](../../../scripts/context/invariance35/README.md)
