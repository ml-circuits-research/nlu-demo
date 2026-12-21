# From request to result

> Historical application results include handwritten shortcuts or a separate profile detector. The selected strategy name does not establish authorship. See the [current evaluation and attribution audit](../model-only/README.md). The original ten presentations are development material.

[Interactive report](https://ml-circuits-research.github.io/nlu-demo/benchmark/stories/) · [Raport în română](https://ml-circuits-research.github.io/nlu-demo/benchmark/stories/?lang=ro) · [Original scripts](../../cases/stories/tours.json)

Compare each visitor message with the actual output of the chat session. [Read the scoring rules](PROTOCOL.md), inspect the [assertions](../../scripts/stories/grade.mjs) or open the [raw runs](../../results/stories). The independent drawing tests were written by separate agents. All results are programmatic. No human panel rated these conversations.

| Drawing requests | toolVSS | wireVSS | What the score means |
| --- | ---: | ---: | --- |
| [20 new requests](../../cases/stories/transfer.jsonl) | 0/20 | 0/20 | First use after freezing the updated parser |
| [16 original requests](../../cases/stories/unseen.jsonl) | 0/16 | 0/16 | First use on the earlier build |
| Same 16 requests | 16/16 | 16/16 | Development retest after corrections |
| [Gallery](../../cases/stories/diagram.jsonl) | 72/72 | 72/72 | Used to develop the shared tools |
| [Scripted drawing steps](../../cases/stories/tours.json) | 86/86 | 86/86 | Initial scene plus [later edits](../../cases/stories/edits.json) |

On the new requests the system drew nodes in four cases. Only one graph had the exact names and directed edges. It missed a requested rectangle. Across all 20 cases it produced 18 of 104 requested nodes and 12 of 88 requested arrows, plus three extra nodes and three extra arrows. Repeated success on familiar wording substantially overstates performance on new requests.

| Profile detector | [132 separate messages](../../cases/stories/profiling.jsonl) | [30 messages within demos](../../cases/stories/tours.json) |
| --- | ---: | ---: |
| MiniLM | 48.2% | 52.0% |
| toolVSS | 48.6% | 43.4% |
| wireVSS | 50.0% | 45.5% |

The profile columns show average signed F1 per message. They measure agreement with the writer's labels. Scores are sensitive to additional plausible observations. All [118 knowledge cases](../../cases/stories/knowledge.jsonl) contained the requested fragments and a citation. These questions cover the bundled articles. The check does not establish factual reliability on other subjects.
