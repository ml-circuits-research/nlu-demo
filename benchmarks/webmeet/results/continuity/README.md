# December continuity results

[Recounted totals and hashes](summary.json) · [Protocol and limitations](../../protocols/continuity/) · [Case sources](../../cases/continuity/) · [Scripts](../../scripts/continuity/)

| Directory | Contents |
|---|---|
| [before-fix](before-fix/) | Original migrated encoder with filtered board state, wireVM-webmeet 06b29eb |
| [full-state](full-state/) | Restored scene visibility, wireVM-webmeet 59bf46d. The two first-differences files also contain the original 18 December decisions. |
| [logs](logs/) | Job output including failed runs. Absolute workspace roots are abbreviated. |
| [attempts](attempts/) | Incomplete traces retained for diagnosis. Excluded from all counts. |

The compressed files are UTF-8 JSON Lines. Each entry gives the checkpoint, source, session, turn, actual text, decisions, calls, visible reply or error and the effect grade. Paired sessions have a nested array of turns. Sol includes both the actual history and the reference-history diagnostic. Its originalTurn identifies the uncompressed author clock. A null effect digest records a rejection before a world was initialized. Predictions are logged separately from reference effects.

| pworker job | Purpose and outcome |
|---|---|
| gpu-72b158615677, gpu-989ddeb16aaa | Benchmark relocation and regression checks |
| gpu-2229ff2aed0a, gpu-cb62abab8c4b | Generated and Sol panels before the encoder fix |
| gpu-a78dc85871e6, gpu-e2615617fa98 | Sol reader escape handling and an invalid attempt to digest an uninitialized rejected state. Both failed before a complete result. |
| gpu-ef11f28adbb0 | Both panels after the fix, with original stored schema |
| gpu-766d514ddfb0, gpu-7f9719b1da53 | First attempt could not fetch a local reader asset. Second produced the paired inputs but failed while counting the session wrapper. |
| gpu-8d4908993614 | Paired sessions and supplements, both models |
| gpu-24d7c74c1f4d | Three-way toolVSS input and output verification |
| gpu-a7a961419202 | Verification loader initially assumed the steps checkpoint used the roles provider. It failed before comparing predictions. |
| gpu-f8556608ec40 | Three-way wireVSS verification with the original steps loader |
| gpu-4e362aa4aaf3 | Post-fix tests for both repositories |
