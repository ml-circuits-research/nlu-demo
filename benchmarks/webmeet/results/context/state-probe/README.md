# Direction in the frozen policy state

[Protocol](../../../scripts/context/state-probe.md). Visible development only. Both linear fits use 402 confirmed training directions. All models and readers see the same replies within each row group. The probes never supply scores to the executor.

## wireVSS-target-copied

[Numeric features on training replies](wireVSS-target-copied/train-0.jsonl) · [Development features](wireVSS-target-copied/development-0.jsonl) · [Predictions](wireVSS-target-copied/predictions.jsonl) · [Fit](wireVSS-target-copied/fit.json)

| Panel | Reader | Right | Opposite | Neutral | Missing | Total |
|---|---|---:|---:|---:|---:|---:|
| All scheduled | Words | 336 | 204 | 0 | 0 | 540 |
| All scheduled | SOP literals | 335 | 203 | 0 | 2 | 540 |
| All scheduled | State after supplied close | 321 | 217 | 0 | 2 | 540 |
| All scheduled | Observe with axis supplied | 296 | 242 | 0 | 2 | 540 |
| All scheduled | Infer with axis supplied | 271 | 267 | 0 | 2 | 540 |
| All scheduled | Policy in conversation | 193 | 155 | 0 | 192 | 540 |
| Committed requested axis | Words | 219 | 129 | 0 | 0 | 348 |
| Committed requested axis | SOP literals | 230 | 118 | 0 | 0 | 348 |
| Committed requested axis | State after supplied close | 212 | 136 | 0 | 0 | 348 |
| Committed requested axis | Observe with axis supplied | 194 | 154 | 0 | 0 | 348 |
| Committed requested axis | Infer with axis supplied | 170 | 178 | 0 | 0 | 348 |
| Committed requested axis | Policy in conversation | 193 | 155 | 0 | 0 | 348 |
| Committed requested axis | State in conversation | 192 | 156 | 0 | 0 | 348 |

## toolVSS-target-sum

[Numeric features on training replies](toolVSS-target-sum/train-0.jsonl) · [Development features](toolVSS-target-sum/development-0.jsonl) · [Predictions](toolVSS-target-sum/predictions.jsonl) · [Fit](toolVSS-target-sum/fit.json)

| Panel | Reader | Right | Opposite | Neutral | Missing | Total |
|---|---|---:|---:|---:|---:|---:|
| All scheduled | Words | 336 | 204 | 0 | 0 | 540 |
| All scheduled | SOP literals | 335 | 203 | 0 | 2 | 540 |
| All scheduled | State after supplied close | 323 | 215 | 0 | 2 | 540 |
| All scheduled | Observe with axis supplied | 320 | 218 | 0 | 2 | 540 |
| All scheduled | Infer with axis supplied | 274 | 264 | 0 | 2 | 540 |
| All scheduled | Policy in conversation | 198 | 187 | 0 | 155 | 540 |
| Committed requested axis | Words | 236 | 149 | 0 | 0 | 385 |
| Committed requested axis | SOP literals | 239 | 146 | 0 | 0 | 385 |
| Committed requested axis | State after supplied close | 235 | 150 | 0 | 0 | 385 |
| Committed requested axis | Observe with axis supplied | 231 | 154 | 0 | 0 | 385 |
| Committed requested axis | Infer with axis supplied | 185 | 200 | 0 | 0 | 385 |
| Committed requested axis | Policy in conversation | 198 | 187 | 0 | 0 | 385 |
| Committed requested axis | State in conversation | 214 | 171 | 0 | 0 | 385 |

A supplied close and the requested axis remove decisions made in a real interview. The committed subset is selected by the policy. A linear readout does not bound what a nonlinear readout could learn. A state from a training prefix can contain cues about the annotation order.
