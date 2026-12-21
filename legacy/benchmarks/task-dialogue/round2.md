# Independent selected-table dialogue panel

The second panel consists of the next 30 hash-ranked complete dialogues per domain in the pinned public development set. It contains 90 conversations and 242 original driver turns, disjoint by conversation from round one. The ordered ID checksum is `1726e8308df9eb3bae90cca52eca02e54ab353a192f30b3f77d7139fa24e963c`. The study records the cohort before evaluating further recovery methods. Run `node panel.mjs RELEASE OUTPUT 2` to regenerate it. The default round reproduces the first panel byte for byte.

Compare the frozen optional table-binding arm with a general evidence-seeking planner using the same supplied table, original utterances, tool budgets and each arm's own history. Judge correct final answers, useful partial responses and specific clarifications against the request and records. Count implausible or incorrect outputs, invented effects, inappropriate disclosures and unanswered requests. A row citation must match the active source version, row, column and literal cell. Calling a particular tool is diagnostic and awards zero points by itself. Disclose the effect of repeated boilerplate and unchanged-turn verdict variation. Require demonstrated transfer and correct scope before enabling an experiment by default.

## Transfer result

The baseline and partial-record candidate each ran all 242 original turns in Node. Both used the same table, literal cells, public binding metadata and budgets. The frozen host and toolkit revisions were `a11c5bb` and `e81bba5` for the baseline, and the local experimental revisions `0d3a951` and `0a3c223` for the candidate. Eight replies changed. The planner attempted a source inspection and filter in these eight cases. None yielded a publishable cell. Six of the changed replies remained unanswered and two retained the acceptable clarification grade. This result gives zero gains on the eight changed answers and zero supported factual answers. The experiment stays out of the default chat.

| Verdict on final text | Baseline | Candidate, raw | Candidate, sharing labels on identical visible histories |
|---|---:|---:|---:|
| Acceptable | 14 | 9 | 13 |
| Useful partial | 0 | 0 | 0 |
| Plausible wrong | 10 | 0 | 8 |
| Obviously wrong | 19 | 0 | 19 |
| Unanswered | 199 | 233 | 202 |

Both independent grading runs passed all 13 calibration batches. Even so, 34 of the 234 byte-identical final replies received different labels. In 31 cases the entire preceding visible history was identical as well. The shared-history column reuses the baseline verdict when all visible inputs match. Three remaining disagreements concerned unchanged replies with different prior conversation text. The raw totals are too sensitive to grading variation to establish a change in usefulness. The grounded outcome is decisive: no supporting record was surfaced in either arm. In separate authored Node controls the candidate found the intended public record in nine of nine positive cases and returned no cells on 15 controls. Those controls measure a narrower capability.

The runner accepts `binding` and `evidence` channels. Use the frozen candidate worktrees for the latter. Prepare the verdicts with the same judge recipe as round one. Join outcome and provenance checks with the following command.

```sh
node compare.mjs PANEL TOOLKIT BASELINE_RUN BASELINE_VERDICTS CANDIDATE_RUN CANDIDATE_VERDICTS
```
