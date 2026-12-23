# Which drawing requests have enough selected calls?

This is a read-only diagnosis of [networks115](../networks115/README.md).
It joins frozen development inputs, grades, actual wireVSS choices and scored
proposals. It makes no predictions, runs no editor and never changes a score.
The cases and results are visible during development. They are unsuitable as a
sealed test.

## Reproduce

Run from `nlu-demo` alongside the other active repositories. The input root must
already contain the verified networks115 cache, predictions and full reports.

```sh
C=benchmarks/webmeet/scripts/context/capacity117
D=../wireVM-webmeet/runs/rectangle108/networks115
node --test "$C/capacity.test.mjs"
node "$C/audit.mjs" "$D" blend86-joint93 pairs96-joint93 paths100-joint93 --out "$D/capacity117-a"
```

Omit `--out` to write only Markdown to stdout. Set `CAPACITY117_JSON=1` for a
machine-readable summary on stdout. Use a fresh output directory for another
comparison. A run named `RUN` uses `report-RUN` by default. Pass `RUN:REPORT`
when a score report has a different directory name. New candidates require
the same saved inputs and independently scored predictions.

The command validates each compressed and plain stream, the four packet
header chains, case order, policy signature, score and shared input proof.
It checks the observed board and effect totals against the original groups.
The output directory has three kinds of evidence.

- `summary.json` records audited source hashes, the frozen prediction sources
  and weights, score summary hashes and all counts. Groups include setup,
  assigned edit count, their intersection, requested call count, original
  number of parts, layout and whether whole teacher replay succeeded.
- `RUN.jsonl.gz` keeps all 2,307 assignment IDs, packet numbers and zero-based
  offsets. For an observed request it includes chronological typed evidence,
  direct slot availability, labels, completion status, loss classifications,
  raw and retry-adjusted counts. Pair indices in `ready` are zero-based.
  Circuit, call and in-circuit receipt positions start at one. Open the same
  packet and offset in the original input, grade, actual and score streams to
  inspect a result.
- `report.md` summarizes counts. The raw and compressed hashes and the report
  digest are in the summary. No output is merged into historical reports.

## What the checks mean

1. **Production bound.** Count every selected call including rejected
   and rolled-back attempts. A node, shape or copy can add one node. An
   arrow or completed link can add one edge. The selected numeric node
   argument in count104 can add its declared quantity. In relation107 an
   explicitly selected new end can also add one node per such role.
   An unresolved quantity remains unknown. Compare the totals to the
   required new node and edge counts. The bound ignores argument errors,
   competing goals, styles, permission, limits and all additional edits.
   It is a necessary count for a clean graph with this recorded set of
   producers. It says nothing about a different decode after a correction.
2. **Repeated rejection.** The second immediate identical rejected decision
   can end an interrupted circuit under
   `wireVM-webmeet/wireVMTools/common/inference.mjs`. Drop only a terminal
   skipped entry in an interrupted circuit with the preceding refusal and
   identical operation and arguments. Retain accepted repetitions, distinct
   refusals and equal calls in other circuits. “First” counts all remaining
   calls. “First in message” counts only the first arrow in a request.
   Receipt-only incomplete decisions give no successful production slot.
3. **Name and order restrictions.** The archived region coordinates drive
   the original deterministic SOP projection and value masks. Every source
   coordinate must agree. There is no learned segmentation run. A label can
   be present in the intact SOP, in a recorded part, in a part with a selected
   name slot, actually chosen, or present on the final proposal. These are
   different observations. Bipartite matching allocates a distinct slot per
   required new name. A second feasibility check preserves the recorded
   order, allowing unused calls and requiring each new end to be introduced
   by an alias in its own role. These restricted checks do not cover a
   symbolic naming correction, a later rename or an automatically generated
   name. A clean result is possible outside these direct restrictions.
4. **Current board.** Start with the true initial IDs and labels, then follow
   typed receipts, views and removals. A failed circuit does not publish to
   the next one. Compare the reconstructed live labels to the frozen final
   scene. An arrow opportunity needs the actual two endpoint names at that
   step, allowing the selected new ends on that same call. Match each wanted
   pair to at most one call, irrespective of the order in which independent
   arrows were requested. Compare the original directed hints, resolved
   objects where recorded, published edge and final board separately.
5. **Cascades.** The original score splits missing edges into those missing
   one or both endpoint names on the final proposal and those with both
   present. The latter are further separated into no arrow call, no joint
   availability at a call, effect later lost, right hints without final edge,
   reversed hints and other hints. These are disjoint observations in the
   stated order. Several problems can coexist. The last circuit's explicit
   STOP and the state at that point are distinct from an interruption,
   failure or incomplete decision. A preceding part can have failed even
   when the final part emitted STOP.
6. **Lookup.** A single differently named result for the exact assigned
   endpoint hint is recorded separately depending on whether that name was
   on the board. A later use of the same ID and label in the same circuit
   is evidence of reuse. It does not prove which lookup led to the choice.
   Identical pointer pairs take priority over the unrelated-handle category.

