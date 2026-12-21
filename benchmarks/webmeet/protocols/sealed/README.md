# Proposed independent evaluation

**Status**  No sealed cases have been created. The owner chooses the custodian and the unit for the requested target before any training. The public cases and the 18 December runs remain development evidence. Only the owner can approve a performance figure for the demo.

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
| Profile axes | Until the typed operations exist, report unavailable. Once enabled, require a subject, supporting evidence, direction and a separately validated label. Do not interpret author intentions as measured personality. |

The author specifies allowed follow-ups and the intended observable result before the run. For a clarification, an independent interlocutor supplies the corresponding reply. Retain the first error if the assistant asks the wrong question. Do not grant credit for a scripted answer to an unasked question. Run alternate replies from independent copies of the same state. Keep branch-level and whole-session outcomes distinct.

Naturalness is a separate review of complete transcripts by an independent judge. Keep the model identity hidden. Record unsupported claims, repeated questions, ignored answers, misleading confidence and opportunities for an appropriate follow-up. Report the judge identity, rubric and disagreements separately from execution. No composite score.

Keep private raw transcripts, hashes and adjudications with the custodian. Publish a signed or otherwise verifiable aggregate report with the split commitment, strategy, reader, weights, counts, missing capabilities, submission history and limitations. The model author cannot fix a case after seeing a result.
