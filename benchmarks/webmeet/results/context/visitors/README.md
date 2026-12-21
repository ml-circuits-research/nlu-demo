# Development interviews and matched direction estimates

108 fictional visitors with five scheduled replies each. The reader and question schedule are shared. These are visible data. Only the first two toolVSS arms were in the [initial registration](preregistration.md). All further comparisons and intervals here are exploratory. Each cell for a prefix gives correct directions over attempts on the intended axis, accumulated across visitors. Coverage counts all 540 scheduled replies, including blocked replies. The comparator always picks the more frequent training direction for that axis and is scored on exactly the same replies.

| Policy | After 1 | After 2 | After 3 | After 5 | Coverage | Majority after 5 | No estimate | Blocked | Extra | Job |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| [wireVSS-full](wireVSS-full.jsonl) | 48/91 | 91/172 | 127/241 | 184/359 | 359/540 | 189/359 | 144 | 37 | 11 | gpu-8ba0ffac8f4e |
| [wireVSS-state](wireVSS-state.jsonl) | 43/78 | 63/124 | 90/171 | 138/277 | 277/540 | 153/277 | 252 | 11 | 28 | gpu-22c994aa6dd8 |
| [wireVSS-adjacent](wireVSS-adjacent.jsonl) | 54/91 | 98/175 | 135/245 | 205/381 | 381/540 | 193/381 | 133 | 26 | 12 | gpu-38ce46799420 |
| [wireVSS-lexical](wireVSS-lexical.jsonl) | 54/98 | 94/183 | 145/269 | 225/422 | 422/540 | 213/422 | 93 | 25 | 11 | gpu-2b4f187702a4 |
| [wireVSS-withoutKinds](wireVSS-withoutKinds.jsonl) | 39/79 | 64/129 | 90/168 | 127/232 | 232/540 | 122/232 | 286 | 22 | 28 | gpu-4031f9c547c0 |
| [toolVSS-full](toolVSS-full.jsonl) | 2/2 | 5/6 | 6/7 | 6/7 | 7/540 | 4/7 | 515 | 18 | 1 | gpu-364f2c1206a8 |
| [toolVSS-state](toolVSS-state.jsonl) | 0/2 | 3/9 | 3/9 | 3/11 | 11/540 | 5/11 | 515 | 14 | 3 | gpu-364f2c1206a8 |
| [toolVSS-adjacent](toolVSS-adjacent.jsonl) | 2/3 | 4/7 | 5/8 | 6/9 | 9/540 | 5/9 | 513 | 18 | 1 | gpu-0b99b837bf9a |
| [toolVSS-lexical](toolVSS-lexical.jsonl) | 2/2 | 4/6 | 5/7 | 5/7 | 7/540 | 5/7 | 515 | 18 | 0 | gpu-c593a4478dee |
| [toolVSS-withoutKinds](toolVSS-withoutKinds.jsonl) | 5/9 | 11/18 | 12/19 | 15/22 | 22/540 | 15/22 | 508 | 10 | 5 | gpu-b009525f1a91 |

## Direction accuracy above the matched majority, percentage points

Paired percentile intervals resample 108 whole visitors with replacement, 10,000 draws with seed 731. Report the 2.5th to 97.5th percentiles of the valid draws. Empty draws have no estimates. These intervals omit variation across training seeds, model selection and author styles. They do not establish performance on a sealed set.

| Policy | Difference | Interval | Empty draws |
|---|---:|---:|---:|
| wireVSS-full | -1.39 | -9.57 to +6.85 | 0 |
| wireVSS-state | -5.42 | -12.98 to +2.25 | 0 |
| wireVSS-adjacent | +3.15 | -2.80 to +8.75 | 0 |
| wireVSS-lexical | +2.84 | -4.49 to +10.17 | 0 |
| wireVSS-withoutKinds | +2.16 | -4.89 to +9.00 | 0 |
| toolVSS-full | +28.57 | +0.00 to +66.67 | 11 |
| toolVSS-state | -18.18 | -62.50 to +27.27 | 0 |
| toolVSS-adjacent | +11.11 | -28.57 to +50.00 | 0 |
| toolVSS-lexical | +0.00 | -50.00 to +50.00 | 21 |
| toolVSS-withoutKinds | +0.00 | -30.00 to +27.78 | 0 |

Every summary JSON contains separate active profile snapshots, reader failures, missing follow-ups, input lengths, archive hashes and committed calls. A follow-up is supplied by the real question tool after the model asks. The topic schedule is controlled, so results do not measure free selection of the next question.
