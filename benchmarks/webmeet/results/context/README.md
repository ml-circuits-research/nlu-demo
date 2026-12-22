# Learning from diagrams and conversations

**Development runs, 22 December.** Each row below compares one change in learning. The numbers in directory names are study IDs. Only toolVSS or wireVSS makes the decisions. The same executor grades the resulting board. The model also has to stop. A correct action type alone earns no credit for the final drawing.

[Case library](../../cases/context/) · [Recount scripts](../../scripts/context/) · [Training records](https://github.com/ml-circuits-research/wireVM-webmeet/tree/main/tests/lineage/simulation) · [Synthetic board requests with every rejection](https://github.com/ml-circuits-research/sop-llm-dataset/tree/main/datasets/common/simulation/batches/backward31)

## Complete requests and coverage

| Question | Evidence |
|---|---|
| Can either model construct a diagram and keep editing it? | [14 conversations and controls](stories35/continuations.md) · [Alternative argument scores](stories35/attachments.md) |
| Which complete requests were absent in training? | [Complex requests](stories35/support.md) · [Short edits](boardSupport36/) · [Enumerated graph types](https://github.com/ml-circuits-research/wireVM-webmeet/tree/main/tests/lineage/simulation/topology36/) |
| Does an irrelevant change affect the prediction? | [Paired changes to requests and boards](invariance35/) |
| What happens to the two arguments when the target changes? | [Earlier target](transfer32/) · [Transferring a projection](transfer33/) · [Ordering paired edits](order33/) |
| Can a name also be a property? | [Balanced examples](balanced34/) · [History contrasts](references34/) |
| Does the number of examples predict correct profile direction? | [Profile direction](profile37/) · [Counts by answer](profile37/exposure/) |

## Drawing from a prepared board

Every run starts each of [300 visible commands](../../cases/context/clutter/requests.jsonl) on a six-node board. There are 250 single changes and 50 double changes. These tests do not measure drawing a complex graph from scratch. All three numbers in a cell are correct final boards in the order of training seeds 731, 732 and 733. Input 1 is the current board and current request.

| Question or change | toolVSS / 300 | wireVSS / 300 |
|---|---:|---:|
| [Unchanged input 1 weights](exchanges/drawing-arguments.md) | 21 | 45 |
| [Learn to distinguish two objects](fit31/), hardest competing object | 75, 79, 76 | 114, 112, 107 |
| [Continue the whole policy](web31/), 846 admitted requests | 31, 31, 32 | 45, 45, 40 |
| [Repeat old drawing examples with the trained pointer](blend31/) | 69, 81, 82 | 109, 112, 101 |
| [Learn new drawing examples with the same trained pointer](blend31/) | 130, 132, 126 | 151, 150, 149 |
| [Repeat old descriptions more often](order32/), matching extra operation counts | 122, 124, 126 | 147, 147, 149 |
| [Expand with 957 new descriptions](order32/), board order | 142, 147, 152 | 164, 175, 163 |

Compare the last two rows with each other. Their training schedule differs from the earlier pair. Read [individual outcomes](order32/direct.json) by command, seed and training treatment. The more difficult [crowded board study](clutter/board-fit-v1/full.md) uses other weights and up to 4,000 object wires.

## Resolving a reference after a question

Two different conversations end on the same board with the same last request. A pair passes only if the selected model reaches the right result in both conversations. A prepared prefix supplies an earlier exchange. An autonomous run requires the model to perform the earlier action itself. The two panels have different numbers of cases.

| Question | Where to look |
|---|---|
| What survives encoding and what did the initial model do? | [Cases](../../cases/context/references31/) · [Parents](references31/parents.md) · [Encoded prefixes](references31/training-audit/) |
| What if the model learns only the final edit? | [Learned pointer](references31/fit31.md) · [Whole policy](references31/web31.md) |
| What if it learns the inspection as well? | [Both turns](references32/) |
| Can the inspection and pointer improvements work together? | [Combined results](references33/) · [Unwanted changes during an inspection](references33/inspections.md) |

## Profiling and Knowledge

| Question | Where to look |
|---|---|
| Can one writer express both directions and withhold evidence? | [Original triples and all rejection reasons](profile31/) |
| Can a conversation start without a preloaded question? | [Openers and unrelated drawing requests](profile32/) |
| Does mixed training keep the other skills working? | [Profile, drawing and Knowledge controls](profile33/) |
| What happens after a drawing interrupts a profile question? | [Controls after learning new drawings](web31/tables.md#side-effects-for-input-1) |
| Which Knowledge conversations are checked? | [215 single questions and 31 mixed conversations](../../cases/conversations/knowledge.jsonl) |

Read correct and opposite directions among issued scores, missing scores, and unsupported inferences separately. A profile with fewer scores can look more precise while losing useful answers.

## What could flatter the comparison

The developers saw these cases and used their errors to plan follow-ups. Results from three training orders reuse a pretrained parent. The independent reviewer owns the sealed evaluation. The estimates on this page describe the measured research candidates. They cannot certify a public release or a percentage for the whole chat.
