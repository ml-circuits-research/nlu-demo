# WebMeet release of 23 December 2026

[Open the demo](https://ml-circuits-research.github.io/nlu-demo/) · [Compare both models](https://ml-circuits-research.github.io/nlu-demo/model-comparison/)

## Arrow direction and node names

Build `ac1da401100a53bf` keeps both model archives unchanged. The wireVSS
tool checks the direction between the two nodes selected by the policy.
It can use a relation or a symbol from the same message across a split.
The SOP reader keeps the full left arrow. Label completion avoids extending a
name with an introductory relation or a lower-case group modifier.

[Stage and exact source revisions](direction/stage.json) ·
[Browser checks](direction/browser.json) · [Both builds on six messages](direction/comparison.json) ·
[Worker jobs](direction/jobs.json) ·
[Archived decision replay](https://github.com/ml-circuits-research/wireVM-webmeet/tree/6286d47/tools/simulation/continuation160)

All six messages produced the same visible changes on both builds. In the
sample diagram `Client <- API` still only selected Client. Starting empty,
the four-node chain still created only Basin. The Science Quad request
worked in both Pages builds. It had failed on a different experimental
model. The browser checks are visible examples, not a general success rate.

## Original deployment

The build ID was `d94b2b7307a67fc3`. The annotated tag is `webmeet-2026-12-23`.
New visitors start with wireVSS repair112. An explicit link or saved preference
can still select toolVSS joint100 or apiLLM. Local models do not call an API.

- Both chat and comparison use wireVSS archive `850429283a01`. Its 4,096 positions are shared by the current request, prior exchanges, world state and tool results.
- boundary92 groups the reading into parts. wireVSS chooses the operations, their arguments and when to stop. An earlier edit can remain if a later part fails.
- place111 runs inside a selected drawing lookup after a miss. It can recover a single existing target from a description in the same instruction. An inferred match is disclosed. The lookup cannot add missing nodes.
- toolVSS remains at `60b32da11e7c`. It has its own reader and execution path.

## What was checked

Two clean builds produced identical [stage records](stage.json). Each records the pinned Git inputs and all file hashes. The portable soplang-nlu reader and the toolVSS archive were retained from [the previous site](https://github.com/ml-circuits-research/nlu-demo/tree/b402913c/docs). The previous wireVSS archive remains in Git history.

In the [browser check](browser.json), Chromium ran the actual Web Workers on the sample board. On the 390-pixel screen wireVSS connected Client to API and then changed Client to red. On the 1,366-pixel screen toolVSS connected the same nodes, then **changed the arrow to red instead of Client**. The comparison page returned an arrow call from both models. This checks loading, settings, visible changes and routing. It does not establish that every change was correct. The [lookup checks](lookup.tap) cover conflicting ranks, missing references and disclosure. The [pworker receipts](jobs.json) identify both jobs.

The [independent review](https://github.com/ml-circuits-research/wireVM-webmeet/blob/09eab52/review.md#r1011--result--repair112-with-place111-long-messages-sealed) compared these weights and lookup settings before packaging. They improved exact edits overall but regressed on the older long-message set. Some remarks still caused unintended changes. That review declined every deletion confirmation, so its results cannot establish what would happen after accepting removal.

## Settings correction in webmeet-2026-12-23.1

The first [public browser run](settings/public-module-unavailable.json) received HTTP 503 for a JavaScript dependency. The next [run](settings/public-selection-race.json) loaded both drawing models but caught a timing bug. On a fresh visit a choice made while the API settings module was loading could be lost. The model selector now stays disabled until its change listener is installed, and the browser loads that dependency with the other module imports. This changes the settings page and its cache keys. The model files, worker code and model build ID are identical. The updated [browser run](settings/browser.json), [pworker receipts](settings/jobs.json) and [site hashes](settings/stage.json) cover this correction.
