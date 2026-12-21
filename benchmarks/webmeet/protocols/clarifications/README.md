# Does the answer change the outcome?

This is an open development probe written by the working session. Exclude these cases and variations from training and from any sealed result. No model has access to the rubric. The paired continuations are deliberately small. Both are required to rule out a single lucky guess.

Each branch starts fresh. Only the reader gets text. Each model gets the top SOP reading and its own previous state. Replay with an access-trapping extra argument to check that raw text is unnecessary. Require identical calls, errors, responses and state. Save the exact readings and model IDs. A reader failure counts as an unsuccessful branch. No repairing, providing intermediate state, retrying for a better result or skipping a failed branch.

- For a fact, require a real question with the right open field and subject, no premature assertion, then a single positive claim on that subject with the supplied value, no remaining open question, then a known finding and answer with the same value. Require the fact to survive the read. The detour also requires a single Garage node while retaining the question. Implicit prompts leave one missing field and probe initiative. A plausible reply with no pending question gets no credit for that specific behavior.
- For a diagram, require a real question with the right anchor and missing end, then exactly the requested directed edge, preserving all original nodes. No residual pending link. Both continuations must work for a paired success.
- Score each branch to its end. Report explicit, implicit, detour and drawing separately. The scripts send the answer even after an incorrect question to retain a diagnostic trace. These later turns cannot rescue the grade. Compare the two orderings of the same initial board.
- These examples test use of a clarification. They cannot estimate how often asking is appropriate or how well the model estimates personality.

From nlu-demo/benchmarks/webmeet schedule `node scripts/clarifications/run.mjs "$out"` through pworker with the four project repositories and a fresh output directory. Use `node scripts/clarifications/grade.mjs "$out"` for offline grading. No hosted API, spelling correction or browser server is needed.
