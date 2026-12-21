# CoQA supplied-passage preregistration

Evaluate Stanford CoQA v1.0 development conversations on immutable nlu-demo release `56b87f1864360bdb6e5adf5cac34cc4b322e556d`. Load the official Stanford file at runtime or from a local copy with SHA-256 `dfa367a9733ce53222918d0231d9b3bedc2b8ee831a2845f62dfc70701f2540a`. The corpus has mixed passage-source terms. Publish only the runner, hashes and aggregate measurements. [CoQA source and licensing](https://stanfordnlp.github.io/coqa/).

Keep nonempty conversations whose stories and individual user messages fit the release's UI limits of 10,000 and 4,000 UTF-16 code units, respectively. All 500 conversations qualify. Rank whole conversations by ascending SHA-256 of `nlu-demo/coqa/conversation/v1/` followed by the CoQA conversation ID and take the first 16. Ordered IDs separated by LF without a trailing LF hash to `a01f7b6112f472aab1aadffd86eda9e90f7f94dcb9f9c7a52d442e983df949dc`. This yields 246 turns, with a maximum story length of 1,759 UTF-16 code units. Keep every turn in recorded order with no replacement or truncation.

Run the release's actual Node chat adapter with BrainVSS and spell checking enabled. Use one fresh session per conversation, one supplied story and each original question sent as the next user message. Preserve the host's previous responses and state, including unresolved turns. Workers receive the story and question sequence only. The parent scores from the references without returning feedback. Use concurrent whole-conversation workers with immutable resources reused within each worker.

Score the final displayed chat text verbatim with official CoQA normalization and leave-one-reference-out exact match and token F1. Empty or unreturned responses count as empty predictions. Keep abstentions and clarifications as displayed. Separately report solved replies whose verified evidence and displayed span match the supplied passage. Report turn-micro-averaged results overall, first turns and subsequent turns, with turn counts and runtime.

GPT-3 uses previous reference answers in the published CoQA prompt format and is not a comparable numerical baseline for this run with model-generated chat history. [Brown et al., Figure G.18](https://arxiv.org/pdf/2005.14165#page=55).

## Disjoint reserve panel

For future context repairs, freeze the next 16 eligible conversations in the exact same ordering, starting at zero-based offset 16. The ordered ID checksum is `d43feeeac722e86c66ce58bd0a0947451efcd2a2b30780e76fdf77ab6ac1d93e`. The panel has 254 turns and a maximum story length of 1,812 UTF-16 code units. Measure the same pinned release, settings, scoring and complete histories before any context repairs. Report the panel separately, including the different source domain mix.
