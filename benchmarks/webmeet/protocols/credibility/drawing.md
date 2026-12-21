# Independent WebMeet drawing benchmark

32 original short conversations, 106 typed turns, each starting with a blank board. The JSONL is frozen before the initial public run. It includes multi-step graphs, ordinary and ambitious batch requests, number labels, labels with spaces, typos, clarification, help, movement, colours, arrow labels, layout, undo and redo. Expected results specify node/shape counts, labels, graph topology or a previous scene. The small number of reasonable alternative outcomes is declared in the JSONL.

## Replay

Run the historical commands from `benchmarks/webmeet/scripts/credibility` inside a pworker job.

```sh
export PLAYWRIGHT_PATH=/absolute/path/to/playwright-core/index.mjs
EXPECT_BUILD=ae403a6865cd9a4c CHUNKS=2 PROFILE_STRATEGY=off node draw-run.mjs
node draw-grade.mjs ae403a6865cd9a4c off
```

The runner defaults to both response engines in independent workers. Use `PROFILE_STRATEGY=wireVSS`, `PROFILE_STRATEGY=toolVSS` or `PROFILE_STRATEGY=mini` to test another profiling configuration. All requests remain local-model requests. To preview an unpublished build, set `PREVIEW` to the absolute path to its docs folder; Playwright routes matching site requests to local files, and missing files fall through to the public site. Set `EXPECT_BUILD` to detect an incorrect build. Each run stores its build, reader, mode, policy, profiling strategy, preview flag and corpus SHA-256, together with actual worker replies, board snapshots and exported SOP worlds.

## Public baseline

| Mode | Profile strategy | Passing turns | Passing final turns | Entire passing conversations |
|---|---|---:|---:|---:|
| toolVSS | off | 41/106 | 13/32 | 5/32 |
| wireVSS | off | 45/106 | 15/32 | 6/32 |
| toolVSS | wireVSS | 40/106 | 12/32 | 5/32 |
| wireVSS | wireVSS | 44/106 | 14/32 | 6/32 |
| toolVSS | toolVSS | 40/106 | 12/32 | 5/32 |
| wireVSS | toolVSS | 44/106 | 14/32 | 6/32 |

The scores use exact declared graph properties and scene comparisons, with no model judge. One failed turn fails its whole conversation. Replay proceeds through failures without correcting the scene, so subsequent errors can reflect earlier failures. Undo/redo are assessed against the actual earlier snapshot; returning to an earlier incorrect scene can pass the restore turn while its conversation still fails.

Help, counting questions, cancel and rejected edits primarily check that the scene remains intact. The grade does not measure the correctness or helpfulness of the verbal explanation for those turns. Random requests are assessed by the number created, with explicit shape constraints where requested. Layout checks verify the returned layout value and retention of object identity and appearance, plus overlap detection. They do not measure visual quality or exact geometry of a ring/grid. The typo cases are typed directly into the worker, with browser spelling preference; actual keystrokes and OS-level spelling suggestions are outside scope. These scripted stories measure this corpus rather than statistically estimating performance on all real users. A story can ask for behavior beyond documented capabilities; this is intentional for gauging actual usability. Preview results can combine local and public assets when a local asset is missing. The runner records the preview flag and reported build, which must be checked before comparing.

## Retests and transfer

Both complete public v3 runs use the same controls for both engines. These results say how the assistant behaves with the tools installed. They cannot establish that either general 66-operation model learned how to build these graphs. The detailed board snapshots and grades are grouped by build, profile strategy and response model under [drawing-results](../../results/credibility/drawing). The unprefixed reader is rVSS. The brainvss- prefix selects brainVSS.

| Build | Test | toolVSS | wireVSS | Conditions |
|---|---|---:|---:|---|
| ae403a6865cd9a4c | 32 stories | 5 | 6 | Public, profile wireVSS |
| 10c550d586d48227 | 32 stories | 32 | 32 | Development preview after examining failures |
| 10c550d586d48227 | 16 further stories | 7 | 7 | First transfer run, automation declined every deletion |
| e858ab98ae67a7b7 | 16 further stories | 9 | 8 | Same diagram code, new profiling build and explicit approvals |
| 9eb906e405b8fe77 | 32 stories | 32 | 32 | Public retest after fixes |
| 9eb906e405b8fe77 | 16 further stories | 16 | 16 | Public retest after fixes |
| 95a33f198da32f55 | 32 stories | 32 | 32 | Public follow-up retest |
| 95a33f198da32f55 | 16 further stories | 16 | 16 | Public follow-up retest |

The [16 transfer stories](../../cases/credibility/transfer.jsonl) were written separately and frozen before running them in commit bc22f65. They have 64 turns with board checks on every turn. Read the [full transfer results](../../results/credibility/transfer). The first replay declined every deletion, even explicit requests. On later runs the test confirms only removal commands beginning with a deletion verb in each isolated test scene. Consent in the deployed UI is unchanged. The second run changed both the consent simulation and the profile weights. The 16 additional stories never contribute to the frozen overall score.

To replay the extra set use the following commands with the public release ID in BUILD.

```sh
DRAW_SUITE=transfer PROFILE_STRATEGY=wireVSS EXPECT_BUILD="$BUILD" node draw-run.mjs
DRAW_SUITE=transfer node draw-grade.mjs "$BUILD" wireVSS
```

The readable grade JSON contains each typed input, expected properties, reply, objects and mismatches. Complete worker records, including exported SOP worlds and SVG markup, are stored in compressed JSONL files to avoid duplicating large scenes as text. Use gzip -dc on a file to inspect its records. The grader reads compressed or original logs.
