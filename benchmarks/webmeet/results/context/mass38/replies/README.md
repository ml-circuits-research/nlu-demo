# What changes when a drawing interrupts a profile reply?

The same 144 visitor responses were presented after three different prepared histories. There are 91 independently supported directional replies, 13 supported replies without evidence for the requested tendency and 40 disputed replies. These are public development cases. [Frozen protocol](../../../../scripts/context/mass38/replies.md) · [Original replies and annotations](../../../../cases/context/profile31/README.md) · [Machine-readable counts](summary.json) · [Jobs](jobs.json)

The clearest failure occurs on wireVSS pairs after a drawing. The model gets 43 of 44 high answers and none of the 47 low answers right. It never gets both directions right on any of the 43 matched questions. It writes observations for 10 of the 13 replies that lack evidence. Confirmed absence refers to the requested tendency. A score written on another axis is also counted in that column and may require a separate review.

| Model and raw decisions | Context | Right /91 | Opposite | Neutral | Missing | Right among signed | High /44 | Low /47 | Both /43 | Any score on no-evidence reply /13 | Failure /144 | Board changed /144 |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS query](toolVSS-mass38-query-731.json) | question | 47 | 42 | 0 | 2 | 52.8% | 39 | 8 | 5 | 13 | 3 | 0 |
| [toolVSS query](toolVSS-mass38-query-731.json) | exchange | 44 | 40 | 6 | 1 | 52.4% | 6 | 38 | 4 | 13 | 1 | 0 |
| [toolVSS query](toolVSS-mass38-query-731.json) | interrupted | 49 | 41 | 0 | 1 | 54.4% | 43 | 6 | 4 | 13 | 0 | 2 |
| [toolVSS pairs](toolVSS-mass38-pairs-731.json) | question | 49 | 41 | 0 | 1 | 54.4% | 43 | 6 | 5 | 13 | 1 | 0 |
| [toolVSS pairs](toolVSS-mass38-pairs-731.json) | exchange | 51 | 27 | 0 | 13 | 65.4% | 39 | 12 | 9 | 9 | 0 | 0 |
| [toolVSS pairs](toolVSS-mass38-pairs-731.json) | interrupted | 45 | 44 | 0 | 2 | 50.6% | 43 | 2 | 2 | 13 | 0 | 2 |
| [wireVSS query](wireVSS-mass38-query-731.json) | question | 42 | 36 | 0 | 13 | 53.8% | 38 | 4 | 3 | 13 | 0 | 0 |
| [wireVSS query](wireVSS-mass38-query-731.json) | exchange | 49 | 42 | 0 | 0 | 53.8% | 39 | 10 | 6 | 13 | 0 | 0 |
| [wireVSS query](wireVSS-mass38-query-731.json) | interrupted | 44 | 44 | 0 | 3 | 50.0% | 42 | 2 | 1 | 13 | 0 | 0 |
| [wireVSS pairs](wireVSS-mass38-pairs-731.json) | question | 45 | 45 | 0 | 1 | 50.0% | 34 | 11 | 9 | 13 | 0 | 0 |
| [wireVSS pairs](wireVSS-mass38-pairs-731.json) | exchange | 45 | 42 | 0 | 4 | 51.7% | 38 | 7 | 7 | 11 | 0 | 0 |
| [wireVSS pairs](wireVSS-mass38-pairs-731.json) | interrupted | 43 | 42 | 0 | 6 | 50.6% | 43 | 0 | 0 | 10 | 0 | 0 |

Question uses the original tool state including the question reading. Exchange includes an actual visitor opener and tool question. Interrupted adds the visitor's single-node drawing fixture and the tool's actual reply. Each resulting profile receives the identical final visitor reading. Only that last response is scored. Both means the model handled both directions for the same visitor and question. Missing includes unsuccessful inference. An error does not count as a correct abstention. All records include the calls, state digests, score observations and any error.

## Limits

The six visitors are fictional, the question order is prepared and the same replies have been inspected before. The clock changes with the opener. The drawing also changes board state and history together. The comparison shows sensitivity to context, without isolating one wire as the cause. Accuracy among signed decisions leaves out neutral and missing answers. Read all columns together. The denominator for unsupported scores is small. These labels cannot establish the quality of a full personal profile.
