# WebMeet release of 24 December 2026

[Open the demo](https://ml-circuits-research.github.io/nlu-demo/) · [Compare both models](https://ml-circuits-research.github.io/nlu-demo/model-comparison/)

Build `b4e5df75fbcdba33`, published at 13:56: the archive of the first build of the day (`aded7f6abce5fe43`, 12:34) with corrected drawing tools. New visitors start with wireVSS · starts162. toolVSS · joint100 is unchanged. The owner asked for this release for his own manual testing.

## Corrections of 13:56, tools only

- **An arrow is not drawn where the request removes one.** "Remove the arrow between Kiln and Crating" in the first build had the node deletion refused and then a second arrow drawn. A refused deletion now also refuses an arrow between the two ends in the same part of the message.
- **An arrow that is already on the drawing is refused**, with the reply that it is there, unless the request asks for one more ("a second arrow", "another arrow").
- **"it keeps crashing" does not say that the node stays.** In the first build "Delete Parser, it keeps crashing." had its deletion refused. "but it stays" and "this one stays" now also hold beside another node of the message.
- **The reply does not say "I did nothing for X"** after a remark or a question about X.

Checked on every taught row with an arrow or a deletion (86,646 and 14,463): all unchanged. On the development sets the scores are those below within one point; the same drawings through the files of this build as on the loader path in 421 cases.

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

**The independent review** measured this archive on its hidden sets after the first build (wireVM-webmeet `review.md`, 13:41), steps succeeded · ignored · wrong and unasked changes, repair112 → this archive: changes to a prepared drawing 593 · 161 · 32, 61 → 617 · 142 · 27, 81; drawing from nothing 57 · 420 · 19, 39 → 325 · 160 · 11, 93; whole drawings 338 of 504 and 1 of 72 → 361 and 18; cases with a node deleted unasked 4 → 3 of 504, renamed unasked 13 → 13. On a frozen copy of the page: a first message that draws is exact in 21 of 28 against 17; a question of knowledge leads to a lookup in 7 of 12 against 8. The first build went out before this table, at the owner's request.

## Known failures

- **Personal facts about an animal.** "My nightingale lives in Rome." stores the verb as the city: the animal is a placeholder like a name. Facts about the visitor work.
- **Removing an arrow** is not a taught operation. The deletion of the node is refused and said; the policy may then draw the same arrow again.
- **Unasked additions** on wordings unlike the training text: of the steps the policy does, about 83 of 100 are right on four development sets.
- **Asked deletions** worded colloquially or without a verb of removal are often not done. The page asks before any deletion.
- "Do the same for X" is not learned: the policy sees no earlier message.

[Stage record with the pinned revisions and all file hashes](stage.json).
