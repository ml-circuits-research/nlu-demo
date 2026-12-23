# Creation101 · where the graph first breaks

This is a post-hoc inspection of **seen development data**. The frozen [delivery99 records](../../../results/context/delivery99/blend86-pages99/wireVSS) were produced by wireVSS blend86, SHA-256 `acdc41676d8abe9d8d7cc6b1192d003e8c325727df5829ad7e1ca92201ab16a9`, with boundary92 and all five declared diagram parameter rules. The audit runs no reader, policy, splitter model, tool or grader. It keeps the original scores and checks what choices were available.

## From a blank board

Every one of the 14 stories required three to five new named nodes in its first message. **All 55 labels were available as exact SOP strings and legal name pointers somewhere in their respective requests. The policy proposed only 22 complete node calls, at most two per request.** Even perfect choices for these calls would have left 33 names out. Six more slots were spent on other names. The name rule neither gained nor lost an intended name. Only 16 names were created. Of 44 requested arrows, four appeared correctly. Each of the other 40 lacked at least one required endpoint on the final board. There were only 13 complete arrow proposals.

The distinction between the request and the part being processed matters. For 38 of the 55 names the model could point to the name in a part where it proposed a node. Nine were available exclusively in other parts. Eight belonged to requests with no complete node call at all. Four openings have multiple admissible boundary placements. The counts above hold for every admissible placement.

- In `painting.1` all three pointers were present together. The first name hint was “Survey to Gallery”, the next “Survey”. Both were accepted. Neither “Arrival” nor “Gallery” became a separate object, so neither intended arrow could exist.
- In `gazette.1` the five requested nodes never appeared. The entire proposal was one lookup and one question.
- In owner cases 12–15, 17 anonymous nodes were requested across four blank boards. There was exactly one node proposal per board. Anonymous nodes have no expected name and stay out of all pointer counts. The owner's Start–Review–Finish case has Client and API already present, so it is counted separately.

All 70 story continuations started with an incomplete board. **51 of 70 explicitly needed a missing earlier label.** Across all 84 turns, four of 86 intended arrows succeeded. For 29 missing arrows an earlier required label was absent, for 51 a new endpoint was absent. Two failures remained with both labels present. In one of these there was no arrow call. This counts the first observable missing prerequisite. It does not establish that the arrow would succeed if the nodes were supplied.

## Prepared boards

| Visible set | Required names | Available somewhere | Chosen by policy | Applied by node | Visible after turn | Call deficit | Other unchosen | Extra labels |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Story openings | 55 | 55 | 16 | 16 | 16 | 33 | 6 | 6 |
| Story continuations | 25 | 25 | 2 | 2 | 2 | 20 | 3 | 4 |
| Owner, ten drawing cases | 5 | 5 | 1 | 1 | 1 | 3 | 1 | 1 |
| Decomposition90, 300 messages | 107 | 107 | 91 | 95 | 96 | 7 | 9 | 15 |

All 300 decomposition90 boards already contained objects. They give a useful contrast, with 132/169 intended arrows present. They differ in task mix, complexity and wording as well as initial state. Only 69/107 requested names appear as individual string slots in the SOP graph, yet all 107 occur in source positions and can be reached as full literals. Four applied names were recovered by the declared tool rule. In `dependent-004` the model selected “Pier” and the tool used “North Pier”. A visible label can also result from another action. For commands with comparable edit types and resolvable node subjects, seven edits targeted another label while an intended one was present and four had no intended label present. Stories had one and ten such outcomes, respectively. This comparison allows intended rename aliases and requires a matching goal family, so it cannot rate every argument.

## What the final training schedule actually supplied

[Training evidence](../../../results/context/creation101/training.json) covers the frozen 217,041-row blend86 schedule, 117 packs, with all 3,655 empty-board rows supervising a node call read back from the seven contributing input4 archives. Counts refer to scheduled rows, independent of weight or inherited training. The audit decodes each selected name pointer and compares the full list of packed current-request value hashes with three projections of the **same stored SOP**.

| Blank-board group | Rows | Different ordered inventory | Words min / median / max | Distinct ordered name lists | Argument path |
| --- | ---: | ---: | --- | ---: | --- |
| Two nodes with arrow | 987 | 0 | 5 / 17 / 45 | 987 | Two lookups before the arrow |
| Three to five nodes | 771 | 771 | 66 / 113 / 174 | 161 | Direct object IDs for arrows |
| Visible story openings | 14 | n/a | 24 / 28 / 40 | n/a | Actual selected programs in the turn file |

All 771 long examples are distinct authored requests with distinct directed plans across 161 parent keys. Every packed value list exactly matches nominal spans with source order disabled. None matches source order enabled as in delivery99. The median number of candidates changes from 116 to 212. Across these rows 80,808 entries are added and 4,723 lost. Of 3,248 selected names, 2,952 shift ordinal and one becomes unavailable (`story35-21-5-0`). Ordinal here is within the current value inventory, separate from an absolute neural pointer. A shift need not imply a wrong prediction.

Across the entire blank-board subset 1,216 rows differ, including 429 returns, eight flows and eight additional two-node rows. Every supervised node-name pointer in the packed examples was valid. This mismatch co-occurs with strong differences in request length, number of syntax units, plan shape and writer family. It deserves a matched replay with the current reader and actual receipts. These observations do not isolate its causal contribution.

## Evidence and reproduction

Run from `nlu-demo` with Python 3.11+, Node and the original sibling archives mounted in their recorded locations.

```sh
python3 -B benchmarks/webmeet/scripts/context/creation101/audit.py
```

The default output is checked byte for byte if present. Use `--out` with a new folder to retain a separate reproduction. [The receipt](../../../results/context/creation101/receipt.json) pins the policy and five outputs including [the input register](../../../results/context/creation101/sources.json). The register includes local raw archives required for replay. [Turn evidence](../../../results/context/creation101/turns.jsonl.gz) contains 394 records with unchanged messages, board labels, original calls and typed hints, corrections, missing prerequisites, compatible partitions and the original grades. [Training evidence by row](../../../results/context/creation101/training.jsonl.gz) contains the 3,655 records, source indices, IDs, hashes, labels, masks and pointer ordinals. [Group counts](../../../results/context/creation101/development.json) separate anonymous owner requests, complete stories and their openings, and each prepared-board set.

For decomposition90 the stored projection hashes fix the exact partition. The older recorder omitted boundary scores for stories and owner cases. The audit enumerates compatible contiguous unit groups using only recorded circuit numbers, decisions and selected literal IDs. It leaves 13 story turns with multiple possibilities. Gold labels play no role in partition recovery. An offered name must have a reachable current `vm.value` pointer, with the same case convention as the archived rubric. A deficit is the minimum number of named nodes impossible given the number of complete proposals, summed per turn. Other unchosen names count remaining missing distinct hints. Extra labels are additions outside the named goals, even on turns with no additions requested. Missing-arrow attribution checks prior absence before newly missing names, then rename failures, reversed edges and omitted proposals.

## What could flatter this result

A reached label can coexist with a wrong arrow or extra object. A reachable pointer in another part is unusable to the current call. A prepared board may remove most of the work. Later story failures are correlated with missing objects from earlier turns. All examples here have been inspected, and none can be presented as a sealed evaluation.
