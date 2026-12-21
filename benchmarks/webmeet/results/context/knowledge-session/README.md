# Knowledge when an interview question is pending

[Inputs](../../../cases/conversations/knowledge.jsonl) · [Session runner](../../../scripts/context/knowledge-session.mjs) · [Exact recount](../../../scripts/context/knowledge-recount.mjs) · [Counts and fingerprints](frozen.json)

These are visible development inputs. In each pair the 215 single questions and 31 four-turn exchanges are identical. The blank condition starts empty. The other condition opens the public optimism question, which gets no credit. The selected joint policy makes every measured decision using the ordinary session. Success requires exact executor output and recorded evidence for cited answers. No inferred paraphrase credit. A mixed exchange needs all four answers to pass.

| Frozen policy | Start | Single correct | Single refused | Single profile changes | Mixed turns correct | Mixed profile changes | Entire exchanges |
|---|---|---:|---:|---:|---:|---:|---:|
| [wireVSS](wireVSS-frozen-blank.jsonl) | blank | 184/215 | 31 | 0 | 105/124 | 0 | 16/31 |
| [wireVSS](wireVSS-frozen-optimism.jsonl) | pending | 166/215 | 48 | 1 | 36/124 | 60 | 2/31 |
| [toolVSS](toolVSS-frozen-blank.jsonl) | blank | 157/215 | 58 | 0 | 63/124 | 0 | 3/31 |
| [toolVSS](toolVSS-frozen-optimism.jsonl) | pending | 151/215 | 61 | 3 | 49/124 | 36 | 4/31 |

No condition changed the board or encountered a reader failure. A profile change marks a state difference only. Some mixed messages are personal facts. The count does not assert that every such change is an error. The complete exchange and turn counts can move in opposite directions. This sample uses familiar question forms, a single pending question and one training seed. It cannot measure essays or general conversational ability. Pworker run gpu-90b33e682d83.
