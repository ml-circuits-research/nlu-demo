# Unscored preparation ledger

No candidate produced any prediction in these steps. All reader and executor checks ran via pworker. The typed programs, intermediate snapshots, proof rows and checks are retained for each attempt. Attempt names indicate draft sequence only.

| Stage | pworker job | UTC start on 2026-12-22 | Elapsed seconds | Outcome |
| --- | --- | --- | ---: | --- |
| Menu | gpu-8ac71c41867a | 10:12:55.736 | 0.289 | Checked typed slots and limits |
| [First](first/check.json) | gpu-b43aa37c2261 | 10:14:55.769 | 21.622 | Stopped three stories at wrong draft object IDs in cave.6, kiln.3 and rescue.6 |
| [Second](second/check.json) | gpu-e48cc4e29289 | 10:15:40.788 | 20.313 | Reached kiln.6 and exposed a stale Slab identifier |
| [Third](third/check.json) | gpu-3d333742bf5b | 10:16:25.789 | 19.375 | Every pointer reachable, one placement wrong in the resulting board |
| [Certified](certified/check.json) | gpu-b15d75fb6cfb | 10:18:10.809 | 19.861 | All 84 turns, 299 effects and cumulative placements verified for each condition |

The first two failures came from counting non-creation edits as new objects or overlooking one creation. The old validator is retained in [the third directory](third/prepare-first.mjs.txt). Its successful execution supported pointer reachability only.

On solar.4 in the third draft, setting the shape of a freshly created node after its requested placement caused automatic positioning to move it away again. Meter ended up 960 units right of Battery and level with it. The final typed goal sets its shape first. The final offset is zero horizontally and 320 units down. The certified checker verifies individual requested changes and all earlier placements. It rechecks the saved pre-turn state and the policy input. The editor and all scored sentences were unchanged during this validation.

No model result was available during preparation. The single visitor draft removed before any replay exceeded the planned opening length. Its text and exclusion hash remain in the case directory.
