# WebMeet release of 24 December 2026

[Open the demo](https://ml-circuits-research.github.io/nlu-demo/) · [Compare both models](https://ml-circuits-research.github.io/nlu-demo/model-comparison/)

Build `aded7f6abce5fe43`. New visitors start with wireVSS · starts162. toolVSS · joint100 is unchanged. The owner asked for this release for his own manual testing.

## What changed

- **A new wireVSS archive**, `d6169b057d4f`: one policy for drawing, Knowledge, the profile interview and personal facts, fitted on 253,806 rows. It reads the syntax of the request; the words of a name reach it as placeholders, so a taught wording works with other names. A word outside a name that the policy has no learned vector for is one code.
- **Training data written from failures**: 600 conversations of batch `starts162` in sop-llm-dataset (`conv-k`, `conv-m`), written by Claude Opus 5.5 from a description of each kind of request the earlier fits failed on.
- **Filters in the drawing tools.** A deletion is refused, with the reason, where the request removes an arrow, uses a verb that removes a connection, or says that the node stays. A lookup hint that is a piece of a longer label of the drawing resolves to the node with that label. A rename is refused when no word of the new name is written as a name. None of them changes a taught row.
- **The reply names what was left.** A node that the message names in an order, a question or a note and that nothing acted on: "I did nothing for “Bakery”."
- **Profile, illustrative.** wireVSS scores the dimension of the question it asked. The profile tool then adds scores of its own: up to two dimensions that the words of the answer support, and up to two that go with the scored one over the fictional profiles of the training visitors. These are not the policy's scores and are not validated.

## Measured before the release

Development sets of `cases/context/starts162`, loader path. A step is a node, an arrow or an attribute a request asks for; the score is steps succeeded minus steps wrong, of 100, unasked changes counted as wrong.

| Set | previous page, repair112 | this release |
| --- | ---: | ---: |
| taught wordings, new names, 268 | 10 | 84 |
| new drawing requests, 200 | 19 | 67 |
| a node referred to without its name, 160 | 11 | 54 |
| two messages, the second points back, 160 | 30 | 55 |
| written requests no fit trains on, 261 | 4 | 52 |
| changes to a prepared drawing, 300 | 82 | 81 |
| whole drawings, of 1,349 | 436 | 878 |
| a node that should stay is deleted or renamed, of 1,049 cases | 42 | 11 |
| Knowledge, single questions, of 215 | 209 | 215 |
| Knowledge mixed with personal facts, of 124 turns | 108 | 76 |

Through the files of this release: the same drawing as the loader path in all 421 cases of two sets, and 270 of 300 changes exact. In [headless Chromium](browser.json) the site drew, answered two Knowledge questions, ran two interview answers that moved five profile dimensions each, and kept a fact about the visitor; no page error.

The independent review measured the drawing-only sibling of this archive on its hidden sets (wireVM-webmeet `review.md`, 12:20): 630 of 786 steps on changes to a prepared drawing against 593 for repair112, 329 of 496 from nothing against 57, 371 and 16 whole drawings against 338 and 1. **The table for this exact archive was not yet written at release time.**

## Known failures

- **Personal facts about an animal.** "My nightingale lives in Rome." stores the verb as the city: the animal is a placeholder like a name. Facts about the visitor work.
- **Removing an arrow** is not a taught operation. The deletion of the node is refused and said; the policy may then draw the same arrow again.
- **Unasked additions** on wordings unlike the training text: of the steps the policy does, about 83 of 100 are right on four development sets.
- **Asked deletions** worded colloquially or without a verb of removal are often not done. The page asks before any deletion.
- "Do the same for X" is not learned: the policy sees no earlier message.

[Stage record with the pinned revisions and all file hashes](stage.json).
