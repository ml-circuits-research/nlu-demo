# WebMeet release 16d493a53016ae83

New visitors start with wireVSS blend86 and the learned boundary92 partition.
The selected model chooses every operation. The drawing tools can refine
name, property, arrow, size and lookup arguments. Saved choices and explicit
local model links still apply. The toolVSS joint100 and apiLLM paths retain
their existing readers, loaders and assets.

## Reproduce the build in separate checkouts

Start in a directory containing full Git clones of the four active projects.
The commands below create new checkouts under your home directory. They leave
the current branches and uncommitted work alone. The nlu-demo revision is the
commit that first registered this exact site digest. Its builder extracts
the original Pages tree from nlu-demo commit `015fc3e87dce5cc24e6f8003030d293a685bd30e`.

Use Node 22, Git, tar and Python 3. The only npm install uses the existing
portableLib lockfile. No model export, training directory or server is needed.

```sh
set -eu
source_root="$PWD"
rebuild_root=$(mktemp -d "$HOME/webmeet-rebuild-XXXXXXXX")
site_digest=529700372d342dea0ba0165da799064e1dbc9a6956783f77a95585aee8cf7067
demo_commit=$(git -C nlu-demo log --format=%H -S"$site_digest" -- scripts/staging99/release.mjs | tail -1)
test -n "$demo_commit"
for project in nlu-demo wireVM-webmeet soplang-nlu sop-llm-dataset
do
  git clone --no-checkout "$source_root/$project" "$rebuild_root/$project"
done
cd "$rebuild_root"
git -C nlu-demo checkout --detach "$demo_commit"
git -C wireVM-webmeet checkout --detach 6711939709a1ac9ff31b0d3ef9124f2e9f5b88a7
git -C soplang-nlu checkout --detach 0db871e9ce892b41db5cb4c208362dab287dd04c
git -C sop-llm-dataset checkout --detach b09f055e9d8b697c561b2063100a2b18bcac4987
unset SOP_LLM_DATASET SOP_STATIONS SOP_NLU_BRAINVSS_MODEL
unset SOP_GOAL_GOALSCORE_MODEL SOP_GOAL_LINKSCORE_MODEL SOP_GOAL_REFSCORE_MODEL
npm ci --prefix soplang-nlu/portableLib
node soplang-nlu/portableLib/build.mjs --bundle-only
stage=wireVM-webmeet/runs/review/staged99-clean
node nlu-demo/scripts/build.mjs --blend86 "$stage"
node nlu-demo/scripts/build.mjs --verify "$stage/docs"
node nlu-demo/scripts/build.mjs --check-blend86 "$stage"
```

The output directory must be fresh. Its `stage.json` records source and output
hashes. The runtime uses the reader bundle
`0ebcc5f74057f06b59b13b179a419dd2e52aab478b070652a4f1ce0e428cd93e`.
After the runtime check, the builder updates `guide.html` and
`specifications.html`. It then moves the inactive joint100 wireVSS archive
to `retired/twice-wireVSS-f5691a0bbea6.zip` beside the staged site and removes
its two inactive asset entries. The release and cache keys change accordingly.
The stage metadata preserves the earlier hashes for comparison with the
tested runtime. The backup stays outside the web root.

## Activate after browser tests

Run the following from the intended workspace with `stage` pointing to the
reviewed directory. The first command previews changes. The second updates
the local Pages files after verifying the host and the new files. It refuses
unrelated changes. The only removal is the old wireVSS archive. Activation
checks its complete SHA-256 and compares the backup byte for byte with the
live file and the Git original from `015fc3e8` before removing it. Neither
command performs a Git push.

```sh
stage=wireVM-webmeet/runs/review/staged99-clean
node nlu-demo/scripts/build.mjs --check-blend86 "$stage"
node nlu-demo/scripts/build.mjs --activate-blend86 "$stage"
node nlu-demo/scripts/build.mjs
```

The last check also works with a standalone nlu-demo checkout. The application
has no service worker. Reload existing tabs to pick up the new URLs.
