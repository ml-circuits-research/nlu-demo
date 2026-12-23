# first145 frozen diagnostic design

Written on 23 December, before inspecting further run artifacts for this
diagnostic. The development panel and earlier aggregate findings in
networks115, occurrence140 and the training-only bindings141 census are
already known. This is an exploratory analysis of visible examples.

## Scope

Read the complete networks115 development archive, with the original
wireVSS input4 joint93 runs, original raw traces and matching saved scores.
Compare candidates on identical input and grade packet hashes. Reject
incompatible policy settings and incomplete or mixed run archives. Report
source differences. Do not change a test, a grade, the inference code or
the original definition of success. No model, executor or parser will run.

Use all assignments as the outer denominator, including remarks, commands
without arrows, absent messages, reading failures, missing observations,
early stops and unwanted actions. Separate each assignment's number of
requested arrows (zero, one, multiple) and initial availability of endpoints
(all existing, some new, none existing). Also report each requested edge
by whether zero, one or both endpoints existed, independent of final state.
Never restrict a headline comparison to successful lookups or attempted
arrows. Missing outcomes stay unknown.

## What is observable

1. Before any tool result, record the very first proposed operation, if
   available. Separately record the first attempted draw-find in the turn,
   even when it fails or follows other calls. Distinguish a preceding arrow,
   preceding rejection, failure or earlier edit from a clean start.
2. Read the selected lookup argument verbatim. Only exact typed literal
   identifiers for unique live node labels establish a named initial choice.
   Compare that label with all requested sources and destinations. Distinguish
   source only, destination only, both roles, unrelated, duplicate labels,
   a requested name absent at the time and unidentifiable hints. Do not use
   the lookup answer to fill in the raw choice.
3. After the actual receipt, classify its status and confirmed object.
   Record changed or indirect matches, corrections, guesses, failed or
   ambiguous resolution, missing evidence and multiple results separately.
   Keep a unique confirmed name separate from evidence of what the model
   intended. Track the next recorded operation in the same part and the
   direction of two immediately consecutive lookups. Keep every other path
   explicit, including no second lookup, no following arrow and part ends.
4. Inspect the first arrow proposal of the turn and every subsequent
   proposal. Compare the two raw endpoint IDs and, where available, the
   two immediately preceding lookup results in the same part. Classify
   directed requested, both directions requested, reversed only, unrelated,
   same ID, identical names, aliases and unknown identity. Keep direct
   arrows, new nodes, retries, rejections, missing receipts and previous
   failures. Use the existing capacity117 interrupted retry definition.
   Check accepted direction from a linked new edge and its emitted view
   when available. Preserve any endpoint change. Do not promote the final
   board to evidence of an individual proposal.
5. Reconcile final directed hits, missing names, reverse edges, extra arrows,
   other unwanted changes, losses and complete turns with networks115
   scores. Preserve every requested edge and every non-attempt. Report
   matched gains and losses for the same assignments and the same ordered
   goal indices, separately for upstream traces and actual final effects.

## Attribution limits

For several requested edges the model may use any order. A first source
compatible with one of them does not establish a chosen edge, especially
when a name appears in both roles. Show the declared first edge separately
as a diagnostic, never as the only permissible order. For each goal retain
the presence or absence of direct and opposite proposals anywhere in the
turn. Several proposals can concern the same edge. Count their repetitions
separately from final board effects. Track the policy's own recorded history
within a turn. Every assignment starts anew, so cross-turn recovery is
unobservable. Explicitly report when a trace lacks the pre-action logits,
typed evidence or per-call state needed for stronger claims. Do not assign a
latent direction to a partial phrase or infer a cause from a conditional rate.
