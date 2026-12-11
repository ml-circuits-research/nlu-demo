# Conversational recovery: actual versus reviewed semantic goals

2026-12-11. **Negative result: replacing the reader's semantic goals did not
produce an additional correct final answer in the 30-case failure audit.**
No inference code, catalog, knowledge pack, or learning mechanism was changed.

## Controlled comparison

A uses the released reader. B substitutes manually authored and reviewed
semantic goals at the reader response boundary. Original text, syntax, context,
planner, catalog, source data, and execution limits are unchanged within each
configuration. This is an SG-to-execution diagnostic, not a syntax-only runtime.
The identity-substitution control preserved the original response and calls.

Inference pins: demo `808f24592c9627b0c98ebaa992141f66bd50c844`, toolkit
`9ea294dd70181363d7d95c7817745bc500dcd644`, packaged reader
`ba24630b086b0c01219e64bffd33fdb5cda028ac`. Later UI-only releases do not change
these inference pins. All 450 rich A replays matched the frozen original
225-question runs in both configurations for final answers, source cards,
reading text, failed flags, and handlers.

The 30 cases were selected from previously unsuccessful P12 answers using a
fixed hash ranking: three per complexity category, followed by three remaining
cases. They include 27 non-answers and three wrong answers. They are deliberately
a failure sample, not an estimate of overall accuracy. An additional user
multiplication probe is reported separately. All 31 reviewed circuits pass the
archived upstream form checker. Schema validity is not a semantic correctness
proof: original ambiguities and representation limitations are recorded with
the reference circuits.

| Configuration, 30 failure cases | A: actual SG | B: reviewed SG |
| --- | ---: | ---: |
| Default: correct substantive answers | 0 | 0 |
| Default: wrong substantive answers | 3 | 1 |
| Default: non-answers | 27 | 29 |
| Additional server sources: correct substantive answers | 0 | 0 |
| Additional server sources: wrong substantive answers | 3 | 1 |
| Additional server sources: non-answers | 27 | 29 |

Removing two wrong answers by replacing them with non-answers is not an answer
gain. The remaining internally `solved` answer is an incorrect album-release
date. Related source titles and intermediate entity IDs are not credited as
answers to the requested question. Root reviewed every final B reply in both
configurations; no LLM answer fallback was used.

## Observed failure boundaries

Default B ends unmatched before native execution on 24/30 cases: 17 report
`unsupported-goal`, seven `surface-scope`. With additional server sources,
19/30 end unmatched: 13 report `unsupported-goal`, six `surface-scope`.
These are the actual projector diagnostics, not inferred missing tool types.
The remaining B cases reach execution but still fail to give a correct final
answer. For example, the Millennium request retrieves a source titled
"Stieg Larsson" but establishes no accepted answer to its authorship question.

No sampled native search ended with a budget status. Exposed searches report
complete exploration of their generated search space, with at most 1,280
expansions in default and 1,343 with server sources. This does not prove that
the desired plan is impossible: unprojected semantic roles never become search
obligations. Increasing search budget alone does not address that omission.

The multiplication probe is especially clear:

- A loses multiplication in SG and performs four irrelevant knowledge reads,
  ending with a Mariner 10 non-answer.
- B preserves the factor and repetition ambiguity but ends `unsupported-goal`
  without an arithmetic call.
- A separate native arithmetic control verifies both exact powers, `10^10`
  and `10^11`. This control is not counted as a successful chat response.

Thus both input information loss and downstream lowering are real problems.
A direct syntax-to-goal route could preserve the lost operator, but would still
need a reliable translation into typed executable obligations.

## Full baseline and limits

On all 225 P12 questions, the original machine labels were nine acceptable,
13 wrong, and 203 unanswered for either native configuration. The documented
[manual adjudication](../benchmarks/mintaka/current-release-root-review.json)
accepts one valid alternative answer: **10 acceptable, 12 wrong, 203 unanswered**
(4.4% acceptable). This is a grading correction, not an implementation gain.
Raw machine grades remain unchanged. B was run on 30 failures, not all 225;
it does not establish an oracle ceiling for the complete panel.

Timing is diagnostic, not an acceleration claim: median / nearest-rank p95
on the same 30 cases are 1,751/2,466 ms for default A and 1,020/3,785 ms for B;
server-source A is 2,303/4,119 ms and B is 1,685/4,371 ms. Separate processes,
cache state, scheduling, and fewer attempted operations affect these numbers.
Faster non-answers are not useful progress.

## Decision supported by this result

Do not treat changing the reader or importing more facts as the next sufficient
fix. The dominant observed boundary is SG-to-obligation projection. A focused
next experiment should make equivalent SG structures produce the same typed
obligations, preserve their conditions, and exercise existing atomic tools
through ordinary planning. It should include actual-reader and reviewed-SG
arms, positive controls, and unseen structures. Syntax may supply a separately
logged candidate where SG lost information; it must not become another
question-to-tool dispatcher. No new experiment or runtime recovery patch has
been started after this A/B result.

The [evaluation pack](../benchmarks/conversational-recovery/README.md) contains
the frozen sample, reviewed circuits, paired final replies, disclosed blockers,
calls, timing, search summaries, and replay instructions. Rich raw traces and
validated SOP exports remain outside Git. Existing structural-learning results
are unchanged and do not demonstrate conversational improvement.