Projection, unresolved receipt, count and reconstruction issues are recorded
in `uncertain`. Unsupported or mismatched projection sources do not generate
invented bindings. Consult `projectionUnknown`, `capacityUnknown` and
`timedUnknown` before using a bound. Empty goal sets satisfy matching
vacuously. Use `edit`, `simple` and `multiple` for production comparisons.
Use the original unchanged-board and clean score for remarks.

## Recorded observations

All three runs below used wireVSS with joint93, the same 69 development
families and the same verified inputs. Of 2,307 assignments, 27 lacked a
message and ten had a failed reading. The archive contains 1,776 observed
drawing requests and 494 no-edit remarks. The 522 single edits require one
arrow on a prepared board. The other 1,254 requests need multiple actions,
including explicit styles. The tables use returned scenes. Assigned counts
and missing observations remain in each result group. All three runs had
zero unresolved projection or receipt records.

| Policy and observed group | Enough raw producers | Excluding repeated refusals | All direct names fit | Also fit chronological order | All directed pairs available at distinct calls | All directed pairs chosen | Clean final proposal |
|---|---:|---:|---:|---:|---:|---:|---:|
| blend86 single | 387 | 387 | 387 | 387 | 387 | 241 | 278 |
| pairs96 single | 319 | 319 | 319 | 319 | 318 | 203 | 244 |
| paths100 single | 466 | 466 | 466 | 466 | 466 | 391 | 377 |
| blend86 multiple | 165 | 110 | 110 | 110 | 106 | 29 | 44 |
| pairs96 multiple | 122 | 94 | 93 | 93 | 88 | 31 | 44 |
| paths100 multiple | 511 | 455 | 450 | 448 | 403 | 208 | 231 |

In paths100, 799 multiple-edit requests fall short after removing terminal
repetitions. Of these, 472 lack enough arrows alone, 54 lack enough nodes
alone, and 273 lack both. The last part ended with STOP in 590 of the 799.
Among all 1,254 multiple-edit requests the final part stopped with no
required new name in 187 cases, with some in 155, and with all names but
no arrow proposal in 20. The other stopping cases include 327 with no new
name required and 316 with all required names and an arrow proposal.
Another 249 were interrupted.

On an empty board paths100 had enough non-repeated production calls on
67 of 229 observed requests and completed 20. For a new network among
unrelated objects the counts were 38 of 225 and six. On boards with all
endpoints present the counts were 645 of 890 and 482.

Of 2,129 required names, all three runs offered exact pointers for 2,111.
Paths100 offered 1,673 at selected name calls, selected 1,262 and retained
1,304 in the final board. The 825 missing names consist of 353 with no name
call, 85 offered only elsewhere, 368 available but unselected, 18 with no
exact pointer and one selected but lost. No claim about author intent or
the parser follows solely from the 18 absent literal values.

For paths100 the multiple-edit requests require 3,561 directed edges. The
proposals contain 1,599 of them. Another 941 lack a final endpoint and
1,021 are missing despite both names being present. Among those 1,021,
128 had no arrow call and 136 had reversed hints. The actual policy proposed
2,794 arrow calls including 673 identical-endpoint pairs. Of these identical
pairs 330 were terminal repetitions, leaving 343 of 2,464 first proposals.
336 were refused. Seven reached an edge, three a requested edge. There were
33 distinct-name singleton results on exact requested endpoint hints. In
every case the wanted name was missing from the board at that lookup.
31 such results later appeared as the selected arrow handle in the same
circuit. This supports testing the policy's sequence of creations, lookups,
arrows and stopping before changing exact-name lookup on existing objects.

The input proof is
`30ac82a1ce75073e1d0e1c4dda314d180ca6da988289e268ccb85801700a4f7f`.
Original results are in `$D/report-RUN/summary.json`, with raw actual and
score packets under `$D/RUN` and `$D/report-RUN`.

| RUN | Original score summary SHA-256 |
|---|---|
| blend86-joint93 | `84b239b4317d9e2e030fcde86dfd8e3fb4b83c08e014504a07943527f4e3b60d` |
| pairs96-joint93 | `c920a89d447a0591d4abe2dd31cc4674d4972c90b07630cd10024cef29ed496b` |
| paths100-joint93 | `c3e5937a4f3695fc25aff3e3c08d0e205455167a272e92ef2b74e02b2159a1ef` |

## What could flatter these results

The count bound optimistically assumes every selected producer could work.
A graph can have unused or unrequested calls, the wrong focus or a question.
A seemingly correct directed pair can be lost later. Some clean final
proposals rely on permitted tool corrections. The assignments cluster by
family, and the typed author brief may differ from the actual utterance.
Inspecting these cases makes them development material. Numeric and new-end
support has deterministic typed fixture coverage only in this first report.
It provides no performance claim for either extension.
