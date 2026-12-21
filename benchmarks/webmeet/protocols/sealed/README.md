# Proposed independent evaluation

**Status**  The review session holds its own sealed set. The working session maintains a separate evaluation. Only aggregate counts by category return from the review session. The unit for the target remains open. The public cases and the 18 December runs remain development evidence. Only the owner can approve a performance figure for the demo.

## Owner target

On 21 December 2026 the owner raised the target to **strictly above 95% accuracy** for at least one trained toolVSS or wireVSS model. Compare unrounded counts. Require a nonempty denominator and `20 * correct > 19 * total`. Exactly 95% fails. Neither apiLLM nor MiniLM predictions qualify. This decision concerns the future independent evaluation only. It does not change historical tests, weights or reported results.

## Decide and record before fitting

The [split policy](https://github.com/ml-circuits-research/wireVM-webmeet/blob/main/models/splits.json) is the register for this decision. Pin the rubric, author and evaluator identities, operation contract, knowledge edition, readers, model selection criteria, learning-curve sizes, permitted submissions and content digest. Mark each capability as supported or unavailable from the menu and limits before seeing predictions. Include a count and the reason for every exclusion. Record any later expansion as a new edition. Never pool separate editions.

Report all of the following. Which one determines the owner's target is pending.

* Exact turns by capability, including all requested effects and no unrelated changes.
* Exact turns over all supported turns with the original category counts visible.
* Whole conversations in which every supported turn succeeded. Keep unsupported conversations separate.

Do not average percentages or combine a model's best results across readers, categories or checkpoints. Identify the single strategy, reader and weight digest for each run. Report counts alongside the fraction. Preserve both negative and positive runs.

## Keep wording independent

An independent author creates whole conversations from the documented product capabilities, without access to the training generator or example bank. Allocate each underlying scenario and its branches together. Use a private development panel for predetermined learning-curve submissions and a disjoint confirmation panel for the selected frozen model. No iterative feedback from the confirmation panel. The working session receives only aggregate counts by category.

The custodian checks for session, wording and pattern overlaps against training and development inside the isolated environment. Record the counts, provenance and any exclusions before evaluation. Never replace an example based on model performance. Treat any exposed example and its variants as development data. An LLM author of training conversations cannot judge the resulting predictions. Schedule model work through pworker.

## What to verify

Give the strategy one SOP reading and its own state at a time. No expected program, prompt repair, future message, reference state or hidden fallback is available. Log the actual model decisions, transaction result, user-visible response and state. Alternative programs that accomplish the same effect are equivalent. A failed read, an unavailable required argument in the model's own history or a rejected transaction on a supported request is a failure. Preserve the resulting state for the next turn.

| Capability | Required evidence |
|---|---|
| Personal facts | The requested subject, attribute, polarity and value match the user's statement. Distinguish speaker, other people and assistant. Apply corrections without inventing new facts. A later report must use the current claim. |
| Clarification | The model asks about a necessary missing detail, keeps the known arguments, applies the answer to the pending subject or diagram object, and closes the question. Score explicit requests to ask separately from spontaneous clarification. Include complete instructions that need no question. |
| Diagrams | Verify node identities, directed edges, labels, edit targets, properties and requested geometry in the actual world. Check that unrelated objects survive. Separate one prepared edit, two to four operations, and multi-turn sessions. |
| Knowledge | Check the requested fact, relation, direction, entity and supporting record from the pinned library. Distinguish absent facts from incorrect answers. Include freely worded questions and distinguish private memory from public knowledge. |
| Mixed turns | Require every requested effect in the same turn, including the personal information and the diagram change. Check the next turn against the resulting state. |
| Profile axes | Until the typed operations exist, report unavailable. Once enabled, count both inferred and stated scores. Only directly stated scores require a supporting span. Use a full hidden visitor profile and independent raters. Do not interpret author intentions as measured personality. |

The author specifies allowed follow-ups and the intended observable result before the run. For a clarification, an independent interlocutor supplies the corresponding reply. Retain the first error if the assistant asks the wrong question. Do not grant credit for a scripted answer to an unasked question. Run alternate replies from independent copies of the same state. Keep branch-level and whole-session outcomes distinct.

Naturalness is a separate review of complete transcripts by an independent judge. Keep the model identity hidden. Record unsupported claims, repeated questions, ignored answers, misleading confidence and opportunities for an appropriate follow-up. Report the judge identity, rubric and disagreements separately from execution. No composite score.

Keep private raw transcripts, hashes and adjudications with the custodian. Publish a signed or otherwise verifiable aggregate report with the split commitment, strategy, reader, weights, counts, missing capabilities, submission history and limitations. The model author cannot fix a case after seeing a result.


## Interview readout

For each visitor, retain the hidden reference on all 54 dimensions. Split entire visitors before any rewrites. Several independent declared raters see just the dimension definitions and one reply. Preserve their scores, abstentions, disagreement and per-axis mean separately from the hidden profile. Do not substitute the generator's intent for annotation.

Use `node scripts/axes/interview.mjs PRIVATE_EXPORT.json` in the isolated evaluator after execution. A private export contains three fields.

- `reference` maps every axis ID to a score from 1 through 5.
- `turns` holds one record per visitor reply. Each record includes the number of actual questions preceding that reply since the previous reply and the SHA-256 of the complete visible interview prefix, in `questions` and `prefixSHA256`. Compute the hash on the UTF-8 JSON array of visible question and reply strings in order.
- `strategies` maps a run ID to one snapshot per reply. Each snapshot contains its independently logged `prefixSHA256` and a `scores` object mapping only scored axes to their current numeric values. Use the ID `apiLLM` for the declared comparison reader. Keep model names, weight digests, source wires and job IDs with the original logs. The scorer checks snapshot alignment but cannot authenticate the export.

The scorer compares each profile after 1, 2, 3 and 5 replies. It counts questions, coverage, same direction, opposite direction and cases where only one score is neutral. The midpoint is 3. The mean absolute error uses scored axes only and is undefined for the empty baseline. Preserve early exits. The empty baseline is always present. A missing apiLLM control is reported as unavailable and the comparison remains incomplete. Run the declared apiLLM reader through pworker on exactly the same prefixes. Keep adaptive interviews on different paths in different panels. This readout has no composite or pass threshold. Do not send private exports to the working session.
