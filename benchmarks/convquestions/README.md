# Independent open-domain dialogue review

The indexed catalog continuation changed none of the 200 visible answers or source citations on this public panel. Circuit Chat answered 12 turns acceptably under the existing dialogue judge. GPT-2 XL answered 73 acceptably. The largest gap appeared after the opening question. Circuit Chat answered 1 of 160 follow-ups acceptably and GPT-2 XL answered 59. This measures one public sample and one generation protocol.

| Final visible answer | Circuit Chat | GPT-2 XL Q8_0 |
|---|---:|---:|
| Acceptable | 12 | 73 |
| Useful partial | 2 | 3 |
| Plausible wrong | 8 | 104 |
| Obviously wrong | 5 | 16 |
| Unanswered | 173 | 4 |
| Uncertain | 0 | 0 |
| Normalized exact reference match | 7 | 37 |

The sample contains 40 original five-turn conversations. Their domains are books, movies, music, soccer and television. Within each domain we sorted the official development rows by the SHA-256 of a fixed string and conversation ID, taking the first eight distinct seed entities. This avoids repeatedly evaluating paraphrase variants of the same seed in a domain. Seed diversity does not establish complete independence of topics. The author-provided public benchmark has 11,200 conversations. Its leaderboard grades ranked entity answers by MRR and precision at one on follow-ups. Our counts grade final dialogue text, including aliases and useful partial answers. The two sets of metrics answer different questions. [ConvQuestions data, license, paper and leaderboard](https://convex.mpi-inf.mpg.de/)

Each system got only the original English user turns and its own reply history. Circuit Chat ran the ordinary local workspace Node pipeline with its shipped sources. GPT-2 XL ran on CUDA with its parameters and conversation history. No gold entity, question rewrite, search result, human reply or candidate selection from the benchmark entered either system. Circuit baseline used demo `624a771` and toolkit `110c3c2`. The frozen candidate used demo `c2868d7` and toolkit `88c9ebf` with retained catalog evidence enabled.

## Where the gap occurs

On Circuit Chat, 106 requests ended before any tool call. Another 67 ran a read without producing a cited final reply. All 173 were judged unanswered. The other 27 displayed a source. These account for all 12 acceptable answers, both partials and all 13 wrong answers. Twelve acceptable turns had a subsequent question. Ten of those questions remained unanswered and two received plausible wrong replies. Neither catalog returned a qualifying record in the original 200 turns. The new continuation therefore had no catalog receipt to reuse. The result points to two broader needs: exposing useful source-backed entities and relations from ordinary reads, and checking that the proposed fact answers the requested relation. A citation alone proves neither. Compare the [record-grounded continuation study](../receipt-continuation/README.md).

The same local Qwen judge graded both arms in seven batches of whole conversations against the original questions and reference answers. All batches passed the paraphrase, wrong-entity and wrong-type controls. Identical candidate and baseline histories reused the same labels. Spot review found grader errors. For example, the judge accepted a different Dan Brown title than the dated benchmark answer and accepted a correct negative reply with a wrong album release year in its explanation. A sensitivity check adding controls for partial lists and contradictory extra details still rated 12 Circuit replies and 72 GPT-2 replies acceptable and missed those two errors. The table reports the original automated estimates. It does not certify every labeled reply.

## Reproduction

Download the authors’ [development archive](https://qa.mpi-inf.mpg.de/convex/ConvQuestions_dev.zip). The default selection reproduces the reported lot. Use `--seed` and `--per-domain` to draw a different sample. Each selection writes its question and reference digests to a local manifest. Only the question file enters the chat or GPT-2. Keep source archives, references and predictions outside the runtime data.

```sh
python3 benchmarks/convquestions/panel.py sample DEV_ZIP OUT
node benchmarks/receipt-continuation/run.mjs OUT/input.json BASELINE_HOST BASELINE_TOOLKIT OUT/baseline.json 3 tolerant baseline
node benchmarks/receipt-continuation/run.mjs OUT/input.json CANDIDATE_HOST CANDIDATE_TOOLKIT OUT/candidate.json 3 tolerant candidate
```

Use the local GPT-2 XL Q8_0 model and runtime pinned by the [matched GPT-2 protocol](../coqa/gpt2-round10/PROTOCOL.md). This run used four parallel slots of 1,024 tokens, plain Q/A history, greedy decoding, newline stop and a 48-token output cap. All contexts fit. Two outputs reached the cap and none were empty. Point the generator at the local completion server port. Then run the existing batch judge once per distinct set of visible conversations with the corresponding arm name.

```sh
node benchmarks/convquestions/gpt2.mjs OUT/input.json OUT/gpt2.json LOCAL_GPT2_PORT
python3 benchmarks/convquestions/panel.py prepare OUT OUT/ARM.json OUT/ARM-judge.json
node benchmarks/coqa/judge.mjs --partial --batch-turns 30 --source OUT/source-judge.json --predictions OUT/ARM-judge.json --output OUT/ARM-graded.json
```
