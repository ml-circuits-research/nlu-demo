# Lookup training and tool behavior on visible requests

Both models selected their own calls, arguments and stopping points. This is a development comparison on the same [300 editing requests](../../../../cases/context/clutter/requests.jsonl) with six named objects per board. We have inspected the cases. The [paired counts](summary.json) include input hashes, raw log paths relative to results/context and the IDs of every gained and lost case. Input4 is used throughout. The panel has no earlier turns.

| Policy | Parent strict | New strict | Parent tolerant | New tolerant | Gained / lost with tolerant tool |
| --- | ---: | ---: | ---: | ---: | ---: |
| toolVSS | 68 | 121 | 91 | 155 | 74 / 10 |
| wireVSS | 91 | 188 | 96 | 204 | 120 / 12 |

The parent is mass38-lookup. The new archive is mass38-relabel54. The continuation changes both the mix of training rows and their targets. It starts from trained weights. This comparison cannot isolate the effect of relabelling alone.

Strict and tolerant use the same stored readings and grader. Only wireVMTools changes between these two columns for a fixed policy. The tool tries the fallback only when the model asks for a lookup. The tolerant run adds 34 and 16 successes respectively over strict for the new weights, with no previously correct boards lost here. A failed case can still change the scene. That happened 117 and 78 times respectively with the new weights and tolerant tool. This is a count of changed scene hashes, including revision changes. This panel does not test unsolicited drawings during conversation.

## Complete labels

The [toolVSS](toolVSS-values.json) and [wireVSS](wireVSS-values.json) audits rebuild the input and check which full labels exist as legal first lookup arguments. A full match requires an exact label ignoring case. With multiple objects, every requested label must occur among the lookup calls. A shorter phrase can still resolve successfully. A complete argument can still be bound to the wrong operation.

| Requested objects | Requests | All labels available | toolVSS sent all | wireVSS sent all |
| --- | ---: | ---: | ---: | ---: |
| One, single word | 102 | 102 | 82 | 88 |
| One, multiple words | 98 | 86 | 24 | 67 |
| Several, single words | 50 | 50 | 36 | 38 |
| Several, at least one multiple word label | 50 | 48 | 13 | 27 |

## Factual questions

[Diagnostic](knowledge.json) compares the 215 single questions with earlier successful calls from names, authored and balanced45 across both architectures. A comparison requires a supported exact answer under the same frozen reader. Where successful calls disagree or are unavailable, the diagnostic declines attribution. The standalone fields report executor errors, which can occur even when a different query yields evidence.

The new toolVSS and wireVSS answer 136 and 197 singles correctly. In 57 and 9 failures respectively the query contains an extra prefix relative to the earlier successful decision. All other call arguments match. These comparisons do not affect the policy or the score. The [toolVSS](../../stories35/controls/toolVSS-mass38-relabel54-731/knowledge.json) and [wireVSS](../../stories35/controls/wireVSS-mass38-relabel54-731/knowledge.json) reports also include the 31 mixed conversations.

## Reproduction

Run the CPU workers from the workspace root using wireVM-webmeet/tools/simulation/relabel54/compare.sh for lookup with both tool versions and relabel54 with strict. The normal panel.sh diagram and knowledge runs provide the tolerant continuation logs. Use the archived reader specified by the scripts. Run [values54.mjs](../../../../scripts/context/mass38/values54.mjs) via pworker with one policy name per job after each diagram run. The [drawing](../../../../scripts/context/mass38/relabel54.py) and [factual](../../../../scripts/context/mass38/knowledge54.py) recounts only read existing logs. Repeating them checks byte equality with the recorded summaries. New raw runs require a fresh results directory.
