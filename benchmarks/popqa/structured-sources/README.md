# Existing structured providers alongside graph evidence

A second comparison used 229 original PopQA questions whose subjects were
absent from both earlier panels. Sampling used seed 2510273, up to 15 per
relation and exclusions from the first 480 subjects. Only four unused color
subjects remained in the source, producing 229 rather than 240 questions.
Both arms used the same complete graph and native mode. The treatment added
existing factual/world providers advertising the same verified-property
effect, plus recoverable graph ambiguity.
[Sampler](../panel.py)

| Final reply | Graph alone | Shared structured providers |
| --- | ---: | ---: |
| Acceptable | 66 | 67 |
| Useful partial | 0 | 0 |
| Plausible wrong | 14 | 13 |
| Obviously wrong | 1 | 1 |
| Unanswered | 148 | 148 |
| Uncertain | 0 | 0 |
| Case-insensitive reference alias in reply | 58 | 59 |

Both arms completed with zero runtime errors and 81 cited replies. Thirty-four
final replies changed. Six changes selected an existing factual source for a
capital and produced its source label. The others changed clarification or
source-miss wording. The single graded gain replaced a noisy graph alias
with the established city name. There were no acceptable losses.
[Paired final replies](final-replies.jsonl)

The same local meaning judge graded 229 baseline replies in eight batches
and the 34 changed replies in two batches, each with three calibration
controls. Verdicts were reused for the other 195 identical replies.
The same interpretation and grading limitations as the
[graph-source experiment](../graph-source/README.md) apply. This stage
preserves alternative-provider capability and improves a few labels.
It produced one acceptable gain on this panel.

The executable contract tests additionally substitute providers while keeping
the goal fixed, reject duplicate names and unsupported qualifiers, and check
exact source citations. Factual publication metadata comes from the loaded
package manifest. The sources resolve their own records independently.
Shared names carry separate source identities. A graph-local ambiguity
remains available for clarification after the other eligible providers miss.
