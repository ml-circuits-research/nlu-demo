# December continuity results

[Recounted totals and hashes](summary.json) · [Protocol and limitations](../../protocols/continuity/) · [Case sources](../../cases/continuity/) · [Scripts](../../scripts/continuity/)

| Directory | Contents |
|---|---|
| [before-fix](before-fix/) | Original migrated encoder with filtered board state, wireVM-webmeet 06b29eb |
| [full-state](full-state/) | Restored scene visibility, wireVM-webmeet 59bf46d. The two first-differences files also contain the original 18 December decisions. |
| [logs](logs/) | Job output including failed runs. Absolute workspace roots are abbreviated. |
| [attempts](attempts/) | Incomplete traces retained for diagnosis. Excluded from all counts. |

The compressed files are UTF-8 JSON Lines. Each entry gives the checkpoint, source, session, turn, actual text, decisions, calls, visible reply or error and the effect grade. Paired sessions have a nested array of turns. Sol includes both the actual history and the reference-history diagnostic. Its originalTurn identifies the uncompressed author clock. A null effect digest records a rejection before a world was initialized. Predictions are logged separately from reference effects.

| pworker job | Purpose and outcome |
|---|---|
| gpu-72b158615677, gpu-989ddeb16aaa | Benchmark relocation and regression checks |
| gpu-2229ff2aed0a, gpu-cb62abab8c4b | Generated and Sol panels before the encoder fix |
| gpu-a78dc85871e6, gpu-e2615617fa98 | Sol reader escape handling and an invalid attempt to digest an uninitialized rejected state. Both failed before a complete result. |
| gpu-ef11f28adbb0 | Both panels after the fix, with original stored schema |
| gpu-766d514ddfb0, gpu-7f9719b1da53 | First attempt could not fetch a local reader asset. Second produced the paired inputs but failed while counting the session wrapper. |
| gpu-8d4908993614 | Paired sessions and supplements, both models |
| gpu-24d7c74c1f4d | Three-way toolVSS input and output verification |
| gpu-a7a961419202 | Verification loader initially assumed the steps checkpoint used the roles provider. It failed before comparing predictions. |
| gpu-f8556608ec40 | Three-way wireVSS verification with the original steps loader |
| gpu-4e362aa4aaf3 | Post-fix tests for both repositories |

## Clarification follow-through

[Recount](clarifications.json) · [Script](../../scripts/continuity/clarifications.py)

This is a retrospective breakdown of the already inspected generated panel. The denominator comes from the original labels, including turns on which the model never asked or resumed. The training counts are eligible editor recipe labels, excluding weak additions and held concepts. They describe the available data, not the number of optimizer updates. The prediction counts use the existing strict grades. A chain passes only if every turn from the question through the answer passes, including any intervening turns. A subsequent report must use the same reference addressing prefix.

| End of the measured chain | toolVSS | wireVSS |
|---|---:|---:|
| Ask for one missing fact, then use the answer | 143/150 | 118/150 |
| Same, with one or two other turns in between | 33/33 | 22/33 |
| Ask, store and answer the next lookup on the same field when present | 104/119 | 84/119 |
| Ask for a missing endpoint, then connect the intended nodes | 43/66 | 47/66 |
| Resolve a choice among people or entities, single response turn | 93/120 | 7/120 |

The 22 generic drawing questions are final turns. They provide no evidence of follow-through. Many personal prompts explicitly request a question. Neither initiative in an open conversation nor personality estimation is measured. Recount from benchmarks/webmeet with `python3 -B scripts/continuity/clarifications.py | diff -u results/continuity/clarifications.json -`.

[Question opportunities](coverage.json) explain a major bias. All 3,631 eligible training requests for tool.dialog-ask in the editor base and all 150 corresponding generated test requests start with the same token, “Ask”. None of the 515 selected Sol targets requires any of the six clarification or continuation calls counted by [the audit](../../scripts/continuity/coverage.py). This supplies no estimate of how often either policy independently recognizes a need to ask. The counts exclude supplements, grammar-labelled additions and held training concepts. This is a data audit only. No input tokens are inspected by the scorer to determine success.

## Tool boundary regression

After wireVM-webmeet 0dcacfa, [gpu-77615f161525](logs/gpu-77615f161525.log) repeated the four panels on both models. All eight gzip traces matched the archived full-state files byte for byte. The logged checksums can be compared to summary.json. The test runs are gpu-0093af083cf2 and gpu-2d170b203e7c. The training adapter check initially failed on the default system interpreter (gpu-8ce481fa0b6e). The project's existing nlp-venv interpreter passed the CPU probe for both strategies (gpu-c9d4ae8fa88f). Probe losses come from untrained initial parameters and have no bearing on policy quality. The development loader probe is gpu-a935ae83bb95.

## Development controls

[toolVSS roles](development/toolVSS/selection.json) and [wireVSS steps](development/wireVSS/selection.json) were each evaluated with their original weights in gpu-d3e58f6a0b9b. These are inspected development sessions. The comparisons exclude the misc module, reserved concepts and grammar-derived WebMeet additions. The provider names correspond to reference actions. Personal fact management includes identity and correction. No personality estimation was measured. Verify every row and the selection totals from benchmarks/webmeet with `python3 -B scripts/continuity/verify-development.py`.

| Reference provider | toolVSS | wireVSS |
|---|---:|---:|
| Diagram | 9,866 / 11,506 | 10,657 / 11,506 |
| Profiling | 4,616 / 6,798 | 4,793 / 6,798 |
| Knowledge | 200 / 200 | 190 / 200 |

The release check in gpu-6cb8074e2f75 used an isolated copy of the tracked site. It did not deploy a new release.

### Current runtime confirmation

| Checkpoint | Drawing / 14,959 | Old dialogue / 14,013 | Sol own / 515 | Sol prepared / 515 | Complete / 240 |
|---|---:|---:|---:|---:|---:|
| toolVSS roles | 11,532 | 9,592 | 52 | 154 | 0 |
| wireVSS steps | 12,615 | 8,575 | 53 | 140 | 0 |

The runtime is wireVM-webmeet 0dcacfa. The [provenance check](../../scripts/continuity/provenance.py) binds all eight digests logged by the post-audit run to the complete [raw traces](full-state/). It calls the original recount without changing the grading code. Later plan and review commits contain no runtime changes.
