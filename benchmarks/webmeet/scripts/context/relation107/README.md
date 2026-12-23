# Relation107 review build

This is an opt-in comparison for wireVSS and the existing
`tool.draw-arrow(from, to)` operation. Each slot can point at an existing
`draw.node`, a current `vm.value` reference to resolve, or a current
`vm.new-end` authorizing introduction of that exact title. Lookup failure
does not authorize creation. Only the learned policy chooses the two
pointers, direction, call order and stopping point. This folder supplies
no visitor messages, dispatch, UI interpretation, drawing calls or answers.

## Build contract

[review.patch](review.patch) records the original integration in the shared
review builder and browser loader. It requires an explicit `relation107`
registration with kind `relation`, control `paths100` and both signed
simulation keys `relationMenu` and `relationOverlay`. The underlying menu
is frozen input4 with source order and nominal spans. The inherited
overlay covers the pairs96 parent of paths100. The native relation packs
are checked against the original paths100 packs. The builder checks
the ordered role extension and shape of the operation and argument
tables before writing any new tree.

The menu inputs come from `wireVM-webmeet/tests/lineage/simulation/relation107`.
No live source path depends on an untracked training run. The public
subset contains only the source checks, catalog and compiled menu.
The baseline menu, packing vector, training overlay, plans and receipts
stay out of the site. The review loader fetches one extra data file,
`build/relation/menu.json`, verified against the public digest. It
installs the typed menu on the existing config object after projection
of the full world and exchange history and before opening the network.

Three small JS files are added to the isolated browser tree. The two
portable editor modules are the signed `relation.mjs` and `runtime.mjs`
from wireVM-webmeet. The review-only [portable.mjs](portable.mjs)
validates activation. The host must contain the matching VM and exchange
projection. Its digests are checked at source and in the completed tree.
No quantity, endpoint or edit-target variation can be stacked on this
menu. Earlier modes do not load the extension.

## Verification

From nlu-demo, verify the integration and the portable editor modules.
The declaration tests do not run a model or execute any drawing command.
The static checker parses the browser import graph. In a pre-integration
checkout `hooks: false` means the shared editor hooks still need to land.
An actual relation build refuses that state.

```sh
ctx=benchmarks/webmeet/scripts/context
dir="$ctx/relation107"
git apply --reverse --check "$dir/review.patch"
node --test "$dir/assets.test.mjs"
node --experimental-vm-modules "$dir/check.mjs"
```

After the reviewed host, loader patch, registered schedule and model
archive are available, run these commands through pworker. Choose a
fresh name. The default output is under `wireVM-webmeet/runs/review`.
Use the same `WEBMEET_REVIEW_DIR` across commands if overriding it.

```sh
WEBMEET_REVIEW_CIRCUITS=boundary92 node "$ctx/build-review.mjs" wireVSS mass38-relation107-731 relation107-review-a
node --experimental-vm-modules "$dir/check.mjs" relation107-review-a
node "$dir/open.mjs" relation107-review-a
```

Repeat with a separately built `mass38-paths100-731` control and a new
review name. The control must retain its original menu and contain no
relation assets. [open.mjs](open.mjs) uses the actual isolated browser
loader with site-local assets. It checks the argument domains and host,
without sending a chat turn. These are installation checks. Drawing
accuracy, unwanted nodes and direction mistakes require separate
evaluation of the policy's actual calls and committed boards.
