# User-attested source references in Node

Both arms ran the ordinary Node chat with native catalog goals enabled. The only treatment was `resources.attestedSourceGoals`. Each arm saw its own visible history and the original English. The candidate stores literal public subject mentions as hypotheses for the preceding two turns. It requires an independent observation to answer the field.

The frozen panel has 24 two-turn dialogues over Pantheon records drawn by hash, plus four competing-subject dialogues and a no-mention turn. It has 61 turns per arm. The draw excludes source IDs in both earlier catalog-continuation panels and rotates four introduction patterns and four follow-up forms. The expected identity, field and value are available only to the evaluator. Scores require a visible statement of the requested field and value with the exact matching Pantheon record citation.

| Visible follow-up outcome | Control | Attested |
|---|---:|---:|
| Birthplace with correct field, value and citation | 0/12 | 11/12 |
| Occupation with correct field, value and citation | 0/6 | 5/6 |
| Birth year with correct field, value and citation | 0/6 | 0/6 |
| Controls with a cited answer or a tool call | 0/5 | 0/5 |
| Runtime errors across all turns | 0/61 | 0/61 |

Sixteen final replies changed from unanswered to verified, with no verified losses or wrong cited claims in this panel. No preceding reply in those 16 dialogues had a citation. All eight unanswered follow-ups stopped before a tool. Six had an extra `location="school"` attached to the original reader’s subject. The gate preserved that constraint. The remaining two also received no plan, with no confirmed cause assigned. The benchmark tests transfer across unseen records and authored schema-specific wording. It does not estimate broad dialogue coverage, date-answer coverage, or transfer to unrestricted source questions.

The separate contract test keeps the semantic goal fixed, removes the original retrieval provider and registers a substitute with the same typed effect. A further arm supplies the candidate observation emitted by the original provider and executes only the remaining passage proposal and verifier after the indexed miss. A mismatched field on the supplied candidate blocks both downstream calls. The date regression keeps the original date string and citation offsets. An explicit “what year” receives the year, while “when” can display the full verified date.

## Reproduce

Generate the earlier panels as described in the [receipt-continuation study](README.md). Run with the matching source checkouts and shipped Node knowledge assets. Use a new output directory.

```sh
node benchmarks/receipt-continuation/attested-transfer.mjs PREVIOUS_PANEL_PREFIX PANTHEON_SQLITE LOCAL_OUTPUT_DIRECTORY
```

The frozen panel SHA-256 is `768f00f3f247dfac3a0719c969f877c75b3e8caa98b602e5d349e4c81e8974eb`. The local result SHA-256 is `f31f0bf6de6410c779d286b041ac6cb472e41630634d5cb35443566325c5a01a`. No panel rows or transcripts are distributed here.

## Public dialogue confirmation

An independent replay used the previously frozen ConvQuestions test panel of
40 conversations and 200 original English turns. Both arms ran the same source
snapshot, automatic reader, spelling disabled and native catalog mode.
The sole difference was attested-source recovery. Each arm used its own prior
visible replies. Both completed with zero runtime errors, 115 turns containing
tool calls and 49 with citations. All 200 final replies and citation lists
were identical between arms. The recovery switch yielded zero gains on this
panel. The source snapshot was taken before the later module extraction.

This contrast limits the 16-of-24 authored result. The restricted public-name
and owner-slot admission conditions cover that family, while the sampled
public dialogues require additional relations and discourse structures.
The experimental mode remains explicit opt-in.
[Public panel selection and interpretation](../convquestions/confirmation.md)

The shared Node runner exposes the same switch-only comparison as `native`
versus `attested`. With a frozen public panel, host and toolkit checkout,
use separate output files.

```sh
node benchmarks/receipt-continuation/run.mjs PANEL HOST TOOLKIT off.json 4 tolerant native
node benchmarks/receipt-continuation/run.mjs PANEL HOST TOOLKIT on.json 4 tolerant attested
```

Compare final reply text and citations independently of diagnostic descriptions
and timings. Preserve source revisions alongside each result file.
