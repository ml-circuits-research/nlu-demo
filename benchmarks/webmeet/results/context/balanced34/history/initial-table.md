# New requests for naming and editing objects

The 300 development commands were visible throughout. Each starts from the same six-node board as in the earlier studies. The first and last cells include the cross-domain controls. A dash indicates an unmeasured control. [Locked comparison](https://github.com/ml-circuits-research/wireVM-webmeet/tree/main/tests/lineage/simulation/balanced34) · [Raw counts](summary.json) · [Per-command decisions](direct.json) · [pworker jobs](jobs.json)

Repeat resamples the earlier one-step training examples. Scene adds the new requests instead. Existing keeps the earlier argument weights. Expanded trains those weights with the additional requests. New node creation has no existing object argument. Its supervision affects the policy continuation.

## toolVSS

| Model | Board / 300 | Single / 250 | Rename / 50 | Two edits / 50 | Arrow / 50 | Unwanted creation / 300 | Knowledge / 215 | Mixed / 31 | Return and board / 108 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [repeat-existing 731](toolVSS-balanced34-repeat-existing-731/diagram.jsonl) | 177 | 170 | 7 | 23 | 28 | 8 | 158 | 9 | 40 |
| [repeat-existing 732](toolVSS-balanced34-repeat-existing-732/diagram.jsonl) | 178 | 171 | 7 | 24 | 27 | 6 | 161 | 10 | 38 |
| [repeat-existing 733](toolVSS-balanced34-repeat-existing-733/diagram.jsonl) | 180 | 172 | 8 | 27 | 27 | 6 | 163 | 9 | 46 |
| [repeat-expanded 731](toolVSS-balanced34-repeat-expanded-731/diagram.jsonl) | 175 | 171 | 4 | 23 | 29 | 8 | – | – | – |
| [repeat-expanded 732](toolVSS-balanced34-repeat-expanded-732/diagram.jsonl) | 178 | 174 | 4 | 25 | 28 | 6 | – | – | – |
| [repeat-expanded 733](toolVSS-balanced34-repeat-expanded-733/diagram.jsonl) | 180 | 174 | 6 | 27 | 29 | 6 | – | – | – |
| [scene-existing 731](toolVSS-balanced34-scene-existing-731/diagram.jsonl) | 183 | 177 | 6 | 28 | 31 | 14 | – | – | – |
| [scene-existing 732](toolVSS-balanced34-scene-existing-732/diagram.jsonl) | 186 | 179 | 7 | 28 | 32 | 8 | – | – | – |
| [scene-existing 733](toolVSS-balanced34-scene-existing-733/diagram.jsonl) | 189 | 182 | 7 | 28 | 32 | 9 | – | – | – |
| [scene-expanded 731](toolVSS-balanced34-scene-expanded-731/diagram.jsonl) | 180 | 176 | 4 | 28 | 32 | 14 | 158 | 10 | 38 |
| [scene-expanded 732](toolVSS-balanced34-scene-expanded-732/diagram.jsonl) | 182 | 177 | 5 | 27 | 32 | 8 | 163 | 10 | 37 |
| [scene-expanded 733](toolVSS-balanced34-scene-expanded-733/diagram.jsonl) | 185 | 180 | 5 | 28 | 32 | 9 | 160 | 10 | 42 |

Differences in percentage points, paired bootstrap over commands and three matched training orders. Wins and losses count whole boards by seed.

* scene-existing versus repeat-existing at 2.56 pp, 95% interval [0.0, 5.11]. Wins/losses 13/7, 12/4, 14/5.
* scene-expanded versus repeat-existing at 1.33 pp, 95% interval [-2.0, 4.78]. Wins/losses 17/14, 16/12, 18/13.
* repeat-expanded versus repeat-existing at -0.22 pp, 95% interval [-2.78, 2.33]. Wins/losses 7/9, 9/9, 8/8.
* scene-expanded versus scene-existing at -1.22 pp, 95% interval [-3.67, 1.22]. Wins/losses 6/9, 5/9, 6/10.

## wireVSS

| Model | Board / 300 | Single / 250 | Rename / 50 | Two edits / 50 | Arrow / 50 | Unwanted creation / 300 | Knowledge / 215 | Mixed / 31 | Return and board / 108 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [repeat-existing 731](wireVSS-balanced34-repeat-existing-731/diagram.jsonl) | 184 | 173 | 11 | 25 | 30 | 6 | 200 | 21 | 57 |
| [repeat-existing 732](wireVSS-balanced34-repeat-existing-732/diagram.jsonl) | 180 | 167 | 13 | 26 | 25 | 9 | 200 | 18 | 50 |
| [repeat-existing 733](wireVSS-balanced34-repeat-existing-733/diagram.jsonl) | 181 | 171 | 10 | 23 | 28 | 9 | 198 | 19 | 38 |
| [repeat-expanded 731](wireVSS-balanced34-repeat-expanded-731/diagram.jsonl) | 185 | 174 | 11 | 27 | 30 | 6 | – | – | – |
| [repeat-expanded 732](wireVSS-balanced34-repeat-expanded-732/diagram.jsonl) | 181 | 169 | 12 | 26 | 27 | 9 | – | – | – |
| [repeat-expanded 733](wireVSS-balanced34-repeat-expanded-733/diagram.jsonl) | 183 | 172 | 11 | 26 | 27 | 9 | – | – | – |
| [scene-existing 731](wireVSS-balanced34-scene-existing-731/diagram.jsonl) | 173 | 164 | 9 | 21 | 31 | 12 | – | – | – |
| [scene-existing 732](wireVSS-balanced34-scene-existing-732/diagram.jsonl) | 177 | 171 | 6 | 23 | 28 | 19 | – | – | – |
| [scene-existing 733](wireVSS-balanced34-scene-existing-733/diagram.jsonl) | 181 | 172 | 9 | 25 | 26 | 14 | – | – | – |
| [scene-expanded 731](wireVSS-balanced34-scene-expanded-731/diagram.jsonl) | 175 | 165 | 10 | 21 | 31 | 12 | 196 | 21 | 42 |
| [scene-expanded 732](wireVSS-balanced34-scene-expanded-732/diagram.jsonl) | 182 | 173 | 9 | 24 | 28 | 19 | 196 | 19 | 54 |
| [scene-expanded 733](wireVSS-balanced34-scene-expanded-733/diagram.jsonl) | 184 | 174 | 10 | 26 | 26 | 14 | 198 | 19 | 41 |

Differences in percentage points, paired bootstrap over commands and three matched training orders. Wins and losses count whole boards by seed.

* scene-existing versus repeat-existing at -1.56 pp, 95% interval [-5.11, 2.0]. Wins/losses 12/23, 21/24, 11/11.
* scene-expanded versus repeat-existing at -0.44 pp, 95% interval [-4.44, 3.67]. Wins/losses 15/24, 25/23, 18/15.
* repeat-expanded versus repeat-existing at 0.44 pp, 95% interval [-1.56, 2.44]. Wins/losses 6/5, 7/6, 7/5.
* scene-expanded versus scene-existing at 1.11 pp, 95% interval [-0.78, 3.11]. Wins/losses 6/4, 8/3, 7/4.

## What could flatter this result

The same public commands informed earlier design decisions. They exclude creation, vertical references, long descriptions and history. The unwanted creation count measures attempts during edits. A decrease could mean that the model now struggles to add nodes. A separate test must check that. The three orders share one parent policy and one argument fit per pointer.
