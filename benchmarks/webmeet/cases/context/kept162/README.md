# Messages kept out of the fits of starts162

Evaluation only. Never train on these files. Until 26 December they stood in temporary folders of one machine; the figures of `status.md` in wireVM-webmeet since `v31` come from them.

| File | What it holds | Rows |
| --- | --- | ---: |
| `before-round14.jsonl.gz` | Messages of the written conversations up to round 13 whose id the trainer keeps out (sha256 of `starts162-` and the id, one in twelve). | 2269 |
| `round14.jsonl.gz` | The same for round 14, the operations that no earlier round held. | 492 |
| `absent.jsonl.gz` | Requests about things that are not on the drawing. | 60 |
| `arrow-ends.jsonl.gz` | Messages with a new node and an arrow, for the ends of the arrow. | 272 |
| `round17.jsonl.gz` | Messages of round 17 kept out by the same rule. | 457 |
| `probes.jsonl` | Short messages of the session itself, by set: numbers of nodes, choices left to chance, sizes, and `take`, sixty messages that must delete nothing; since 27 December also `place`, 45 that point at a node by where it stands, and `all-but-one`, 16 that remove all nodes and leave some: `wanted` is the node that is meant, or those that must stay. `nodes` are the names on the drawing. | 228 |

Status: development material. The writers are those of the training data and the failures were read, so the figures show what was learned, not how strangers ask. The first five are built rows: the message, its reading, the drawing before, and the expected calls and drawing after. They can be built again from `sop-llm-dataset` with `tools/simulation/starts162/build.mjs`, but a later builder gives other rows; these are the ones that were measured. The measuring programs are in `wireVM-webmeet/tools/simulation/measures`.
