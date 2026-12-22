# Inspection and editing results

[Paired histories](README.md) · [First-turn failures](inspections.md) · [Individual board edits](boards.md) · [Protocol](../../../scripts/context/references33/)

All policies receive the current world, visitor requests and committed replies in order. Full teaches the previous inspection and the edit. Follow teaches the same final edit twice. Random uses a uniform conflicting object to train the argument projection. Contrast uses the model's highest-scoring conflicting object.

The rows below rank projected candidates by mean prepared pairs, the original primary outcome. Counts are averages over seeds 731, 732 and 733, rounded to two decimals. The panels use the same cases for each seed. A pair passes only when both branches succeed. No score combines these tests.

| Rank | Policy | Allocation | Projection | Prepared /32 | Own /24 | Fresh board /300 |
|---:|---|---|---|---:|---:|---:|
| 1 | wireVSS | full | contrast | 18.67 | 7.67 | 112.67 |
| 2 | wireVSS | full | random | 18.00 | 8.00 | 112.33 |
| 3 | wireVSS | follow | contrast | 17.67 | 2.67 | 118.00 |
| 4 | toolVSS | follow | random | 17.33 | 2.00 | 74.33 |
| 5 | toolVSS | follow | contrast | 16.67 | 2.00 | 77.67 |
| 6 | toolVSS | full | contrast | 16.00 | 6.33 | 70.67 |
| 7 | toolVSS | full | random | 15.33 | 6.67 | 71.67 |
| 8 | wireVSS | follow | random | 14.67 | 2.00 | 112.67 |

The difference between the first two rows is small. The second row finishes eight of 24 own-history pairs at every seed. The third row leads on independent board edits but struggles to complete the preceding inspection. Training both turns helped the conversation, and the argument projection produced a larger gain on prepared histories. These are development cases whose earlier outcomes informed the intervention.

The first row returns the correct inspection on 37, 37 and 40 of 48 branches. It changes the board without being asked on two, one and one of those branches. In all three fits it enlarges Gym when asked to look up its size and colour. It also fails all 50 paired edits on fresh boards in every seed. The numbers do not support deployment.
