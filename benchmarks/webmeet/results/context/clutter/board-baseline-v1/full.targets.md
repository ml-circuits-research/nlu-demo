# Drawing error analysis · baseline · full

Post-hoc analysis after inspecting development errors. [Original grades](full.md) · [Case IDs](full.targets.json).
Only single edits with sufficient capacity are included. Wrong object means a single change with the requested field and value on a different object, or a new directed edge with at least one wrong endpoint. Reversals are included in wrong object. Wrong value requires a single change of the intended field on the intended node. Other includes different operations, extra effects, unchanged boards and failures. No partial credit. Whole means every target name occurs unchanged as a single string literal in the SOP reading. Multiple literals can still represent a full name. The syntax and operation breakdowns overlap.

| Model | Board | Subset | Cases | Exact | Wrong object | Reversals | Wrong value | Other |
|---|---|---|---:|---:|---:|---:|---:|---:|
| toolVSS-sum | 1000-early | all | 250 | 0 | 0 | 0 | 0 | 250 |
| toolVSS-sum | 1000-late | all | 250 | 0 | 0 | 0 | 0 | 250 |
| toolVSS-sum | 1000-middle | all | 250 | 0 | 0 | 0 | 0 | 250 |
| toolVSS-sum | 256-early | all | 250 | 0 | 0 | 0 | 0 | 250 |
| toolVSS-sum | 256-late | all | 250 | 0 | 0 | 0 | 0 | 250 |
| toolVSS-sum | 256-middle | all | 250 | 0 | 0 | 0 | 0 | 250 |
| toolVSS-sum | 4000-early | all | 250 | 0 | 0 | 0 | 0 | 250 |
| toolVSS-sum | 4000-late | all | 250 | 0 | 0 | 0 | 0 | 250 |
| toolVSS-sum | 4000-middle | all | 250 | 0 | 0 | 0 | 0 | 250 |
| toolVSS-sum | short | all | 250 | 12 | 91 | 1 | 2 | 145 |
| toolVSS-sum | short | colour | 50 | 3 | 29 | 0 | 0 | 18 |
| toolVSS-sum | short | connect | 50 | 1 | 24 | 1 | 0 | 25 |
| toolVSS-sum | short | other syntax | 121 | 7 | 39 | 0 | 2 | 73 |
| toolVSS-sum | short | rename | 50 | 0 | 9 | 0 | 2 | 39 |
| toolVSS-sum | short | scale | 50 | 7 | 16 | 0 | 0 | 27 |
| toolVSS-sum | short | shape | 50 | 1 | 13 | 0 | 0 | 36 |
| toolVSS-sum | short | whole | 129 | 5 | 52 | 1 | 0 | 72 |
| wireVSS-copied | 1000-early | all | 250 | 4 | 111 | 0 | 0 | 135 |
| wireVSS-copied | 1000-late | all | 250 | 0 | 115 | 0 | 0 | 135 |
| wireVSS-copied | 1000-middle | all | 250 | 0 | 115 | 0 | 0 | 135 |
| wireVSS-copied | 256-early | all | 250 | 6 | 116 | 0 | 1 | 127 |
| wireVSS-copied | 256-late | all | 250 | 1 | 118 | 0 | 1 | 130 |
| wireVSS-copied | 256-middle | all | 250 | 1 | 118 | 0 | 1 | 130 |
| wireVSS-copied | 4000-early | all | 250 | 5 | 111 | 0 | 0 | 134 |
| wireVSS-copied | 4000-late | all | 250 | 0 | 116 | 0 | 0 | 134 |
| wireVSS-copied | 4000-middle | all | 250 | 0 | 116 | 0 | 0 | 134 |
| wireVSS-copied | short | all | 250 | 21 | 117 | 1 | 0 | 112 |
| wireVSS-copied | short | colour | 50 | 6 | 35 | 0 | 0 | 9 |
| wireVSS-copied | short | connect | 50 | 1 | 34 | 1 | 0 | 15 |
| wireVSS-copied | short | other syntax | 121 | 8 | 58 | 0 | 0 | 55 |
| wireVSS-copied | short | rename | 50 | 4 | 12 | 0 | 0 | 34 |
| wireVSS-copied | short | scale | 50 | 3 | 24 | 0 | 0 | 23 |
| wireVSS-copied | short | shape | 50 | 7 | 12 | 0 | 0 | 31 |
| wireVSS-copied | short | whole | 129 | 13 | 59 | 1 | 0 | 57 |
| wireVSS-relative | 1000-early | all | 250 | 3 | 113 | 0 | 1 | 133 |
| wireVSS-relative | 1000-late | all | 250 | 0 | 116 | 0 | 0 | 134 |
| wireVSS-relative | 1000-middle | all | 250 | 0 | 116 | 0 | 0 | 134 |
| wireVSS-relative | 256-early | all | 250 | 7 | 110 | 0 | 1 | 132 |
| wireVSS-relative | 256-late | all | 250 | 1 | 117 | 0 | 1 | 131 |
| wireVSS-relative | 256-middle | all | 250 | 1 | 117 | 0 | 1 | 131 |
| wireVSS-relative | 4000-early | all | 250 | 4 | 112 | 0 | 1 | 133 |
| wireVSS-relative | 4000-late | all | 250 | 0 | 116 | 0 | 0 | 134 |
| wireVSS-relative | 4000-middle | all | 250 | 0 | 116 | 0 | 0 | 134 |
| wireVSS-relative | short | all | 250 | 21 | 116 | 1 | 1 | 112 |
| wireVSS-relative | short | colour | 50 | 6 | 35 | 0 | 0 | 9 |
| wireVSS-relative | short | connect | 50 | 1 | 32 | 1 | 0 | 17 |
| wireVSS-relative | short | other syntax | 121 | 8 | 56 | 0 | 1 | 56 |
| wireVSS-relative | short | rename | 50 | 4 | 11 | 0 | 0 | 35 |
| wireVSS-relative | short | scale | 50 | 3 | 26 | 0 | 1 | 20 |
| wireVSS-relative | short | shape | 50 | 7 | 12 | 0 | 0 | 31 |
| wireVSS-relative | short | whole | 129 | 13 | 60 | 1 | 0 | 56 |
| wireVSS-split | 1000-early | all | 250 | 0 | 114 | 0 | 1 | 135 |
| wireVSS-split | 1000-late | all | 250 | 0 | 114 | 0 | 1 | 135 |
| wireVSS-split | 1000-middle | all | 250 | 0 | 114 | 0 | 1 | 135 |
| wireVSS-split | 256-early | all | 250 | 1 | 114 | 0 | 1 | 134 |
| wireVSS-split | 256-late | all | 250 | 1 | 114 | 0 | 1 | 134 |
| wireVSS-split | 256-middle | all | 250 | 1 | 114 | 0 | 1 | 134 |
| wireVSS-split | 4000-early | all | 250 | 0 | 110 | 0 | 0 | 140 |
| wireVSS-split | 4000-late | all | 250 | 0 | 110 | 0 | 0 | 140 |
| wireVSS-split | 4000-middle | all | 250 | 0 | 110 | 0 | 0 | 140 |
| wireVSS-split | short | all | 250 | 22 | 118 | 0 | 0 | 110 |
| wireVSS-split | short | colour | 50 | 7 | 39 | 0 | 0 | 4 |
| wireVSS-split | short | connect | 50 | 3 | 27 | 0 | 0 | 20 |
| wireVSS-split | short | other syntax | 121 | 12 | 54 | 0 | 0 | 55 |
| wireVSS-split | short | rename | 50 | 2 | 12 | 0 | 0 | 36 |
| wireVSS-split | short | scale | 50 | 4 | 27 | 0 | 0 | 19 |
| wireVSS-split | short | shape | 50 | 6 | 13 | 0 | 0 | 31 |
| wireVSS-split | short | whole | 129 | 10 | 64 | 0 | 0 | 55 |
