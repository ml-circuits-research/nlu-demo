# Drawing error analysis · baseline · half

Post-hoc analysis after inspecting development errors. [Original grades](half.md) · [Case IDs](half.targets.json).
Only single edits with sufficient capacity are included. Wrong object means a single change with the requested field and value on a different object, or a new directed edge with at least one wrong endpoint. Reversals are included in wrong object. Wrong value requires a single change of the intended field on the intended node. Other includes different operations, extra effects, unchanged boards and failures. No partial credit. Whole means every target name occurs unchanged as a single string literal in the SOP reading. Multiple literals can still represent a full name. The syntax and operation breakdowns overlap.

| Model | Board | Subset | Cases | Exact | Wrong object | Reversals | Wrong value | Other |
|---|---|---|---:|---:|---:|---:|---:|---:|
| toolVSS-sum | 1000-early | all | 130 | 0 | 0 | 0 | 0 | 130 |
| toolVSS-sum | 1000-late | all | 130 | 0 | 0 | 0 | 0 | 130 |
| toolVSS-sum | 1000-middle | all | 130 | 0 | 0 | 0 | 0 | 130 |
| toolVSS-sum | 256-early | all | 130 | 0 | 0 | 0 | 0 | 130 |
| toolVSS-sum | 256-late | all | 130 | 0 | 0 | 0 | 0 | 130 |
| toolVSS-sum | 256-middle | all | 130 | 0 | 0 | 0 | 0 | 130 |
| toolVSS-sum | 4000-early | all | 130 | 0 | 0 | 0 | 0 | 130 |
| toolVSS-sum | 4000-late | all | 130 | 0 | 0 | 0 | 0 | 130 |
| toolVSS-sum | 4000-middle | all | 130 | 0 | 0 | 0 | 0 | 130 |
| toolVSS-sum | short | all | 130 | 8 | 52 | 0 | 0 | 70 |
| toolVSS-sum | short | colour | 26 | 2 | 20 | 0 | 0 | 4 |
| toolVSS-sum | short | connect | 26 | 0 | 14 | 0 | 0 | 12 |
| toolVSS-sum | short | other syntax | 65 | 5 | 25 | 0 | 0 | 35 |
| toolVSS-sum | short | rename | 26 | 0 | 6 | 0 | 0 | 20 |
| toolVSS-sum | short | scale | 26 | 5 | 7 | 0 | 0 | 14 |
| toolVSS-sum | short | shape | 26 | 1 | 5 | 0 | 0 | 20 |
| toolVSS-sum | short | whole | 65 | 3 | 27 | 0 | 0 | 35 |
| wireVSS-copied | 1000-early | all | 130 | 4 | 57 | 0 | 0 | 69 |
| wireVSS-copied | 1000-late | all | 130 | 0 | 61 | 0 | 0 | 69 |
| wireVSS-copied | 1000-middle | all | 130 | 0 | 61 | 0 | 0 | 69 |
| wireVSS-copied | 256-early | all | 130 | 4 | 62 | 0 | 1 | 63 |
| wireVSS-copied | 256-late | all | 130 | 0 | 63 | 0 | 0 | 67 |
| wireVSS-copied | 256-middle | all | 130 | 0 | 63 | 0 | 0 | 67 |
| wireVSS-copied | 4000-early | all | 130 | 5 | 56 | 0 | 0 | 69 |
| wireVSS-copied | 4000-late | all | 130 | 0 | 61 | 0 | 0 | 69 |
| wireVSS-copied | 4000-middle | all | 130 | 0 | 61 | 0 | 0 | 69 |
| wireVSS-copied | short | all | 130 | 11 | 62 | 1 | 0 | 57 |
| wireVSS-copied | short | colour | 26 | 2 | 19 | 0 | 0 | 5 |
| wireVSS-copied | short | connect | 26 | 1 | 19 | 1 | 0 | 6 |
| wireVSS-copied | short | other syntax | 65 | 2 | 35 | 0 | 0 | 28 |
| wireVSS-copied | short | rename | 26 | 1 | 6 | 0 | 0 | 19 |
| wireVSS-copied | short | scale | 26 | 3 | 11 | 0 | 0 | 12 |
| wireVSS-copied | short | shape | 26 | 4 | 7 | 0 | 0 | 15 |
| wireVSS-copied | short | whole | 65 | 9 | 27 | 1 | 0 | 29 |
| wireVSS-relative | 1000-early | all | 130 | 3 | 59 | 0 | 1 | 67 |
| wireVSS-relative | 1000-late | all | 130 | 0 | 62 | 0 | 0 | 68 |
| wireVSS-relative | 1000-middle | all | 130 | 0 | 62 | 0 | 0 | 68 |
| wireVSS-relative | 256-early | all | 130 | 5 | 57 | 0 | 1 | 67 |
| wireVSS-relative | 256-late | all | 130 | 0 | 62 | 0 | 0 | 68 |
| wireVSS-relative | 256-middle | all | 130 | 0 | 62 | 0 | 0 | 68 |
| wireVSS-relative | 4000-early | all | 130 | 4 | 60 | 0 | 1 | 65 |
| wireVSS-relative | 4000-late | all | 130 | 0 | 64 | 0 | 0 | 66 |
| wireVSS-relative | 4000-middle | all | 130 | 0 | 64 | 0 | 0 | 66 |
| wireVSS-relative | short | all | 130 | 11 | 61 | 1 | 0 | 58 |
| wireVSS-relative | short | colour | 26 | 2 | 19 | 0 | 0 | 5 |
| wireVSS-relative | short | connect | 26 | 1 | 18 | 1 | 0 | 7 |
| wireVSS-relative | short | other syntax | 65 | 2 | 34 | 0 | 0 | 29 |
| wireVSS-relative | short | rename | 26 | 1 | 5 | 0 | 0 | 20 |
| wireVSS-relative | short | scale | 26 | 3 | 12 | 0 | 0 | 11 |
| wireVSS-relative | short | shape | 26 | 4 | 7 | 0 | 0 | 15 |
| wireVSS-relative | short | whole | 65 | 9 | 27 | 1 | 0 | 29 |
| wireVSS-split | 1000-early | all | 130 | 0 | 63 | 0 | 0 | 67 |
| wireVSS-split | 1000-late | all | 130 | 0 | 63 | 0 | 0 | 67 |
| wireVSS-split | 1000-middle | all | 130 | 0 | 63 | 0 | 0 | 67 |
| wireVSS-split | 256-early | all | 130 | 1 | 60 | 0 | 0 | 69 |
| wireVSS-split | 256-late | all | 130 | 1 | 60 | 0 | 0 | 69 |
| wireVSS-split | 256-middle | all | 130 | 1 | 60 | 0 | 0 | 69 |
| wireVSS-split | 4000-early | all | 130 | 0 | 60 | 0 | 0 | 70 |
| wireVSS-split | 4000-late | all | 130 | 0 | 60 | 0 | 0 | 70 |
| wireVSS-split | 4000-middle | all | 130 | 0 | 60 | 0 | 0 | 70 |
| wireVSS-split | short | all | 130 | 9 | 66 | 0 | 0 | 55 |
| wireVSS-split | short | colour | 26 | 3 | 22 | 0 | 0 | 1 |
| wireVSS-split | short | connect | 26 | 0 | 16 | 0 | 0 | 10 |
| wireVSS-split | short | other syntax | 65 | 3 | 35 | 0 | 0 | 27 |
| wireVSS-split | short | rename | 26 | 1 | 6 | 0 | 0 | 19 |
| wireVSS-split | short | scale | 26 | 3 | 13 | 0 | 0 | 10 |
| wireVSS-split | short | shape | 26 | 2 | 9 | 0 | 0 | 15 |
| wireVSS-split | short | whole | 65 | 6 | 31 | 0 | 0 | 28 |
