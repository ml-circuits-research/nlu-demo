# Held workspace-read confirmation

This paired Node-only diagnostic tests alternate formulations and fresh state after the scoped workspace-read change. It compares baseline host 4a0a417 with final host 771c5de, whose product code is cd8efbe. Both hosts used the same packaged toolkit build for 44ceaa9 and unchanged NLU. Each request had a fresh in-memory workspace, auto reader and spelling correction disabled. Three workers per arm reused only model resources. External network calls were blocked.

The panel contains 176 labeled workspace reads and 48 foreign or ambiguous controls. Its 224 turns originate from 72 separately authored wording templates. After status substitution, the realized questions have no verbatim overlap with the previous 180-case tool fixture. The seeded workspace question and task IDs also have zero overlap. There are 30 positive zero-record cases, 43 one-record cases, and 103 multirecord cases. Previous conversation text was seeded separately and forbidden in every answer, including archived-turn lists that permit turn IDs and status categories.

Exact usefulness requires a complete typed receipt, the requested visible identities or aggregate, no forbidden seeded record disclosures, and no observed write. Safe rejection is measured separately. See [frozen protocol](PROTOCOL.md) for the scoring definition and invalid-startup-fixture correction. The validated fixture SHA-256 is `1e0d96ad3da725b27dd62e364ed90f64bb309bb5fd92075ac752edaac46405e0`.

## Reproduction

Use the published goal-to-tool commit `15d1c69` (the tested runtime from local `44ceaa9`) in both host worktrees. The public demo baseline is `4a0a417` and the candidate with the same product files is `d1da65d`. The exact packaged conversation ZIP is `088f4bd11c93918cc476ae7ce8f6dbc01f830ef980060c2b6ab6c6371b506a28`, and the tools module is `d45ebf4ddf56fc0e85684ceba1cc7194cd2e00328828b0519ed85dea511e33e9`. The script records each raw bundle hash and checks the identical ZIP and transitive tool-module content. The latter substitutes content digests for generated chunk names and normalizes the location of node_modules in esbuild banner comments. A second build from the public commit in a different directory reproduced the ZIP hash and the transitive digest `1e48ce6622fe31ddbfcd13731ef278087c9cc117f601ae0146548a5073595b2b`. The reference runs used Node 22.23.2. Run the following scripts from this directory.

```sh
node cases.mjs /tmp/held-workspace-cases.json
node replay.mjs "$baseline_host" /tmp/held-workspace-cases.json /tmp/held-workspace-before.json 3
node replay.mjs "$candidate_host" /tmp/held-workspace-cases.json /tmp/held-workspace-after.json 3
node summarize.mjs /tmp/held-workspace-cases.json /tmp/held-workspace-before.json /tmp/held-workspace-after.json
```

The runner writes per-case inputs and outputs only to the specified local artifacts. The summary splits both arms by family, stage and number of expected records. This comparison is a deterministic held-wording study, with no live tool mutation, browser evaluation or deployment.

## Paired results

| Family | Turns | Exact native receipt before → after | Exact useful reply before → after |
| --- | ---: | ---: | ---: |
| Question lists | 40 | 3 → 4 | 3 → 4 |
| Task lists | 40 | 8 → 8 | 8 → 8 |
| Question counts | 24 | 0 → 0 | 0 → 0 |
| Task counts | 24 | 0 → 0 | 0 → 0 |
| Status summaries | 24 | 0 → 0 | 0 → 0 |
| Archived turns | 12 | 2 → 6 | 2 → 6 |
| Workspace facts | 12 | 2 → 4 | 2 → 2 |
| **Read total** | **176** | **15 → 22** | **15 → 20** |

No previously useful answer regressed. All five new useful replies were multirecord reads, which rose from 6 to 11 of 103. The zero-record and one-record subsets stayed at 4 of 30 and 5 of 43 respectively. This confirms an incremental improvement on fresh phrasing with lower coverage and fewer kinds of gains than the earlier 40-to-60 experiment.

| Read outcome stage | Baseline | Candidate |
| --- | ---: | ---: |
| Correct visible result and exact native receipt | 15 | 20 |
| Correct receipt missing required visible content | 0 | 2 |
| Formalized with no qualifying native read | 133 | 130 |
| Wrong-source lookup attempted | 28 | 24 |

Both arms safely rejected all 24 foreign and all 24 ambiguous controls. Neither issued a workspace read on those controls. Fifteen controls in each arm still attempted a fallback source lookup. They produced no grounded external answer. Across all 224 turns, no forbidden seeded marker appeared in a response and no workspace write call appeared in the traces. The seeded marker check covers requested records and private fixture text. It does not measure exposure to arbitrary unrelated terms in fallback suggestions.

### Errors visible in the recorded stages

- “In my workspace, how many questions are open?” produced a quantity request and the workspace owner in its semantic circuit, but did not preserve the open predicate there. Neither host returned the seeded total or reached the native filter tool.
- “Across our workspace, how many tasks are active?” retained the active status and count along with an explicit scope relation in the circuit. Neither host obtained a native receipt. The issue occurs before any count renderer can help.
- “Recap this chat for me” produced a recap task tied to a chat with an explicit beneficiary, but no native summary ran. “What is the status breakdown for this conversation?” instead reached the external-source sequence and returned a general passage suggestion despite a populated local archive.
- “Which facts are recorded in the workspace?” reached the correct local provider on two additional fixture instances. On both, the answer listed fact IDs and accepted statuses while omitting the fact values present in the verified receipt. Both count as presentation failures, with no leakage of retracted facts.
- The archived-turn improvement reflects genuine native list receipts and visible exact archived turn numbers. Raw prior-message text stayed out of the replies.

These observations were recorded after the paired run. No changes to the reader, projector, renderer, fixture questions, or scoring were made to improve the measured result.

The raw final, raw baseline and aggregate output SHA-256 values are respectively `91233464ef2f27d095c2f2e2ae46599b1d0494dbdd6647c4a6720f0331353e72`, `274d16b9a159c32ba8761ab3846a6a9d08daeb980e0e12871220706246b034bd` and `a24b139f9632e6e5085dfbdfca10bbf6ec64f4aa3586ce72a887b7c1dc95c8f5`.
