# Drawing commands and remarks

The [frozen protocol](PROTOCOL.md) compares repair112 and contrast138. Both
are wireVSS. This is a visible development diagnostic. Each policy sees
the same 1,384 complete SOP readings from the [contrast138 collection](https://github.com/ml-circuits-research/sop-llm-dataset/tree/b73f2cc6/datasets/common/simulation/batches/contrast138).
The existing [order108 grading](../order108/grade.mjs),
[consent113 confirmation check](../consent113/inspect.mjs) and
[negation136 structural observations](https://github.com/ml-circuits-research/wireVM-webmeet/tree/22f3b89/tools/simulation/negation136)
are reused. The candidate process takes its own decisions, including STOP.

## Population

Each pair contains a command and a remark with matched author, requested
operation family, reference modes, mention order and aside assignment.
Each side has its own initial board, focus and owner family. The writer
received two different drawing situations. This limits how much one can
infer about changing the wording alone.

| Assigned property | Number of pairs |
|---|---:|
| Reported event | 178 |
| Opinion | 170 |
| Hypothetical | 171 |
| Explicit negative | 173 |
| All | 692 |

Of these, 84 were assigned a hypothetical question and 178 included a
negative aside. The forced plan reached the intended result on both sides
of 663 pairs. The other 29 command replays failed during execution.
All 692 remarks passed the forced replay. Every author reading is present.
The collection retains 22 quarantined commands and 27 quarantined remarks
for this diagnostic. Either side is quarantined in 40 pairs. The scorer
reports 652 pairs with neither side quarantined separately.

Exposure is established using the collector's ledger, its preservation
of original IDs and the collector's physical input index. The earlier
repair112 schedule contains 233,128 records and covers all 69 development
families in 7,030 rows. The added material contains 4,475 retained messages.

- One development command matched the exact text hash of an earlier row.
  Two commands matched retained addition text, including after whitespace
  normalization and case folding. Each flag is reported separately.
- No development input matched a physical prefix in either training
  group. This fingerprint covers the actual typed world and input wires
  before the first choice. Different drawings can share identical text.
- Two development remarks matched a public comparison segment. Public
  matches include whole messages or writer-delimited segments. A source
  family can also be quarantined because of another member's exposure.

## Running the diagnostic

Use sibling checkouts of nlu-demo, wireVM-webmeet, soplang-nlu and
sop-llm-dataset. Keep the two signed schedules, contrast138 collection,
ledger, pair ledger and compressed overlap file from
`wireVM-webmeet/tests/lineage/simulation/`. The two matching
`wireVSS-mass38-STAGE-731` zip files and JSON sidecars must be installed
in `models/wireVSS/weights/candidates/mass38` or `runs/mass38`. Run the following
commands from wireVM-webmeet. Submit inference only through registered
pworker jobs. Preparation and scoring run on CPU and never invoke a model.

~~~sh
P=../nlu-demo/benchmarks/webmeet/scripts/context/contrast144
D=runs/contrast144/a
H=903bf74b280a5344ecdb5da4096730d2237f76de94952ac2ff0519eac7d081fb
node --test "$P/measure.test.mjs"
node "$P/prepare.mjs" "$D/cache"
node "$P/run.mjs" "$D/cache/inputs" "$D/repair112" repair112 "$H" 0 1 60
node "$P/run.mjs" "$D/cache/inputs" "$D/contrast138" contrast138 "$H" 0 1 60
node "$P/score.mjs" "$D/cache" "$D/repair112" "$D/contrast138" "$D/report"
~~~

The assignment population SHA-256 is
`5ea40ec7afe75e8a374d05e3d96e097c5f149e4cd240e0803430770970de6a74`.
The independent candidate worker sees only the input directory. Supply
the ready hash H as printed above. The last three arguments are the first
packet index, stride and exclusive end. For four jobs per model use first
indices 0 through 3 with stride 4 and end 60. Existing packets are checked
before reuse. Preserve the runtime files between candidates. Changing a
host, reader, rule, projection, source digest or recording method invalidates
the matched comparison. For an incomplete run use a fresh report directory.
All 692 pairs remain in the population even when model outputs are absent.

## Reading the evidence

- `report.md` compares exact drawings, requested effects, acknowledged
  remarks, complete pairs, questions, changes and losses. A loss removes
  an original object or bar. A wrong property or direction can be an
  unwanted change without removing an object.
- `summary.json` records both policies, source hashes and per-packet
  receipts. The edit and remark tables include original order108 outcomes,
  full command or remark success and flags before and after declining
  destructive proposals. The broader unasked flag includes a wrong value
  on the intended object. A changed focus alone is a separate flag.
- `part-INDEX.score.jsonl.gz` includes per-side typed scope evidence, the
  original grade and confirmation trace. Use the same index and assignment
  ID in the actual packet to locate the calls, argument hints, committed
  state and earlier editor receipts. Targets and author coordinates
  remain in the matching grade packet.
- `pairs.jsonl.gz` records matched assignment IDs and pair outcomes. Pair
  flags require an observation on both sides for that model. For matched
  gains or losses all four observations must exist. `repairOnly` and
  `contrastOnly` mean a flag appeared under only that policy. The meaning
  of a gain depends on the flag. A gain in unasked edits is harmful.
- Phase and scope in paired breakdowns list the command first. Quarantine,
  lexical and physical flags refer to either side. Delivery requires both
  sides to match their assigned ordering and aside. The scope uses the
  two frozen role anchors and the syntax graph of the entire message.
  A marker on another clause cannot identify the intended operation.

A successful acknowledgement requires a typed `speech.ack` call from
`user`, a successful receipt, no rollback and a nonempty presentation.
An unchanged drawing after an error or a declined removal cannot earn a
clean success. The grader makes no judgment about how fluent the reply is.
