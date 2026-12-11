# SG fragments: ordinary session integration and review evidence

**The unchanged learned methods now execute through the ordinary persistent
ThinkingSession: 40/40 fresh requests verify across five source revisions each.**
The baseline and atoms-only control verify 0/40. This confirms integration of
the earlier finite-source result; it is not a public chat or language score.

| Measurement | Baseline | Atoms only | Atoms + learned methods |
| --- | ---: | ---: | ---: |
| Requests verified on all five contrasts | 0/40 | 0/40 | 40/40 |
| Verified episodes | 0/200 | 0/200 | 200/200 |
| Request-contract rejections | 200 | 200 | 0 |
| Native calls | 0 | 0 | 2,600 |
| Cumulative native expansions | 0 | 0 | 1,815,600 |
| Median full session submission | 1.57 ms | 1.55 ms | 169.87 ms |
| False verified outcomes | 0 | 0 | 0 |

The original checked SG asks for a count of the intersection of two constrained
sets. Both sets use a common class and different metric thresholds. Training
contains reusable set and count methods, rather than this entire composition.
The new panel uses seeds 3001–3040 and the same composition family as V5; it
tests session integration, rather than another structurally new transfer.
Each session receives the same original
across five authorized source revisions. Every request has at least three
different correct counts across its contrasts, including empty results.

Both controls pass the original query into a task-oriented native contract
without an applicable root projection. They stop with `root_kind` before any
tool call; these are not exhausted searches or evidence that the planner cannot
solve a supplied executable task. The learned arm accounts for all 18 slots,
produces a scoped temporary task/catalog extension and executes 13 real calls.
The existing ReAct loop validates receipts and replans between observations.

All arms have the same installed tools and limits: 20 calls, cost 20, and per
planning invocation 2,048 expansions, 64 solutions and depth 32. Each successful
episode costs 13 and uses 9,078 cumulative expansions. The controls consume
less work because they stop earlier. This is not an equal-compute speedup.

## What changed

A trusted, explicitly configured request projector can append typed dataflow
rules and one fresh goal to the session's catalog for a single turn. It cannot
replace tools, policies, fact types, providers or the base catalog. Bound tool
registrations are genuinely recompiled against the active catalog; the catalog
identity guard remains enforced. Derived rules cannot supply authorization
prerequisites, including transitive policy dependencies.

Projection accounts for every original semantic slot exactly once and rejects
pending roles in a purported complete projection. The original request and its
controls remain available. Host caps are retained and pinned in the journalled
request, including fractional time/cost caps. A restored turn regenerates its
extension using the configured projector and an authorized source revision.
Source revision, turn namespace and ordinary native proofs prevent an old
receipt from satisfying a new request merely because its value happens to match.

Configuration identity and callback references are pinned when the session
opens. Coverage declarations are checked for integrity; a trusted semantic
adapter is still responsible for interpreting those declared roles correctly.
A coverage list alone is not a proof of semantic equivalence.

## Review artifacts and reproduction

