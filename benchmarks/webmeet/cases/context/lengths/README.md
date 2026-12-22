# Matched first replies by length

[paired.jsonl](paired.jsonl) contains 216 original English replies written by a Codex agent for visible development. Each row gives two alternatives to one first question. The short and long answers describe the same fictional situation and express the same intended direction. Run each alternative as a fresh first reply. They would repeat one another if sent in sequence.

The 108 rows use the public question bank and the first slot from the [scheduled development interviews](../../../results/context/visitors/preregistration.md). Each of the 54 dimensions appears once low (`direction = -1`) and once high (`direction = 1`). The `id` identifies the assignment. It does not imply continuity with the original visitor. The `axis` and `direction` fields are grading metadata only. Preserve the existing question tool, public readings and reply grading rules.

The medium comparison comes from the first reply in the existing development files, joined by ID. It matches the prompt and direction. Its characters, settings and details differ. Only the short and long alternatives here match on scenario.

## Word counts

Words are separated by whitespace. The bands are 1–12, 13–65 and 66–105 for this collection. The existing diagnostic treats all replies over 65 as long.

| Band | Direction | Replies | Minimum | Median | Maximum | Mean |
|---|---|---:|---:|---:|---:|---:|
| Short | Low | 54 | 5 | 9 | 12 | 8.78 |
| Short | High | 54 | 4 | 9 | 12 | 8.89 |
| Medium, original | Low | 54 | 25 | 33 | 49 | 33.81 |
| Medium, original | High | 54 | 24 | 36.5 | 48 | 36.00 |
| Long | Low | 54 | 70 | 74 | 99 | 77.04 |
| Long | High | 54 | 71 | 76 | 99 | 77.04 |

## Limits

A single author wrote the two new alternatives knowing the intended direction. A long answer adds evidence and can imply other dimensions, while a short answer sometimes relies on the question for context. This comparison therefore combines length with changes in wording, explicitness and detail. An independent reader has yet to confirm the intended meanings. With one situation per dimension and direction, differences can reflect the particular stories. This set measures first replies only. It cannot measure whether later questions get asked or answered.

[check.py](check.py) verifies the SHA-256 digests, all question and direction assignments, counts and length bands. It checks for duplicate replies within the new set and exact overlap with the earlier 540 visible replies after case and whitespace normalization. It does not run inference or establish semantic equivalence. Run `python3 cases/context/lengths/check.py` from `nlu-demo/benchmarks/webmeet`.

The frozen SHA-256 of paired.jsonl is `37c7dde241be134dbcab89533cdb42b803b9f229e84a49ffab743d94e3cb86e2`.
