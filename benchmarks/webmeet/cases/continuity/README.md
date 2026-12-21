# Inputs from 18 December

These are development cases. Neither the wording nor the results are secret. The archived labels and starting worlds stay outside the predictor.

| Panel | Source |
|---|---|
| Generated | Test sessions in [editor-circuits-v1](https://github.com/ml-circuits-research/sop-llm-dataset/tree/ee07484e/datasets/common/assistant/editor-circuits-v1). [data.py](https://github.com/ml-circuits-research/wireVM-webmeet/blob/59bf46d/models/common/training/data.py) reads verified module shards in original order. The two grammar-labelled WebMeet additions were absent on 18 December. |
| Sol | [Original conversations](https://github.com/ml-circuits-research/sop-llm-dataset/tree/ee07484e/datasets/misc/assistant/simulated-conversation-human-sol-new-dialogue-transfer-v1) by gpt-6.2-sol and [independent verdicts](https://github.com/ml-circuits-research/sop-llm-dataset/tree/ee07484e/datasets/misc/assistant/simulated-reviews-v1/simulated-conversation-human-sol-new-dialogue-transfer-v1). The reference assistant was gpt-6.1-terra. No LLM call occurs in replay. |
| Twelve turns | [paired.jsonl](paired.jsonl) was materialized once from the original paired() generator, default seed 735295, in experiments/editor/transfer.py at the historical revision in the [source register](https://github.com/ml-circuits-research/wireVM-webmeet/blob/b8b44ad/SOURCES.md). Each pair changes only the selection, user name or assistant name. The starting world has fixed coordinates. The original rVSS browser reader was used once for each unique utterance. |
| Supplements | identity, implicit, knowledge and paired test shards of editor-capabilities-v1, in [the pinned index](https://github.com/ml-circuits-research/wireVM-webmeet/blob/59bf46d/models/common/training/sources.json). The supplement named paired is a separate set of personal and public lookups. |

[Replay method](../../protocols/continuity/) · [Scripts](../../scripts/continuity/) · [Raw results](../../results/continuity/)
