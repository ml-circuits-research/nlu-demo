# Select on development messages with a new sentence pattern

Run `python3 -B scripts/continuity/unseen.py NEW_DIRECTORY results/continuity/development/toolVSS results/continuity/development/wireVSS`. This consumes stored strict effect grades and verifies trace hashes, turn order, totals and solved counts. It does not replay a model or change a grade.

Use the unchanged function in wireVM-webmeet/tools/pattern-overlap.py for every message length. The common comparison set excludes any pattern present in the current verified or weak training conversations, including context. The split file records source, session, turn, context flag, subset and SHA-256 of the JSON-encoded normalized pattern. Context affects state but earns no points. All best ties within a capability are reported. Empty subsets produce no winner. Retain the seen subset for diagnosis only. These selections supersede the combined ranking for current data comparisons.

The original published policies also saw historical sources absent from this active training split. Unseen here means absent from the two candidate training arms, not a claim about all prior exposures of released weights. A new pattern can still be a trivial paraphrase. All development cases are open. The legacy profiling key in these traces measures stored facts, without any personality axes.
