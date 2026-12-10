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
