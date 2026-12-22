# Drawing error analysis · fit · full

Post-hoc analysis after inspecting development errors. [Original grades](full.md) · [Case IDs](full.targets.json).
Only single edits with sufficient capacity are included. Wrong object means a single change with the requested field and value on a different object, or a new directed edge with at least one wrong endpoint. Reversals are included in wrong object. Wrong value requires a single change of the intended field on the intended node. Other includes different operations, extra effects, unchanged boards and failures. No partial credit. Whole means every target name occurs unchanged as a single string literal in the SOP reading. Multiple literals can still represent a full name. The syntax and operation breakdowns overlap.

| Model | Board | Subset | Cases | Exact | Wrong object | Reversals | Wrong value | Other |
|---|---|---|---:|---:|---:|---:|---:|---:|
| toolVSS-sum | 1000-early | all | 250 | 2 | 135 | 0 | 0 | 113 |
| toolVSS-sum | 1000-late | all | 250 | 2 | 135 | 0 | 0 | 113 |
| toolVSS-sum | 1000-middle | all | 250 | 2 | 135 | 0 | 0 | 113 |
| toolVSS-sum | 256-early | all | 250 | 3 | 138 | 0 | 0 | 109 |
| toolVSS-sum | 256-late | all | 250 | 3 | 138 | 0 | 0 | 109 |
| toolVSS-sum | 256-middle | all | 250 | 3 | 138 | 0 | 0 | 109 |
| toolVSS-sum | 4000-early | all | 250 | 2 | 115 | 0 | 0 | 133 |
| toolVSS-sum | 4000-late | all | 250 | 2 | 115 | 0 | 0 | 133 |
| toolVSS-sum | 4000-middle | all | 250 | 2 | 115 | 0 | 0 | 133 |
| toolVSS-sum | short | all | 250 | 18 | 116 | 1 | 2 | 114 |
| toolVSS-sum | short | colour | 50 | 8 | 28 | 0 | 0 | 14 |
| toolVSS-sum | short | connect | 50 | 1 | 17 | 1 | 0 | 32 |
| toolVSS-sum | short | other syntax | 121 | 9 | 55 | 0 | 0 | 57 |
| toolVSS-sum | short | rename | 50 | 1 | 7 | 0 | 0 | 42 |
| toolVSS-sum | short | scale | 50 | 6 | 29 | 0 | 2 | 13 |
| toolVSS-sum | short | shape | 50 | 2 | 35 | 0 | 0 | 13 |
| toolVSS-sum | short | whole | 129 | 9 | 61 | 1 | 2 | 57 |
| wireVSS-copied | 1000-early | all | 250 | 4 | 160 | 0 | 1 | 85 |
| wireVSS-copied | 1000-late | all | 250 | 4 | 160 | 0 | 1 | 85 |
| wireVSS-copied | 1000-middle | all | 250 | 4 | 160 | 0 | 1 | 85 |
| wireVSS-copied | 256-early | all | 250 | 6 | 152 | 0 | 1 | 91 |
| wireVSS-copied | 256-late | all | 250 | 6 | 155 | 0 | 1 | 88 |
| wireVSS-copied | 256-middle | all | 250 | 6 | 152 | 0 | 1 | 91 |
| wireVSS-copied | 4000-early | all | 250 | 3 | 158 | 0 | 1 | 88 |
| wireVSS-copied | 4000-late | all | 250 | 3 | 158 | 0 | 1 | 88 |
| wireVSS-copied | 4000-middle | all | 250 | 2 | 159 | 0 | 1 | 88 |
| wireVSS-copied | short | all | 250 | 37 | 119 | 1 | 3 | 91 |
| wireVSS-copied | short | colour | 50 | 9 | 29 | 0 | 0 | 12 |
| wireVSS-copied | short | connect | 50 | 3 | 26 | 1 | 0 | 21 |
| wireVSS-copied | short | other syntax | 121 | 7 | 67 | 1 | 1 | 46 |
| wireVSS-copied | short | rename | 50 | 6 | 14 | 0 | 1 | 29 |
| wireVSS-copied | short | scale | 50 | 12 | 19 | 0 | 2 | 17 |
| wireVSS-copied | short | shape | 50 | 7 | 31 | 0 | 0 | 12 |
| wireVSS-copied | short | whole | 129 | 30 | 52 | 0 | 2 | 45 |
| wireVSS-relative | 1000-early | all | 250 | 4 | 151 | 0 | 2 | 93 |
| wireVSS-relative | 1000-late | all | 250 | 3 | 152 | 0 | 2 | 93 |
| wireVSS-relative | 1000-middle | all | 250 | 3 | 152 | 0 | 2 | 93 |
| wireVSS-relative | 256-early | all | 250 | 6 | 147 | 0 | 2 | 95 |
| wireVSS-relative | 256-late | all | 250 | 6 | 146 | 0 | 2 | 96 |
| wireVSS-relative | 256-middle | all | 250 | 7 | 145 | 0 | 2 | 96 |
| wireVSS-relative | 4000-early | all | 250 | 2 | 155 | 0 | 2 | 91 |
| wireVSS-relative | 4000-late | all | 250 | 1 | 156 | 0 | 2 | 91 |
| wireVSS-relative | 4000-middle | all | 250 | 1 | 156 | 0 | 2 | 91 |
| wireVSS-relative | short | all | 250 | 42 | 103 | 1 | 3 | 102 |
| wireVSS-relative | short | colour | 50 | 9 | 33 | 0 | 0 | 8 |
| wireVSS-relative | short | connect | 50 | 7 | 20 | 1 | 0 | 23 |
| wireVSS-relative | short | other syntax | 121 | 6 | 59 | 1 | 0 | 56 |
| wireVSS-relative | short | rename | 50 | 4 | 6 | 0 | 0 | 40 |
| wireVSS-relative | short | scale | 50 | 11 | 22 | 0 | 3 | 14 |
| wireVSS-relative | short | shape | 50 | 11 | 22 | 0 | 0 | 17 |
| wireVSS-relative | short | whole | 129 | 36 | 44 | 0 | 3 | 46 |
| wireVSS-split | 1000-early | all | 250 | 5 | 138 | 0 | 0 | 107 |
| wireVSS-split | 1000-late | all | 250 | 5 | 138 | 0 | 0 | 107 |
| wireVSS-split | 1000-middle | all | 250 | 5 | 138 | 0 | 0 | 107 |
| wireVSS-split | 256-early | all | 250 | 8 | 136 | 0 | 0 | 106 |
| wireVSS-split | 256-late | all | 250 | 8 | 136 | 0 | 0 | 106 |
| wireVSS-split | 256-middle | all | 250 | 8 | 136 | 0 | 0 | 106 |
| wireVSS-split | 4000-early | all | 250 | 5 | 140 | 0 | 0 | 105 |
| wireVSS-split | 4000-late | all | 250 | 5 | 140 | 0 | 0 | 105 |
| wireVSS-split | 4000-middle | all | 250 | 5 | 140 | 0 | 0 | 105 |
| wireVSS-split | short | all | 250 | 36 | 105 | 2 | 1 | 108 |
| wireVSS-split | short | colour | 50 | 10 | 26 | 0 | 0 | 14 |
| wireVSS-split | short | connect | 50 | 7 | 21 | 2 | 0 | 22 |
| wireVSS-split | short | other syntax | 121 | 8 | 60 | 1 | 0 | 53 |
| wireVSS-split | short | rename | 50 | 1 | 11 | 0 | 0 | 38 |
| wireVSS-split | short | scale | 50 | 12 | 23 | 0 | 1 | 14 |
| wireVSS-split | short | shape | 50 | 6 | 24 | 0 | 0 | 20 |
| wireVSS-split | short | whole | 129 | 28 | 45 | 1 | 1 | 55 |