- [Frozen originals and source/catalog digests](schema-learning-v6/frozen.sop).
- [All 600 outcomes with visible replies, exact effective requests, proofs, receipts and timings](schema-learning-v6/outcomes.sop).
- [Freeze/outcome schema](schema-learning-v6/freeze-schema.sop), with the reused [case schema](schema-learning-v5/fragment-root-schema.sop).
- Unchanged [atomic declarations](schema-learning-v5/atomic.sop) and [selected learned methods](schema-learning-v4/selected.sop).
- [Session protocol, fixtures and runner](https://github.com/ml-circuits-research/goal-to-tool/tree/main/skills/learned-obligations/session-projection).
- [Short implementation report](https://github.com/ml-circuits-research/goal-to-tool/blob/main/docs/learning/baseline.md).

The panel was frozen in `6d89d99`, executed at `5b36a34` and exported in
`bf98d8c`. Frozen SHA-256 is
`44ea59f672595d75b77bb8cc40c093d7d0dcad978ee1ef9191cc2f7aa69a6554`;
outcomes SHA-256 is
`8e5415c2da9eab6e3351b4b467b6894b132156be3328c5093d70a24a4937af7d`.
These hashes identify review artifacts; they are never inference features.

Root independently evaluates the actual SG selectors against the finite rows,
joins the 600 compact records, and checks terminal support, source/revision,
turn identity, limits and all 2,600 parsed observation circuits. Focused tests
cover persistent history, source changes, cancellation, unavailable providers,
policy denial, exact consumed roles, configuration mutation and
pause–restore–resume. Journal checks reject coordinated cap/request tampering
before another tool call. These are authored integration controls, separate
from the frozen panel.

```sh
node skills/learned-obligations/session-projection/run.mjs /tmp/new-session-run
node skills/learned-obligations/session-projection/export.mjs /tmp/new-session-run /tmp/new-session-outcomes.sop
node --test skills/learned-obligations/session-projection.test.mjs
```

## Remaining boundaries and next diagnosis

The library is opt-in. This removes the ordinary session's fixed-catalog
integration obstacle for the tested interface. It does not map the existing
production RDF or conversational tools onto that interface. Those contracts
have different effects and source-completeness semantics. No language reader,
production knowledge or public QA score changed in the frozen experiment.

The tested world is finite and complete, with `source/revision/job/value`
effects and explicit derived input links. Arbitrary guards, ambiguous methods,
missing-attribute semantics and scalar-reference source-read chains remain
unsupported. The learner mines expression trees rather than general shared
DAGs. The selected library does not automatically restore omitted methods.

A future production transfer must first align a real source's typed contracts,
then submit the same SG through the normal host, substitute providers, vary
source revisions and supply intermediate observations. Diagnose unmatched SG
roles, missing observations, missing operators and exhausted search separately.
Do not relax a verified goal merely to reduce refusal counts. Constructive
partial replies can state supported observations and the remaining obligation
without claiming that obligation was proved.

## Live chat inspection and partial presentation

Separate implementation commits `9ee5435` and `25deac2` add an optional detached
debug observer and a shared observation-format decoder. Demo `c437d39` streams
actual goal assessments, compiled plans, accepted observations and terminal
diagnostics. A muted line below the question shows the latest step; the trace
retains the history, multiline SOP circuits and measured durations. Preparation
and planning duration includes source hydration. Tool duration is measured
separately. Debug callbacks are awaited, so display overhead consumes the
cooperative budget. Source-protected runs retain lifecycle/timing only.

An accepted, active read receipt can supply a cited candidate excerpt when
the complete goal remains open. The presenter checks operation/tool identity,
acceptance, active evidence, exact quoted offsets and matching citation
metadata. It explicitly leaves relevance and full-answer verification open.
No observation is invented, and no new corpus, neural model or question-specific
planning rule is added. This mechanism has not yet had a broad answer-quality
evaluation; the frozen V6 numbers above precede these display changes.

Focused Node checks record 11 toolkit passes and 18 demo passes with one
optional title-data skip. The default chat returns 63 for a fresh addition and
emits real plans/accepted observations before the reply. A named-source control
uses the same public entry with its explicit native-catalog option. A real
native read supplies a partial candidate; inactive, forged, missing and uncited
receipt controls do not. These authored controls are not a public QA score.

One pre-existing gap was reproduced at demo `6041ce7` with packaged reader
`ed585ec655994b6de4697c6f9b5e0e39ad1a9145`. With the passage “Mina stored the
spare key in the blue drawer. Leon carried the red bag to the station.”, asking
“What is Mina's favorite food?” produced no executable route or citation. The
reply correctly identified food/Mina but redundantly requested a single
sentence naming the subject. The generic anchored-passage presentation now
keeps the understood relation, says it is unverified and suggests relevant
evidence. The absent executable projection remains unresolved; this is a
presentation improvement, not a newly answered question or a source read.
The revised check judges that distinction rather than requiring a particular
tool call. Neither request is inference knowledge or a learner example.

## Current reader and integration upgrade

Following the request to ship current models, the release now builds published
NLU `ba24630b086b0c01219e64bffd33fdb5cda028ac`, replacing the old `ed585ec`
distribution. The clean conversion uses installed defaults without model/head
overrides. BrainVSS `v24-ka-c24-slim`, rVSS `vsa2k2hmm-d22seg-e1` and the supported
goal-head weights are already the current installed checkpoints; this is not
a new neural training run. The portable runtime, rule code, schemas and shared
assets are rebuilt from current published source. The reference scorer remains
off under its documented default: the newer experimental scorer did not show
a significant gain and broke controls. Spellchecker `253b3dc` is already the
latest published version, with identical shipped module and asset bytes.

Four official upstream portability tests pass, including syntax/beam parity
for both readers and semantic rule/head checks. A separate native-versus-portable
goal-session probe matches 28/28 cases with no errors. The observed five-message
brainVSS median is 96 ms native and 144 ms portable; this small runtime sample
is not a general speed comparison. Parsed model-member SHA-256 values are:

| Member | SHA-256 |
| --- | --- |
| `brainvss.bin` | `91f5581851987068f242389c1411fea62e46c6827921b29bc035a72a43cade94` |
| `rvss.bin` | `b180898749f2aa7b51bbd03f730e6b158f1a4e54e346d71e56f4a1af16b823c7` |
| `goal-heads.bin` | `7d9418442e0cda4901e10b7ce615a5f7b05f82513068665ae5cc23ff82491fef` |

Toolkit `8b11143`/`484cda7` aligns the schema and generated profiles with date
parts, decimal measurements/bounds and the result role. Previously, valid
new reader packets could be rejected by the older validator. Admitting a slot
does not establish a corresponding executable interpretation: unsupported
clauses must remain open. Consumer checks accept new date/measurement circuits
without treating them as solved requests. Actual Node addition and occupation
queries still emit accepted live steps; a scoped date query reads evidence
but remains unresolved rather than claiming a nonexistent result.

Demo `6a65858` also removes syntax access from the primary semantic-only path.
The existing Schema.org syntax-assisted interpretation remains in the explicit
tolerant whole-question path. Strict projection checks and staged/native
Schema.org controls pass (five tests), and new UI role labels preserve complete
date/measurement descriptions. These fixes address two integration failures
found by the first unpublished full release check; neither failure was hidden
by deleting its test. Final release validation is recorded separately below.

The complete check with the new reader then exposed six compatibility failures.
The grouped fix (`9ea294d`, demo `be1872b`) admits explicit relative-clause
participant links only when they point to the same described root, in property
and comparison SOP patterns and the workspace-state reader. Wrong-root
participants remain rejected. A generic bounded argument-path alternative
handles numeric operands in either declared carrier: it requires exactly one
grounded path, rejects ambiguity and preserves all other slot coverage. No
additional skill/provider dispatch entry or entity-specific rule was added.

The six existing release regressions pass in a freshly rebuilt diagnostic
distribution. Final-answer assertions remain; only the temporal representation
assertion accepts the new canonical date form, and the native trace assertion
accepts its existing single/array container forms. Focused toolkit controls
record 44 passes and one optional skip, including altered participants and
extra/ambiguous operand roles. These are compatibility results, not newly
measured public answer-quality gains. The first unsuccessful full check is
retained in the local release log and was never published as a tested build.

Final clean release validation at toolkit `9ea294d` and demo source `83cada6`
passes: **1,074 toolkit tests**, 11 optional skips, zero failures; **110 demo
tests**, 16 optional skips, zero failures. Package verification and current
upstream schema verification also pass. The resulting staged distribution
uses NLU `ba24630`, rebuilt from its clean published source, and preserves the
current spell distribution. Runtime/model changes are now tested together;
the failed intermediate builds were not published. A final packaging check
also pins the reader's archive URLs by content so a cached shared ZIP cannot
silently override the selected reader revision.

Static release `9741490bb3533f74b364314c` includes the live UI and the complete
current component stack. Packaging test `ad15fbf` checks content-addressed
archive URLs and predecessor retention. A real import of the generated reader
runs both rVSS and brainVSS on fresh addition text, fetching only the four
checksum-verified archive aliases. Generated assets are committed in `8fa702e`;
their canonical component bytes and source manifest match the fully tested
prepared build. The last actual public generation `79952b6` is retained instead
of consuming that slot with an unpublished intermediate build. All 21 current
and 17 predecessor aliases and their chunk references exist and match their
content hashes. No browser automation was required.

## Previous studies remain intact

- V3: [frozen inputs](schema-learning-v3/frozen.sop), [full archive](schema-learning-v3/library.sop), [negative outcomes](schema-learning-v3/outcomes.sop). Both arms remain 0/40.
- V4: [selected methods](schema-learning-v4/selected.sop), [outcomes](schema-learning-v4/outcomes.sop), [budget audit](schema-learning-v4/budget-audit.sop). Selected 40/40; both controls 0/40.
- V5: [frozen query-root cases](schema-learning-v5/frozen.sop), [outcomes](schema-learning-v5/outcomes.sop), [original review](https://github.com/ml-circuits-research/nlu-demo/blob/c7b06a8/fail-proposal/schema-learning-experiment-review.md). Generic learned 40/40; both controls 0/40.

These panels use different inputs. Their scores are not one longitudinal
benchmark, and none establishes GPT-2 or GPT-3 equivalence.
