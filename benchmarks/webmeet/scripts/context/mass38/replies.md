# Profile replies with the same question in three contexts

Registered before taking predictions for this comparison. Use the already inspected [Profile 31 development visitors](../../../cases/context/profile31/README.md). All 144 replies from six SOL visitors are present in each condition. Each of their 48 questions has a high, low and uninformative variant. The scorer, separately from inference, uses the 91 directional and 13 uninformative answers where both independent readers agreed with the author. Retain the other 40 in the trace. They are disputed and outside the confirmed denominators.

1. Question only. Use the original turn-zero prepared tool state, which includes the question reading in input4.
2. Exchange. Prepare the same question with that visitor's actual request for an interview and the tool's reply. This is turn one.
3. Interrupted. Take that full exchange and execute the visitor's single-node drawing fixture. Keep the real drawing change and assistant reply. Now present the same answer to the same open question.

The fixture uses the existing labels only to prepare unscored context, verified without a model in [preparation.json](../../../results/context/mass38/replies/preparation.json). The first dry check expected a turn-zero question ID after a real opening. That was incorrect. The final preparation verifies an independently executed question at the correct turn for each condition. These context changes also change the clock and amount of history. The third condition changes the board and history together.

For toolVSS and wireVSS compare the query and pairs checkpoints. Score only the final reply. Count the first committed score on the requested axis above 3 for high, below 3 for low, on all 91 supported replies. Also report missing and neutral scores separately, both correct on the 43 matched high-low pairs, any new observation on the 13 supported uninformative replies, execution failures and unintended board changes. Report each metric separately. This is a diagnostic about prepared context, not an autonomous interview or a new sealed benchmark.

Run replies.mjs prepare first, then replies.mjs MODE STAGE via pworker. It verifies the profile state, input order, reply readings and all three prefix hashes. The final model calls never receive annotations. Each output is exclusive. Run replies.py offline to reproduce the counts.
