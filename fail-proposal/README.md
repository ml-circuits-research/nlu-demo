# Current failure review and implementation proposals

This is the single diagnostic proposal directory. The former `fails/` directory and duplicate historical proposal indexes have been retired. Case captures and proposed circuits are evaluation material, never inference knowledge or training data.

| Boundary | Current record | Status |
| --- | --- | --- |
| Schema learning and intuition review | [Generic query-root result and evidence](schema-learning-experiment-review.md), [implementation handoff](schema-learning-handoff.md), [supplied proposal](goal-to-tool-schema-learning-proposals.md) | New count-of-intersection family: legacy selected and generic atoms-only controls 0/40; generic projector with the unchanged learned methods 40/40 across five contrasts each. All 600 outcomes and 2,600 native receipt/proof links are available. V3/V4 results remain unchanged; production chat integration is still open. |
| Goal solving, diagnosis and abstraction | [Persistent diagnosis guide](planning-diagnosis.md) | Controlled native search improves on a bounded family; broad public QA has no new gain. Priority is typed decomposition and structural schema generalization, with unassisted search as a control. |
| Semantic reading and context | [Reader review](semantic-goal.md), [cases, resolved cases and controls](reader-cases.json) | Recorded pinned-reader review at `a83e942`: 35 unique requests × two readers; 14 need review, 14 former failures resolved, seven controls. Upstream has since advanced; these counts have not been remeasured against it. |
| Explicit SG constraints → executable obligations | [Implementation handoff](goal-to-tool-implementation-handoff.md), [downstream priorities](downstream.md), [exact calendar values](date-value-consumer-contract.md) | Finite typed-source implementation and persistent Node controls pass. Generic proof reuse meets the four-family search target when enabled. Month-name values now bind through a separate calendar capability; other date representations remain open. |
| Bulk knowledge and source scope | [Acquisition status](missing-data.md) | Full YAGO import completed; query-specific evidence, supported semantics and source completeness remain distinct. |
| Syntax versus semantic attribution | [Syntax review rules](syntax.md) | A changed or awkward syntax reading is not automatically a semantic or planner defect. |

Keep the original input/context, actual selected circuit, exact reader/source revision, expected meaning and confidence in the attribution. Preserve distinctions between reader error, unsupported faithful goal, absent operator, missing connecting evidence, ambiguous identity, actual scoped row miss and exhausted budget. Do not infer exclusive cause percentages from overlapping traces.

The current reader review uses meaning rather than matching one proposed circuit byte for byte. Its `resolved` and `controls` collections are not active failures. Older snapshots remain available through each record's immutable Git link and the benchmark reports. Reopen a resolved case only with a new reproduced observation.

Reproduce the current diagnostic with `node benchmarks/diagnostics/replay-readers.mjs NEW_OUTPUT.json LOCAL_NLU_CONFIG.json`. The optional descriptor pins a local portable module and model ZIPs; omitting it measures the packaged reader. Record which one ran. New output reports actual readings, not a pass/fail comparison to stale strings.

The supplied implementation handoff is preserved as received. New implementation documentation and evidence are written in English under the toolkit's `docs/` directory. [Latest public outcome controls](../benchmarks/mintaka/TYPED-OBLIGATIONS-RESULTS.md) remain separate from development examples.
