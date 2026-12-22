# Replaying stories 35

[Definitions and exclusions](../../../cases/context/stories35/README.md) were frozen before policy runs. Neither recorder nor runtime opens proof or goals. The scoring process opens the completed log separately.

Use a pworker job with the workspace root as its working directory and Node 22. Set the following in the job script. Use a new run name for every attempt. The recorder will refuse to replace an existing log.

```sh
set -eu
here=nlu-demo/benchmarks/webmeet/scripts/context/stories35
mode=wireVSS
input=input1
archive=wireVM-webmeet/runs/transfer33/wireVSS-transfer33-order32-731.zip
name=wireVSS-transfer33-order32-731
node "$here/record.mjs" "$mode" "$input" "$archive" "$name"
node "$here/score.mjs" "$name"
node "$here/score.mjs" "$name" --verify
```

Use `toolVSS` or `wireVSS` and the condition from the ZIP manifest, either `input1` or `input4`. Use a joint simulation ZIP compatible with `loadCandidate`. The archived menu, input condition and architecture must match. The second baseline uses `wireVM-webmeet/runs/references34/explicit/<mode>-input4-contrast-731.zip`. All four baseline runs are fixed to seed 731 before observing any result.

Each log in `results/context/stories35/runs/<name>` has a header and 168 records. Read with `gzip -dc observed.jsonl.gz`. The header includes the ZIP SHA-256, condition, training metadata, pinned reader and fixture hashes. The recorder captures before and after boards, predicted calls, operation votes including stop and incomplete arguments, committed replies, rejections and elapsed model time. Timing includes tracing and any committed reply formalization on shared pworker resources. Visitor formalization is cached and excluded. An unexpected infrastructure error invalidates the run. The partial log is retained without a completion marker.

`grades.jsonl` and `summary.json` are deterministic offline products. They bind the saved archive, observations, proof, grader and script hashes. Running the scorer with `--verify` checks existing products byte for byte. The grader reports complexity by length of the reference plan and includes separate position, indirect reference, operation and story breakdowns.

For proof replication, run `node "$here/prepare.mjs" newAuditName` through pworker. Use a fresh output name and compare files under `results/context/stories35/preparation/newAuditName` with the frozen cases. This loads no candidate weights and uses only the official reader and typed editor. `node --test "$here/effects.test.mjs"` checks the frozen files, effect predicates and negative controls offline.
