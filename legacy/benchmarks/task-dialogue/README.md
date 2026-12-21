# Grounded task dialogue with private tables

How well does the ordinary English chat use a new table when a real user asks for help across several turns? The Stanford in-car dialogue corpus supplies a private knowledge base for a driver and assistant conversation. The original release contains 3,031 conversations across calendar, local weather and points of interest. This study uses original utterances and tables from the public development subset distributed with Alexa's contextual rewrite corpus. It excludes reformulations, human system replies and annotations from inference. [Authors' paper](https://aclanthology.org/W17-5506/) · [Pinned development release](https://github.com/alexa/alexa-dataset-contextual-query-rewrite/tree/824b77aa499e0898ce60849f4c739a7265302358)

Thirty complete conversations per domain were sampled by sorting a frozen hash of the conversation identifier. The panel has 90 independent conversations and 245 user turns with a subsequent recorded human response, including 102 navigation, 77 weather and 66 calendar turns. Empty tables were retained. The two ordinary Node sessions got identical original user turns and carried their own prior replies. One arm received the rows as a selected passage with literal column labels. The other imported the rows as active session workspace facts, with a stable row identifier, the table title as concept and the row object as value. Neither arm received task labels as planner hints. Neither had a route launcher, calendar writer or external service. The host retained its usual local session-memory behavior.

| Visible result | Table as selected passage | Table as workspace facts |
| --- | ---: | ---: |
| Acceptable | 11 | 16 |
| Useful partial | 0 | 2 |
| Plausible wrong | 2 | 1 |
| Obviously wrong | 0 | 0 |
| Unanswered | 232 | 226 |
| Cited final replies | 2 | 1 |
| Acceptable replies with a citation | 0 | 0 |

The judge saw the private table, original conversation, the corresponding arm's earlier replies and human references. It graded supported alternatives and justified clarifications. It was told that a claimed external change needs an actual effect. The same local Qwen judge and rubric ran on 13 whole-conversation batches per arm. Every unit conversion, wrong entity and wrong type control passed in each batch. These are diagnostic final-answer judgments, not the paper's entity-F1 or human ratings. The two arms differ in source representation and context routing and should not be read as interchangeable performance samples.

The passage arm stopped before any tool in 229 turns. Of the remaining 16, only two reached a verified passage outcome. In the structured arm none of the 245 turns called the workspace fact lookup to read a supplied table row. Seventeen attempted public-world or passage retrieval. Two turns recorded session claims: one stated a calendar detail, while a user seeking a type of food got a promise to remember the request. Neither operation booked or navigated anywhere. Fifteen of the 16 acceptable responses in that arm were conversational responses without any recorded tool call. Both representations expose the same bottleneck: linking original semantic roles and discourse references to the schema and values of a selected structured source. Room reservations and route launches also require actual effectful capabilities.

## Reproduce in Node

The pinned development file is `cqr_kvret_dev_public.json` (SHA-256 `b043b02a2d553ffa59c6d0eafb1a3d5b085f28e4ca08b227992921d176fa455b`), with cohort digest `f7d63171d90283f2923b9933f484dd54c1b8775191ab3c3cc6ca1fa8633fee5b`. All commands below run from this benchmark directory, with a new local output directory. The panel generator reads only driver text and scenario inputs. Reference joining is a separate post-inference process. The benchmark requires no corpus files in the shipped chat.

```sh
node panel.mjs /local/cqr_kvret_dev_public.json /tmp/kvret/panel.json
for arm in table workspace; do
  node run.mjs /tmp/kvret/panel.json "$arm" /local/goal-to-tool "/tmp/kvret/$arm.json"
  node prepare-judgment.mjs /local/cqr_kvret_dev_public.json /tmp/kvret/panel.json "/tmp/kvret/$arm.json" /tmp/kvret
  node ../coqa/judge.mjs --partial --batch-turns 20 --source "/tmp/kvret/$arm-scenarios.json" --predictions "/tmp/kvret/$arm-predictions.json" --output "/tmp/kvret/$arm-grades.json"
done
```

A third preregistered arm supplies the same table as an explicitly selected structured source via the ordinary host entry point. It uses the source's declared first column as its identity and record label, the original table title, literal string cells including distance/temperature units, and dataset-independent internal row IDs. The table schemas, rows and user utterances are otherwise unchanged. The arm receives no domain synonyms, expected operations, rewritten questions, assistant responses, or inferred numeric conversions. Use `structured` as the source representation and optionally supply a separate host checkout after the output path to run a pinned experimental integration.

The frozen source-explicit integration (toolkit `b5da46a`, host `9c4797b`) ran all 245 turns through the ordinary Node chat. It returned the same request for an explicit source and columns 245 times. It issued zero table reads and surfaced zero row witnesses. Separately, the toolkit passed all 240 authored typed-contract checks on 12 schemas. Those checks confirm the behavior of prepared semantic circuits. They do not establish English coverage on realistic conversations. The active engineering question is how to use an already selected table and its schema to interpret an original natural request without fabricating its scope or requested action.

The second optional table arm (`selected`) also accepts an omitted source name when one validated semantic cell request, one identity and one public projection establish a unique local interpretation. On the same 245 original user turns it issued zero reads, surfaced zero row witnesses and returned two distinct clarifications. Freezing this result distinguishes capability on controlled cells from natural requests. A further `binding` arm permits matching literal values and using the already supplied columns as clarification options. Every column has the same metadata policy, without domain-specific aliases. It uses the same frozen user turns and records.

## Native table arms on the same 245 turns

| Measured outcome | Explicit source | Selected-source cell | Schema/value binding |
| --- | ---: | ---: | ---: |
| Native table calls | 0 | 0 | 0 |
| Final row or cell witnesses | 0 | 0 | 0 |
| Final receipts requiring input | 245 | 245 | 245 |
| Distinct final replies | 1 | 2 | 2 |
| Turns with a captured semantic-goal stage | — | 243 | 243 |

The frozen selected-source and binding runs have identical final text, captured semantic stages, call lists, statuses, and sources on all 245 turns when joined by story ID and original turn ordinal. The second reply appeared on four navigation turns in each arm. These native arms were not scored by the earlier answer judge. The explicit-only trace did not record semantic-stage detail, so the semantic diagnosis uses the common selected-source and binding trace. No arm produced a successful read or a provider-specific clarification.

The frozen selected-source run used host `ed7e2cb` and toolkit `7340010`. The frozen binding run used host `2820040` and toolkit `0613afd`. Both used Node v22.23.2. To reproduce the native arms with their local experimental checkouts and bundled reader assets, extend the earlier invocation using the channel names `structured`, `selected`, and `binding`, the corresponding toolkit checkout, a fresh output file, and a final argument for the matching host checkout.

### Original request families and available semantic structure

Each input was manually classified by original wording without using its individual tool outcome. The mutually exclusive categories describe the primary request. A read or search seeks information, including filtered search and comparison. A contextual continuation supplies or narrows an argument, depends on an earlier referent, or accepts a proposed next step without independently specifying an action. An effect request explicitly asks to change external state or start navigation. Social turns are standalone acknowledgments, thanks, or closures. Mixed turns involving an explicit external action are counted under effects. Borderline distinctions are diagnostic and do not constitute an independently graded benchmark.

| Input family | Navigation | Calendar | Weather | Total | Exactly one valid circuit | Valid query/task root |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Read, search, or comparison | 48 | 11 | 37 | 96 | 76 | 72 |
| Contextual continuation | 16 | 8 | 11 | 35 | 31 | 14 |
| External effect | 17 | 20 | 0 | 37 | 23 | 22 |
| Social or conversational close | 21 | 27 | 29 | 77 | 51 | 0 |
| **Total** | **102** | **66** | **77** | **245** | **181** | **108** |

The 245 semantic-stage records contain 182 single-circuit entries, 61 entries with more than one blank-line-separated circuit and two missing stages. One of the 182 single circuits fails the toolkit form checker. Across the 131 reads and continuations, 107 have a valid single circuit and 86 of these have a query or task root. Only four have even the narrow surface shape of a query whose root concept is a declared column label and whose root has a possessor. This surface test does not check whether that possessor uniquely identifies a selected row.

| Whole exact mention in the 131 read/continuation turns | Original input | Same literal retained in a valid single circuit |
| --- | ---: | ---: |
| Any declared column label | 29 | 20 |
| A value in the identity column | 44 | 19 |
| A value in any supplied cell, including identity | 53 | 19 |

The literal columns overlap. The right column requires the **same** exact source string in both the original input and a string-valued SOP slot. It misses legitimate paraphrases, inflection, resolved references, and values split over roles. It detects occurrences, not correct semantic roles or authorization. In particular, lack of a literal match does not prove that the reader lost a viable table interpretation. Calling the binding revision’s toolkit grounder directly with each checker-valid single semantic circuit and the same selected table, using the three mode-flag configurations, produced zero plans in all three configurations. This replay omits host-level text and syntax guards and does not execute a tool. The recorded circuits alone explain the zero plans without requiring a host guard to reject them. The captured stages do not provide every alternative reading or an oracle semantic circuit for attribution.

### What the data and providers would have to represent

- **Contextual roles and clarification.** Thirty-five turns depend on prior material, and only 14 retain a valid single query/task root. A selected table establishes where to look. It does not itself supply the missing row, prior operation, or requested property. A clarification protocol needs an authorized source and an explicit link to the unresolved role, including weather locations or calendar arguments supplied on a later turn. Social turns need ordinary dialogue handling rather than a lookup.
- **Column meaning and selection.** The three schemas expose literal table headers, use the first header as record and identity labels, and represent every cell as text. Natural requests reference entity types, column descriptions, a date range, or several properties together. Location/time roles can identify a row or a condition rather than the selected source itself. A controlled alias set, declarative role-to-column mappings, typed/canonical values, or a compositional projection can narrow this gap. A lexical match alone cannot authorize these mappings or recover an absent argument.
- **Operators and source limits.** A simple ranking-word scan flags 29 of the 131 reads and continuations, 26 navigation and three weather. Equality and count do not calculate comparative/superlative rankings, unit-aware thresholds, or road routes. The weather table has separate day columns holding forecast text rather than independently typed fields for conditions, temperature ranges, and timestamps. Some answers could use only the supplied cells with verified typed extraction; others need a routing or forecasting capability and suitable source data. The 29 lexical hits are a lower-level diagnostic and not an estimate of answerable rankings.
- **External actions.** Thirty-seven requests explicitly seek an effect, even when a table might help resolve its arguments. Nineteen stories have empty selected tables, all calendar stories, accounting for 43 turns. A reminder, new calendar entry, or actual navigation start needs a provider with the relevant permission and applied-effect confirmation. A read-only table lookup can establish supporting details, when available.

### Reproducing the cross-tabs

Join `panel.stories[].turns[]` and `binding.rows[]` by story ID and original turn ordinal. To reproduce the manual labels, number turns starting at one in each domain in the panel order, preserving each story's turn order. The review's non-read ordinals follow; all other turns are the read/search group. The indices publish no conversations, table contents, or references.

| Domain | Contextual continuation | External effect | Social |
| --- | --- | --- | --- |
| Navigation | 2, 3, 9, 10, 16, 20, 23, 30, 35, 49, 54, 67, 70, 75, 82, 83 | 6, 11, 13, 17, 24, 26, 38, 40, 43, 55, 58, 68, 71, 72, 84, 91, 99 | 4, 7, 14, 18, 21, 28, 32, 36, 44, 52, 56, 61, 63, 65, 76, 80, 88, 94, 97, 100, 102 |
| Calendar | 6, 17, 32, 42, 55, 58, 61, 66 | 5, 8, 12, 16, 20, 21, 25, 27, 35, 37, 39, 41, 44, 46, 48, 50, 52, 54, 57, 65 | 2, 4, 7, 9, 11, 13, 15, 19, 22, 24, 26, 28, 30, 34, 36, 38, 40, 43, 45, 47, 49, 51, 53, 56, 59, 62, 64 |
| Weather | 2, 5, 8, 11, 14, 35, 38, 48, 51, 61, 66 | — | 3, 6, 9, 12, 15, 17, 20, 23, 26, 28, 30, 33, 36, 39, 42, 44, 46, 49, 53, 55, 57, 59, 62, 64, 67, 69, 72, 75, 77 |

Split the saved semantic stage on blank lines and run `checkSemanticGoal` from the pinned toolkit on each nonempty circuit. Count the query/task root only for a single valid circuit. For the mention counts, normalize source labels, cells, raw inputs and SOP string slots to NFC, trim surrounding whitespace and lowercase. Replace underscores with spaces only in header labels. Require a whole occurrence delimited by non-letter/non-numeric characters or a string boundary in the input, then exact equality to a string slot in the shared valid circuit. For the ranking diagnostic, find whole occurrences of `closest|nearest|closer|fastest|quickest|shortest|least|highest|lowest|best|farther` in the normalized input. The empty-table count is the number of panel entries without rows. For the pure grounding diagnostic, recreate each table exactly as in `run.mjs`, then call `groundTableQuery` on the single valid circuit with flags `false,false`, `true,false`, and `true,true` for `allowSelectedSource,allowTableBinding`. The check uses no rewritten request or expected answer.
