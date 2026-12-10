# Matched local GPT‑2 XL and Circuit Chat comparison on CoQA R10

On the same 15 conversations and 257 turns, GPT‑2 XL Q8_0 delivered 132 semantically acceptable replies with 38.56 official token F1. The strongest actual Circuit Chat arm delivered 63 acceptable replies with 22.26 F1. GPT‑2 also gave 120 wrong replies versus eight for that arm. Circuit Chat’s most frequent failure was leaving the question unanswered.

| Final visible outcome | GPT‑2 XL Q8_0 | Circuit Chat baseline | Circuit Chat corroboration option |
|---|---:|---:|---:|
| Official exact match | 26.75 | 18.29 | 18.29 |
| Official token F1 | 38.56 | 22.12 | 22.26 |
| Acceptable | 132 | 57 | 63 |
| Useful partial | 3 | 2 | 2 |
| Plausible wrong | 95 | 6 | 7 |
| Obviously wrong | 25 | 1 | 1 |
| Unanswered | 2 | 191 | 184 |
| Uncertain | 0 | 0 | 0 |
| Complete control triples | 8/8 | 8/8 | 8/8 |

GPT‑2 and the Circuit Chat corroboration arm were both acceptable on 45 turns. GPT‑2 solely succeeded on 87 and Circuit Chat solely succeeded on 18. Neither was rated acceptable on the other 107. GPT‑2’s paired net advantage was 69 acceptable turns, or 26.85 percentage points. Its official F1 lead was 16.30 points, with higher F1 on 127 turns, lower F1 on 43 and ties on 87. The corroboration arm gained six acceptable turns relative to the Circuit Chat baseline, with zero paired losses in the acceptable category.

The pattern differed on conversation openings. GPT‑2 was acceptable on 11/15 first turns, compared with 12/15 for either Circuit Chat arm. Its first-turn F1 was 38.73, compared with 75.56 for either host arm. On the 242 later turns, GPT‑2 was acceptable on 121, compared with 45 for the baseline and 51 for the corroboration arm. Later-turn F1 was 38.55, 18.80 and 18.96, respectively.

The Circuit Chat baseline visibly cited 66 turns and the corroboration arm cited 73. Both recorded 66 verified exact same-source spans. The additional seven candidate citations were separately labeled. GPT‑2 followed the established continuation prompt and had no citation requirement. The semantic judge saw the original story, turn questions, human reference variants and final visible replies. Citation status was recorded from the actual host traces, separate from semantic grading.

## Generation and grading

Each system took the same frozen questions and original story through a fresh conversation. GPT‑2 fed back its earlier visible replies as text. Circuit Chat retained its own native conversation state and, in the optional arm, eligible verified source receipts. GPT‑2 used the prior R3 prompt and greedy continuation procedure. Generation took 27.25 seconds for 257 turns on a GB10 with four concurrent slots. Fifteen turns required dropping whole earliest history pairs, 49 drops in total. No story was truncated. Forty-one replies reached the 48-token generation cap and zero were empty. The earlier incomplete CPU invocation was excluded. This is a local quantized baseline with its own history and response policy, with a smaller context window and different mechanisms from Circuit Chat. Timing does not support a cross-system speed claim. The result pertains to this frozen 15-story panel and is distinct from the original GPT‑2 paper's development-set score.

The same Qwen4‑35B‑A3B judge used the R10 partial-answer rubric, ordered batches, and controls. Every arm passed all controls. The grader disagreed with an exact normalized reference match twice for GPT‑2 and once for the Circuit Chat baseline. Semantic grading allows context-supported alternative phrasings and retains judge uncertainty and errors. Turns within a conversation share context, so the turn totals describe this sample without treating 257 observations as independent. No Round 11 answer, remote model, browser or external service was used.

## Which turns account for the gap?

| Observed stopping point for Circuit Chat | Turns | Circuit acceptable | GPT-2 acceptable | Only Circuit acceptable | Only GPT-2 acceptable |
| --- | ---: | ---: | ---: | ---: | ---: |
| Before the first tool call | 87 | 0 | 44 | 0 | 44 |
| Tool called, no supporting citation surfaced | 97 | 0 | 38 | 0 | 38 |
| Tool called, source citation surfaced | 73 | 63 | 50 | 18 | 5 |

All 184 unanswered turns were in the first two rows. Of the 97 stops after execution began, 66 ended in the semantic evidence ranking and corroboration path, 30 in the original passage search, extraction and focus path, and one after the first passage search. All 57 questions beginning with a common English interrogative auxiliary stopped before a call. These are retrospective failure classes, conditional on this host’s routing. The 63 acceptable replies among the 73 cited cases do not predict the impact of adding citations on other cases. Reproduce the table with `node stages.mjs CIRCUIT_TRACES CIRCUIT_VERDICTS GPT2_VERDICTS`.

## Reproduce locally

See [PROTOCOL.md](PROTOCOL.md) for the panel, corpus, model, and runtime digests. Reuse the pinned existing local model and llama.cpp executable. From this directory, the following commands use the local GPU lock and loopback-only endpoints.

    bash run-local.sh /path/to/llama-server /path/to/gpt2-xl-q8_0.gguf /path/to/coqa-dev.json /path/to/nlu-demo /path/to/gpt2-run
    LOCAL_LLM_CACHE_RAM=0 /path/to/soplang-nlu/tools/local-llm.sh start --wait
    bash run-judge.sh /path/to/coqa-dev.json /path/to/nlu-demo /path/to/circuit-r10 /path/to/gpt2-run
    node aggregate.mjs /path/to/gpt2-run /path/to/circuit-r10 > aggregate.json

Use nlu-demo revision d1da65d30812e69bb5c2eb46fc6c35b4d54e83b3 for the scoring files. The local Circuit Chat input directory must hold the grader ordering file r10-judge-baseline.json, the saved semantic verdict files r10-base-verdicts.json and r10-final-verdicts.json and actual run traces round10-baseline-turns.json and round10-candidate-turns.json. These raw files are kept local.

The two Circuit Chat arms are the saved actual R10 baseline and corroboration runs, with releases labeled native-source-r10-baseline and native-source-r10-candidate. The GPT‑2 raw prediction digest is 38d8f7ddcd47915adcb085b9d25c194bb9ff7ba84c13fc7277dae33972f709f5. The reordered grader payload digest is 5742e4bd1a02c31297a3b0c8b0d46bee3b538d90983753aaecb92a167b83a685. The common rubric digest is 29abe49f1c9f3311fec6c7e2dc8b8a15f51d8d85ec04ae5099659be84f9b3504. The scorer verifies all 257 row identities, model label, sample, rubric and batch count. The aggregate JSON includes input digests, counts and paired metrics. Keep the corpus text, raw predictions and turn-level grading outputs local.
