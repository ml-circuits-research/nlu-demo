# Paired short replies

Each of the [16 development replies](../../../cases/context/questions.jsonl) occurs after two distinct real questions, in fresh sessions. Each decision sees the active question record. This tests whether the question changes the answer appropriately. It cannot isolate use of syntax from the typed axis. rVSS gpu-d079834cdd6d, wireVSS gpu-57c1b437665f and toolVSS gpu-303527cdce85.

| Policy | Axis / 32 | Correct / 32 | Both correct / 16 | Failures |
|---|---:|---:|---:|---:|
| [wireVSS-full](wireVSS-full.json) | 7 | 3 | 1 | 11 |
| [wireVSS-state](wireVSS-state.json) | 4 | 3 | 1 | 6 |
| [wireVSS-adjacent](wireVSS-adjacent.json) | 15 | 11 | 3 | 7 |
| [wireVSS-lexical](wireVSS-lexical.json) | 8 | 5 | 1 | 8 |
| [wireVSS-withoutKinds](wireVSS-withoutKinds.json) | 5 | 4 | 1 | 12 |
| [toolVSS-full](toolVSS-full.json) | 3 | 1 | 0 | 13 |
| [toolVSS-state](toolVSS-state.json) | 0 | 0 | 0 | 14 |
| [toolVSS-adjacent](toolVSS-adjacent.json) | 3 | 1 | 0 | 13 |
| [toolVSS-lexical](toolVSS-lexical.json) | 2 | 0 | 0 | 12 |
| [toolVSS-withoutKinds](toolVSS-withoutKinds.json) | 0 | 0 | 0 | 10 |
