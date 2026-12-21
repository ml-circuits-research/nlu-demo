# Continuity during the first joint interview fit

These are seen development checks. The [fixed cases](cases.jsonl) are short generated board edits and sequences about facts stored during a conversation. Fact recall here is distinct from general knowledge. The reader is held constant using historical SOP circuits. Each strategy runs the requested program with its own state. A successful profile prediction cannot compensate for an incorrect edit. [Baseline](baseline-summary.jsonl) and [candidate](candidate-summary.jsonl) rows contain job IDs, file names and hashes. See also [the visitor analysis](../visitors/) and [short answer pairs](../questions/).

| Policy | Edits / 32 | Stored facts / 141 |
|---|---:|---:|
| toolVSS parent | 32 | 76 |
| toolVSS full | 19 | 47 |
| toolVSS state | 19 | 75 |
| toolVSS adjacent | 19 | 46 |
| toolVSS lexical | 19 | 47 |
| toolVSS withoutKinds | 11 | 14 |
| wireVSS parent | 31 | 89 |
| wireVSS full | 32 | 75 |
| wireVSS state | 31 | 96 |
| wireVSS adjacent | 30 | 62 |
| wireVSS lexical | 31 | 66 |
| wireVSS withoutKinds | 16 | 46 |

All candidates use one shared policy for tool selection, argument pointers and stopping. Full keeps prior exchanges, placing the reply before them. Adjacent moves the current reply next to the pending question. State omits the syntax of previous exchanges and of the pending prompt. Lexical unfreezes the learned term table and projection while keeping the full ordering. WithoutKinds drops the library's typed value annotations. Each variant has its own fit. The differences combine effects of training and inference.
