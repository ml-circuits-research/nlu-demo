# Which object did the visitor mean?

Visible development protocol fixed on 22 December 2026, before fitting or inspecting predictions. [Inputs](pairs.jsonl) · [Expected effects](goals.jsonl). No sealed data. A Codex writing agent authored the English by hand for this panel, without a sentence generator or outside sources. Never use these examples or their variants in training. Check new writers for verbatim overlap before fitting. These pairs have one author and mostly short literal names. They do not establish transfer to real users.

| Family | Pairs | Prior exchanges | Expected difference in final action |
|---|---:|---|---|
| mention | 8 | A different user mention, same node count returned | Target must switch |
| answer | 8 | User explicitly accepts either choice. An inspection returns the details of one of them. Both requests are identical across branches | Target must follow the assistant reply |
| joint | 8 | Earlier inspection request and answer both change | Target must switch |
| detour | 8 | Earlier inspection differs, followed by an identical count exchange | Target must switch |
| invariant | 8 | Earlier inspection differs. Final message names a third node explicitly | Target must stay fixed |
| selection | 8 | Earlier selection differs. The actual current focus also differs | Target must follow selection |

There are 32 history-required pairs, 8 irrelevant-history controls and 8 current-world controls. Report them separately. Within each pair the four-node scene, labels and order, current request and syntax are identical. All nodes initially use the editor defaults with no ongoing layout. The selection control is intentionally excluded from the history-required count. No node ID or current state encodes which historical branch was chosen. Each terminal goal is a single change. Connection endpoints are ordered.

## Two distinct questions

1. **Prepared history.** Can the policy resolve the final reference when the preceding exchanges have already happened? Reproduce the unscored setup as a fixture using the production executor. Use its real committed replies, parsed through soplang-nlu when the policy reads assistant history. The fixed setup operation is fixture data only. Give no credit for it. Pass only the resulting session and current reading through normal policy inference. Never send goals, branch IDs, prescribed setup calls or command text outside the normal input path.
2. **Own history.** Can the policy conduct the whole exchange? Begin with the original board. Have the same policy choose every operation, argument and stop on every visitor turn. Carry its own state and actual responses forward even when wrong. A valid setup needs the expected observable response, focus, unchanged board, no pending clarification and unchanged unrelated memory. Require this at every preceding turn as well as the final effect. Report setup completion and the final effect independently. Exclude the eight answer-only pairs from this second panel. A deterministic policy cannot choose two different initial inspections from literally identical inputs. Keep all other failures.

## Grading and checks

- Compare toolVSS and wireVSS separately for current world (1), world and prior user syntax (5), and world with both speakers in order (4). Test the original exchange policies and the planned matched refits for random versus confusable alternatives. Report each seed and paired wins and losses on the same branches and pairs. No selection on these results.
- In prepared histories require identical current state wires, current request wires, current syntax and focus except the declared selection controls. Check the policy input digests against the variation allowed by each input condition. Input 1 has no way to distinguish any history-required pair. Input 5 cannot distinguish answer-only pairs. The collapse of any other pair to identical model inputs must be reported. Retain all failures.
- Score only an invoked, successfully committed final decision with the complete intended board effect, no outstanding clarification, no unrelated profile or factual state change and at most 20 model decisions, consistent with the existing short-board panel. Record over-budget turns without interrupting the model. Use the existing full-scene scorer without editing it. A correct tool name, one correct branch, or an accepted call alone cannot pass a pair. Show the two branch counts, both-correct pairs, neither and one-correct separately. Count changes to the wrong object as failures.
- The main outcome is the count of history-required prepared pairs with both effects correct. The controls and own-history panel stay separate. Eight examples per family give a coarse diagnostic. Keep raw calls and responses, refusals, model and reader hashes, the verified preparation, job IDs and timing.

## Frozen digests

- pairs.jsonl `90b3a00e8a2609d65b99d43d9397167cef998d3365595cf28550f0a0fccb5b36`
- goals.jsonl `72298e9f6b69efe18fe8d768e0b2e8599acdc6344acf09c115e5027075f3d17f`
