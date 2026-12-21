# Round 12 matched dialogue outcomes

Circuit Chat answered 59 of 262 turns acceptably. GPT-2 XL Q8_0 answered 110 acceptably on the same 15 conversations. Each system read the same story and original user turns and carried its own replies forward. A local Qwen4-35B-A3B judge scored visible responses in eight batches per arm with human reference alternatives. All batches passed the paraphrase, wrong-entity and wrong-answer-type controls. A judge can still allocate a different label to the same text in a different conversational history.

| Outcome | Earlier Node default | New Node default | GPT-2 XL Q8_0 |
|---|---:|---:|---:|
| Acceptable | 55 | 59 | 110 |
| Useful partial | 0 | 0 | 4 |
| Plausible wrong | 6 | 7 | 138 |
| Obviously wrong | 0 | 0 | 1 |
| Unanswered | 201 | 196 | 9 |
| Uncertain | 0 | 0 | 0 |
| Official exact match | 18.80 | 18.80 | 17.56 |
| Official token F1 | 20.85 | 21.08 | 30.26 |

Four visible replies changed between Node versions. Three new quotations answered the question acceptably, and one attributed a real activity to the wrong participant. One additional, unchanged reply received a different verdict. The new version surfaced 61 previously verified passage spans and four newly attributed quotations. All four new quotations matched the selected story hash, text and range. The agent retains a distinction between a candidate quote and a fact verified for future turns. Strict-mode checks passed. This meets the [decision rule recorded before evaluation](PROTOCOL.md) for enabling nonblocking preparation by default in tolerant Node conversations with a selected passage.

On this panel the difference between Circuit Chat and GPT-2 was 51 acceptable replies and 9.18 token F1 points. Circuit Chat alone answered acceptably on 28 turns and GPT-2 alone on 79. Circuit Chat left 196 requests unanswered. On an earlier independent panel the F1 gap was 16.30. Both panels contain correlated turns within a small number of stories. These measurements establish a gap in reading dialogue, with no estimate of a general GPT-3-equivalence score. [Earlier matched comparison](../gpt2-round10/REPORT.md)

## Runtime and reproduction

Ordinary Node turn latency was 744 ms median and 1,701 ms p95. With automatic background preparation it was 671 ms and 1,601 ms. The samples were recorded under different machine load. The main benefit tested was availability of source readings across turns without blocking on cold preparation. CUDA GPT-2 used a 1,024-token context and 48-token generation cap. Twenty turns required dropping older history pairs, and 51 reached the cap.

The toolkit revision was e81bba5 and the Node candidate was 5800816. The comparison disables both optional paths for the earlier arm. It supplies no prepared readings or feature switches for the new default. Generate predictions and the three judge verdict files as specified in the [protocol](PROTOCOL.md). The aggregate reader joins by dialogue and turn, checks release fingerprints, checks quotation provenance against the source, and prints scores without raw text.

```sh
node report.mjs /local/round12-results /local/coqa-dev.json
```
