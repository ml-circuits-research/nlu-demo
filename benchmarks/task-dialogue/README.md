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
