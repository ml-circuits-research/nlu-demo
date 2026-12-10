# Selected tables in Node sessions

A Node API caller can select one immutable table for a conversational session. Provide its stable ID and title, the singular record name, the identity column, typed column descriptors, and rows with stable IDs.

```js
import {createWorkspacePipeline} from '../scripts/node-pipeline.mjs';

const session = createWorkspacePipeline({
  structuredTable: {
    id: 'studio-table',
    title: 'Studio table',
    record: 'sample',
    identity: 'name',
    columns: [
      {id: 'name', label: 'name', type: 'text'},
      {id: 'color', label: 'color', type: 'text'}
    ],
    rows: [{id: 'studio-orchid', cells: {name: 'Orchid', color: 'purple'}}]
  }
});

await session.handleTurn(
  {id: 1, text: 'What is the color of Orchid in the Studio table?'},
  event => { if (event.answer) console.log(event.answer, event.sourceEvidence); }
);
await session.close();
```

The calling process supplies the table data. The adapter copies it on creation and validates it inside the session before use. Reusing model resources across sessions leaves each table attached to its own session. The original reading must identify the selected source explicitly and scope it consistently in the recorded syntax. The host forwards the checked semantic goal to the native read agenda. It uses the same authorization in strict and tolerant modes and does not invoke spelling correction for table-only requests. An earlier bound source cannot authorize a different table. Explicit passage and proof submissions retain their existing handling.

The final answer includes `epistemic: 'entailed'` and `sourceEvidence` only after the registered table read provider produces a complete verified observation. The receipt is checked against the immutable source version and exact eligible rows and columns. A cell or list witness includes `sourceId`, `version`, `title`, `rowId`, `columnId` and `value`. A count witness includes `rowIds` and the `columnIds` used as filters. Zero matching rows is a supported count. In a table-only session unsupported goal shapes, ambiguous rows or foreign sources may produce a scoped stop. The table supports reads only. Different providers can fulfill the same read intent by meeting the same witness contract.

Use an adjacent compatible goal-to-tool checkout, or set `goalToToolRoot` to its file URL. The verification uses goal-to-tool `b5da46a` and runs fully in Node.

```sh
GOAL_STRUCTURED_TABLE_ROOT=/path/to/goal-to-tool node --test tests/structured-table-node.test.mjs
```

## Optional implicit reference to the selected table

Tolerant Node sessions can also pass `allowSelectedSource: true` beside the table. A complete original English question such as “What is the color of Orchid?” may then read a single cell when the field exists and the stated identity selects one row. The toolkit consumes the unchanged semantic goal and applies the same scope policy during execution. The host checks the original syntax for a complete interrogative with no competing provenance before permitting this path. A count, multi-field request, or unclear record identity still needs explicit source scope or clarification.

The option defaults to false and is disabled in strict mode. The original explicit-only integration is reproducible at host commit `9c4797b` with toolkit commit `b5da46a`.

For an unresolved request, the host may return a focused `clarification` containing the selected title, schema identifiers and the missing binding. For example, asking for “the color” can prompt for one row identified by the name field. Asking about an unrecognized explicitly scoped column can show available labels. A clarification does not include row values or the `sourceEvidence` field. Foreign, negative, mutating, or unverified requests receive no table details.

## Optional schema-value binding

Set `allowTableBinding: true` to opt into the toolkit's separately declared schema-value binding policy in tolerant mode. This setting is independent of `allowSelectedSource`. It uses the original, complete selected-source reading and considers only columns explicitly declared with `bind: true`; a native answer still requires exact matching source, row and column witnesses. Private columns cannot be bound or used as clarification options. This option requires toolkit commit `0613afd` or later.

When more than one role or row can satisfy the checked request, the native agenda can verify a clarification using columns explicitly declared with `clarify: true`. The host returns `status: 'needs_input'` and `epistemic: 'candidate'`. The `clarification.options` field carries bounded source, row, column and value witnesses for the choices. The requested answer cells and factual `sourceEvidence` are absent. A clarification does not select a row or schedule another tool call.
