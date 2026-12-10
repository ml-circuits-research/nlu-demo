# Open-domain factual questions on PopQA

Each system received the same 240 English questions in fresh sessions.
The sample contains 15 distinct subjects for each of the 16 relation types
in the 14,267-row public dataset. Reference aliases and subject metadata
were withheld during inference. The Node column uses the experimental
native catalog mode on host `181dbe8` and toolkit `0bf928f`.
[PopQA dataset revision](https://huggingface.co/datasets/akariasai/PopQA/tree/098765c79ea10a2cb19c828324e33281b8336ec0)

| Final reply | Node, native catalog | GPT-2 XL Q8_0 |
| --- | ---: | ---: |
| Acceptable | 24 (10%) | 36 (15%) |
| Useful partial | 0 | 7 |
| Plausible wrong | 18 | 132 |
| Obviously wrong | 0 | 17 |
| Unanswered | 198 | 48 |
| Uncertain | 0 | 0 |
| Contains any reference alias, case-sensitive | 29 | 31 |
| Contains any reference alias, ignoring case | 30 | 36 |

A local Qwen4-35B-A3B judge graded the meaning of final replies in eight
batches of 30 per system. Each batch included three calibration controls.
Acceptable includes equivalent factual answers. An unanswered verdict can
include text that reports an attempt or requests details. Substring scores
can count an alias even when the full reply never resolves the question.
This is a stratified single-turn panel, with no GPT-3 arm. Sampling
uncertainty, the relative frequency of relations and judge errors affect
any extrapolation. [Paired replies and verdicts](final-replies.jsonl)

The Node trace recorded tool calls for 237 questions and cited a source
for 38. Among the other 202, an offline scan found 94 whose subject or
alias matched a passage title in the installed data. For 29 of those, a
reference alias longer than two normalized characters occurred in that
passage. Such matches nominate cases for testing retrieval and relation
verification. They can be incidental and establish no answer on their own.

## Reproduction

Use the TSV at the cited revision. In Python, initialize
`random.Random(2510271)`, group rows by `prop` in TSV order, iterate
relation names in sorted order and shuffle each group with that generator.
Take the first 15 rows in each group whose `s_uri` has not been selected
anywhere in the panel. Shuffle the completed panel once with the same
generator. Each inference row contains an ID and a single original question.
The JSONL above preserves the resulting order and IDs for comparison.

Replay the questions with the [ordinary Node worker](../receipt-continuation/run.mjs)
in tolerant/native mode with spelling disabled. The [GPT-2 runner](../convquestions/gpt2.mjs)
uses greedy decoding, a 48-token cap and stops at newline.
Use the [meaning rubric](../coqa/judge.mjs) with partial credit and
30 turns per batch, passing the reference aliases only at grading time.
