# Heterogeneous native-tool diagnostic

This benchmark generates 180 synthetic cases across 12 retained tool families, 15 cases per family. It uses seed 108784 and a frozen fixture file. Cases vary numeric operands, record identities, state, wording and positive/negative outcomes. The exact English strings are generated from a small set of authored templates. Report the counts as deterministic template-family diagnostics, with no population or open-domain generalization claim.

- **Real English chat arm.** Run each available English variant through the unmodified Node workspace pipeline, with automatic reader selection and spell correction disabled. Each case has a fresh session and its own input facts/tasks/questions/history. Tasks include action intent and source checks. Additional readback after a potential positive mutation is diagnostic only. The host's current public API supplies observations and traces, with no direct workspace snapshot. Read-only non-mutation in this arm therefore checks observed tools only.
- **Native oracle arm.** Submit an explicit semantic-goal circuit to the same native toolkit. Use installed provider declarations for abstract arithmetic, statistics and local history/workspace results. Where the shipped catalog exposes only a typed operation, use its published task circuit. For file reads/copies, activation and interval availability, run the retained MVP catalogs and their original in-memory simulators or bound local pure functions. Those are typed controls with no claim of an equivalent unmodified English route. Keep exact native workspace snapshots before and after mutations.
- **Expected outcomes.** Score terminal completion, visible exact markers, expected native data and state separately. A pass needs all four. Tool order is never used for grading. Extra or missing calls are diagnostics. Successful file copies must preserve the source and create exactly the requested destination bytes without other effects. Activate only the qualifying workspace and change its revision exactly once. Read operations and negative controls must preserve state. Abstract-plan and typed-operation successes remain separate from English grounding coverage.

The retained MVP availability module computes earliest continuous intervals in one abstract day. It supplies no timezone, reservation, or calendar write. No retail connector was located in the original MVP. This benchmark has no external tool connections or messaging. HTTP/network fallback is blocked. Writes in the typed arm target in-memory simulators or an in-memory session workspace only.

## Run

Use an isolated checkout of the demo with its shipped build and a local goal-to-tool checkout with dependencies installed. Record the revisions printed by the harness. The first file below is frozen in commit `9330d8e` on this diagnostic branch.

```sh
node benchmarks/heterogeneous-tools/run.mjs /path/to/goal-to-tool /tmp/new-output.json
```

The harness writes per-case results and refuses to replace existing output. Run `node benchmarks/heterogeneous-tools/generate.mjs` only to check that the frozen file regenerates byte-for-byte.

## Frozen results

Node v22.23.2 ran 180 cases in 81.96 seconds against demo product source b408560, harness d103758, and goal-to-tool 7a883e08f22f52d724511ef345d4d976fcd1ddee. The fixture SHA-256 is f1fb9b5a4d54d56078059641e9cb15efa9f0f8add1939ad083b0f5c3ed82bd72. The first run exposed a numeric scoring error for results followed by a sentence period. The corrected scorer accepts terminal punctuation and rejects trailing decimal digits. All inputs and expected values and states are identical to the original frozen cohort.

| Family | Native terminal/data/state | Native also visible and useful | English fully useful |
| --- | ---: | ---: | ---: |
| Exact arithmetic | 15/15 | 15/15 | 10/15 |
| Descriptive statistics | 15/15 | 15/15 | 10/15 |
| Workspace question filters | 15/15 | 0/15 | 5/15 |
| Workspace task list | 15/15 | 0/15 | 10/15 |
| Archived conversation summary | 15/15 | 15/15 | 5/15 |
| Workspace task suspension | 15/15 | 15/15 | 0/12 |
| Archived turn status | 15/15 | 12/15 | — |
| Workspace obligation progress | 15/15 | 12/15 | — |
| Simulated file read | 15/15 | 0/15 | — |
| Simulated file copy | 15/15 | 12/15 | — |
| Simulated workspace activation | 15/15 | 10/15 | — |
| In-memory availability | 15/15 | 0/15 | — |
| **Total** | **180/180** | **106/180** | **40/87** |

