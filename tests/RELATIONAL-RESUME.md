# Relational proof pause and resume

This prototype pairs the existing finite source-record selector with the
catalog proof cursor. The original English question is grounded once. A
later ambiguous step can suspend the cursor when the tool returns a complete
set of distinguishable record identities. The first response lists the
choices and shows the verified prefix evidence. On selection, the cursor
reissues the typed prefix reads and ambiguous lookup through ThinkingSession
with fresh operation IDs. It compares the new intermediate facts and
provenance and the complete candidate set against the retained witnesses.
Only then can it issue a record-bound read and use its cited value.

A same-world candidate with an explicit identity field matching the
predecessor type name must agree with the predecessor name. The cursor
never infers a relation from a field with some other name. Its answer
depends on explicit user identification when the source points only to an
ambiguous name. This is limited identity corroboration in the source
catalog, with no world-specific field names. Conflicting assertions for
the selected record, changed citations or candidates, and changed source
revision leave the proof unresolved.

The prototype retains one pending cursor within its chat session. Users
can cancel, choose an item, or ask a new question. Opening another
session drops the old choice. A choice expires after 90 seconds of
monotonic time; active processing has its own cumulative 1.5-second
deadline, seven-read limit, and 96,000-byte limit. The replay counts
towards all budgets. Partial or indistinguishable alternatives and
chains without enough reads to replay still stop without an answer.

## Results

The before state was nlu-demo `b36c655` and the published catalog at
`3b2deebd85aa6ca070b7dc2ce94ff775fc891658`. The baseline made two reads,
found the ambiguous Santiago record, and stopped. The new Node workbench
passed all six preregistered dialogue controls in
[relational-resume.sop](fixtures/relational-resume.sop). The named selection
and ordinal used five distinct typed operations each. The Panama option
was rejected after four operations. An out-of-range choice or cancellation
issued no additional call. A new topic established its own separate
two-hop proof.

The positive paused turn had two reads and 16,931 catalog bytes. After
selection, the proof had five reads, 48,070 total catalog bytes, and two
source citations. A sample Node run spent 174 ms in active proof
execution across the two turns, excluding time waiting for user input.
A Chromium 154 smoke drove the composer and a live worker on the rebuilt
files. It checked the intermediate source link, chose option 3, checked
the answer and both final source links, and separately checked the Panama
scope rejection. [Intermediate source](https://github.com/ml-circuits-research/sop-knowledge-worlds/blob/3b2deebd85aa6ca070b7dc2ce94ff775fc891658/docs/worlds/k.geo/shards/south-america.sop#L10) · [Terminal source](https://github.com/ml-circuits-research/sop-knowledge-worlds/blob/3b2deebd85aa6ca070b7dc2ce94ff775fc891658/docs/worlds/k.geo/shards/south-america.sop#L38)

## Reproduce on the feature branch

Build the matching goal-to-tool feature branch and overlay its ESM outputs
in this worktree. Generated assets are local to the prototype worktrees.

```sh
goal="/path/to/goal-feature-worktree"
npm --prefix "$goal" run build
cp "$goal"/dist/{runtime,knowledge,tools}.mjs docs/build/agent/
cp -r "$goal/dist/chunks/." docs/build/agent/chunks/
node --test tests/{record-choice,relational-resume}.test.mjs
node tests/relational-resume-ui.mjs
```
