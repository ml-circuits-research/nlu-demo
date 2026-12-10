# Natural Questions reader and routing audit

The complete 3,610-row NQ-Open report from release `0f8def0` recorded seven `error` turns and 13 `invalid_input` turns. All 20 reproduced with the exact release bundle, brainVSS, hybrid spelling, and a new conversation for each question. None reached a tool. The [trace artifact](nq-runtime-readings.json) contains the exact selected syntax and semantic-goal circuits or records that the reader emitted no goal.

The fixture identifies questions by **zero-based NQ-Open Original Dev source index** and original UTF-8 question SHA-256. It excludes raw question strings, gold answers and model answer text. Only question text entered the workbench. The released question data and traces derived from it are attributed under CC BY-SA 3.0. [Pinned data](https://raw.githubusercontent.com/google-research-datasets/natural-questions/fb26a3073b1fe636c97302890a27b491d6530130/nq_open/NQ-open.dev.jsonl) · [Dataset and license](https://raw.githubusercontent.com/google-research-datasets/natural-questions/fb26a3073b1fe636c97302890a27b491d6530130/nq_open/README.md)

## Reader and schema findings

| Observation | Count | Source rows |
| --- | ---: | --- |
| Syntax circuit emitted, semantic goal absent | 7 | 358, 424, 936, 2839, 3188, 3489, 3490 |
| Goal root referenced by its own subordinate query | 4 | 364, 1001, 1884, 2729 |
| A role atom occupied the string-or-reference `property` slot | 6 | 798, 1408, 1782, 1821 (`user`), 2213 and 3267 (`asked`) |
| Referenced semantic wire had no slots | 2 | 1550, 2694 |
| Decimal literal occupied integer-only `minimum` | 1 | 850 |

All seven missing goals had one selected syntax circuit. Their fragment roots range from a price query with no explicit verb (358), an interrogative embedded in a prepositional frame (424 and 2839), compressed or title-like inputs (936, 3188, 3489), and an unfinished cloze (3490). The pipeline reported each as a runtime error because the reader returned no semantic goal. This trace does not identify an engine crash or locate which individual reader rule discarded the goal.

The four root references occur in relative or infinitival constructions that attach an identifying action to a queried person. For example, row 364 emits a woman query whose purpose is the canonization action; the action's theme is the first wire itself. The schema rejects that back edge. Rows 1782, 1821 and 3267 mix ordinary title/name tokens with dialogue deictics or interrogatives, despite unchanged spelling. Row 2213 places the open source question's `asked` marker on a modifier instead of a query role. Row 850 reads a fraction into an integer field; discarding the fraction would change the question.

Four flagged turns had spell edits. A second replay with just spelling disabled isolated two failures that clear at the form boundary (798 became a valid query that stopped in extraction, 2694 became a valid unmatched query). The other two remained blocked (1408 still had an ill-typed `property`, 2839 still had no goal). This identifies both spelling-sensitive and spelling-independent errors. The trace artifact retains the changed spell-input digests and both reader outputs.

## Routing and QA contrasts

In the full report, 59 turns made 62 `claims.record` calls and two more reached `claims.lookup`. The record tool wrote session-local claim memory and reported a solved tool turn. All 59 were scored as question-answer misses. Both lookups stopped without an answer. These are separate from the 20 zero-call reader/form failures.

- Row 90 is title-like and split into two information circuits. Both routed to `claims.record`. Row 430 is an incomplete definition. Its information circuit lacks the value sought by the cloze and was recorded as a statement.
- Rows 562 and 2725 are questions with an embedded interrogative. The release emitted an information circuit with no open interrogative slot, then recorded it. Row 562 also has a spelling change. Row 2866 emitted a query with `possessor=user`, diverting a public geography question into a personal-claim lookup.
- Row 2148 demonstrates a passage QA abstention after search and extraction. Row 1414 demonstrates a passage QA scoring miss after all three tools ran and a literal span was verified. A span verification establishes source identity and offsets. The benchmark result shows whether the delivered answer matched the expected answer.

## Current claims grounding

The current bundle was checked against all 59 original claim-write rows using a fresh brainVSS conversation for each row and the same hybrid spelling profile. The audit applied the bundled claim grounder to each successful primary and available alternate reading with an empty claim store. It inspected 96 eligible readings out of 97 and made no writes during this check. The exact host bundle and wrapper digests are in the artifact.

The current claim grounder offered a write for 33 primary readings, plus one alternate-only row (772). The other 25 rows surfaced no write candidate. This count isolates the claims guard. An alternate projection may be unused when the full host already has a different resolved route.

A full replay on `a861b01` confirmed actual writes for rows 562, 705, 2215 and 2725. Row 772 only offered a choice and made zero calls. Two independently authored minimal reproductions also each made one local claim write in a fresh brainVSS conversation with spelling enabled.

- `the town is in which country` emitted a `semantic-goal.info` with `location="country"`. The open location slot was lost.
- `this process is called` emitted a `semantic-goal.info` with a theme describing the process and no name. The incomplete predicate still passed the assertion gate.

## Generic repair directions

Use a schema-aware emitter and check the resulting circuit before planning. Relative clauses need a representation that preserves the shared argument without making an illegal reference to the goal root. Select legal argument slots based on the interrogative and retain ordinary names and title words as lexical tokens. Merely quoting an illegal role marker would conceal the grounding error. For arithmetic quantities, emit a fractional representation only when a declared schema can preserve it. Recognize empty cloze placeholders as gaps or abstain. An absent semantic goal is an unresolved reading and can lead to a typed clarification for the user.

Require positive evidence of a complete assertion before writing claims. Treat an embedded unresolved interrogative and a trailing cloze as reasons to withhold the write. The guard must use both syntax and surface evidence because malformed semantics can lose an open argument. Apply the same intent restriction to alternate readings and keep personal lookup tied to an explicit personal reference. These changes address routing independently of passage-retrieval and answer quality.

## Reproduce

Check out `0f8def0c734179f48680d02a92e810c65d794fc0` in nlu-demo with its archived build assets. Verify the NQ-Open file SHA-256 and workbench artifact digests listed in the trace artifact. Use `scripts/node-pipeline.mjs` on that checkout to open a fresh pipeline for each selected row and call `handleTurn({id: 1, text: row.question, reader: 'brainvss', spell: true}, callback)`. Capture event stage 0 for spelling, stage 1 for selected syntax, stage 2 for semantic goals, and stage 3 for validation findings and tool calls. Capture the final event's `failed` flag separately. The four spelling controls repeat the same operation with `spell: false`. The contrast cases use the same release and reader. See the [benchmark runner](../benchmarks/classic/run.mjs) for the input and event handling used by the full report.

## Replay after changing admission and clarification

On release `8a8e9b7`, a fresh, spell-enabled brainVSS chat session replayed each of the 59 original question inputs that had caused 62 session-memory writes. All 59 ended unmatched with zero tool calls. This fixes the unwanted side effect; these 59 questions still earned no answers.

The same host replayed all 20 original schema and missing-goal failures. Nineteen requested clarification with zero tool calls. For source row 798, rereading the original spelling recovered a valid question, ran passage search and extraction, and stopped when the reader found insufficient evidence. No invalid circuits entered a tool. These are diagnostic replays of previously observed cases.