The English attempts include nine positive suspensions and three absent-task controls. Three revision-conflict controls are typed-only. Six positive suspension readbacks showed the task still active. Three readbacks did not expose a task row. All 12 returned a non-executing response. The 180 native snapshots show no unintended effects. No writes appeared in English traces.

## Prioritized failures

1. **Wrong read scope.** Fifteen English attempts stopped in a tool. Examples of wrong source routing include resolved workspace questions retrieving “Resolved White,” workspace task enumeration retrieving “Cron,” and an arithmetic-mean question retrieving an article titled with a numeric operand. The stopped calls supplied none of the expected native values.
2. **Missing native goals.** Thirty-two English requests were unmatched. Typed suspension executed the expected in-memory transition and enforced stale revisions and missing identity. This difference measures exposure to English. Other unmatched requests include nominal recap phrasing and arithmetic variants.
3. **Receipt-to-reply losses.** Typed list tools returned correct records while standalone CNL said only “Returned 1 …”. File reads confirmed exact bytes but emitted “Completed: Please read …”. Availability generated correctly rendered times in its receipt while the top-level dialogue echoed the goal. Missing dependency failures could expose a tool name and status or a low-level planning diagnostic. The chat renderer already exposes returned records when it grounds the request.

The typed control receives an explicit meaning. It supplies no data outside the generated context or request. None of the cases grades a prescribed provider sequence.

## Blinded final-answer grading

The semantic judge sees the user request, initial fixture, expected outcome and the visible reply. A positive state-changing English request also includes the subsequent state read where available. The harness withholds handler sequences, traces and arm labels. Identical scenario/reply pairs share one verdict within a comparison, even when several arms produce them. We shuffle by content digest and batch up to 28 independent cases per call to the local Qwen4‑35B‑A3B judge. The existing CoQA rubric credits equivalent answers and supported partials. One unit conversion, one wrong entity and one wrong answer type accompany every batch. Independent receipt and state checks remain separate. The native requests use English descriptions of their typed goals for grading only.

| Matched comparison | Cases per arm | Acceptable | Useful partial | Plausible wrong | Obviously wrong | Unanswered |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| English host before → after scoped read projection | 87 | 40 → 60 | 0 → 0 | 0 → 0 | 0 → 0 | 47 → 27 |
| Native default → verified result presentation | 180 | 112 → 163 | 25 → 0 | 31 → 16 | 3 → 0 | 9 → 1 |
| Disjoint native default → verified result presentation | 72 | 23 → 64 | 24 → 0 | 1 → 1 | 0 → 0 | 24 → 7 |

All three controls passed in every batch (10, 9 and 5 batches respectively). The broader native comparison graded 232 distinct replies across 360 outputs. Fifty-two changed. The judge upgraded 51 to acceptable and already accepted the old answer on the remaining one. The frozen, independently computed strict outcome measure also improved, from 106 to 158. The 72-case fixture varies identities, file contents, intervals and distractors within six related families. Its strict score improved from 24 to 66. None of the prohibited synthetic fields appeared in the replies. The same native baseline received 121 acceptable grades when included as a control in the English comparison and 112 in the dedicated native run. Batch composition affects this judge. Compare arms paired within each run and consult the state tests alongside the semantic labels.

Run this after producing each arm on the same fixture. The final argument format accepts additional arms. `judge-replies.mjs` expects a new output directory and the local evaluator on port 8090.

```sh
node benchmarks/heterogeneous-tools/judge-replies.mjs /tmp/workspace-verdicts benchmarks/heterogeneous-tools/cases.json before=/tmp/workspace-before.json after=/tmp/workspace-after.json
```

The native evidence runner accepts either [the broad fixture](cases.json) or [the held-out presentation fixture](presentation-heldout.json). Run the tool repository's `scripts/evidence-presentation/run.mjs` with `PRESENT_EVIDENCE=0` and `PRESENT_EVIDENCE=1`, then use the same judge on the generated files. [Native evidence evaluation and command syntax](https://github.com/ml-circuits-research/goal-to-tool/blob/main/docs/review/native-evidence-presentation.md)
