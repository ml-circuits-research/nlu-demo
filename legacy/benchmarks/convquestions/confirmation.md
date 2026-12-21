# Catalog planning on unseen public conversations

The test panel contains 40 five-turn conversations, eight per domain. The
deterministic selection excludes seed IDs, normalized seed labels and whole
answer chains used in the earlier development review, as well as repeats within
this panel. Each arm received original English questions and only its own
previous replies. Seed entities, rewrites and reference answers were withheld.
The public leaderboard reports MRR and P@1 on follow-ups for ranked entity
predictions. The following results grade final English replies. Some opening
questions give little context when the seed entity is withheld.
[Dataset and official metrics](https://convex.mpi-inf.mpg.de/)

| Outcome | Node default | Native catalog candidate | GPT-2 XL Q8_0 |
| --- | ---: | ---: | ---: |
| Acceptable | 26 | 24 | 65 |
| Useful partial | 1 | 1 | 2 |
| Plausible wrong | 23 | 22 | 98 |
| Obviously wrong | 2 | 2 | 18 |
| Unanswered | 148 | 151 | 17 |
| Uncertain | 0 | 0 | 0 |
| Acceptable on the 160 follow-ups | 14 | 12 | 53 |
| Normalized exact reference match on the 160 follow-ups | 10 | 9 | 30 |

The two symbolic arms used demo `cecf2ab`, toolkit `dcf59fb` and identical
local data. The native arm enabled contract-based named and focused catalog
goals. Both finished all 200 turns without an execution exception. The default
reproduced all 200 visible answers and citation lists of the frozen baseline.
GPT-2 XL used greedy Q/A decoding with its own history and a 48-token cap.
The baseline and GPT-2 were each scored in seven batches with the shared
dialogue judge. All three controls passed in each batch. The rubric admits
equivalent answers and supported partial information. Its labels are estimates.
[Generation and judging protocol](README.md)

The candidate changed four final answers, three citation lists and eight
turns when preceding visible replies are included. Review reused verdicts only
on identical answer histories and inspected the eight affected turns against
their references and own dialogue. Two correct dates became generic requests
for more detail. One incorrect occupation and one existing source limitation
also became generic requests. The remaining four final answers kept their
original verdicts. In each lost date answer the new catalog tool exhausted its
own lookup. The default independently found the right date in a passage. Keep
the candidate opt-in while the contract-based planner gains alternative
providers for the same subject, property and scope.

In a subsequent 200-turn replay the indexed reader and passage verifier
advertised a shared typed property goal. After all four local misses the
planner selected a passage search and a span proposal. Three proposals
reached verification. On both lost date answers the proposal contained the
correct date, but the proof did not establish the subject and field under
the declared criteria. The third rejected proposal referred to the wrong
person. The fourth search did not produce a sufficiently confident span.
The revised candidate still scored 24 acceptable turns and one partial.
Among the six turns handled by the experimental catalog route itself, one
was acceptable, one was partial and four were unanswered. The other 194
turns used the wider chat integration. The source build at `7bf3f2d`
matches the replayed toolkit at `0bf928f` in its executable source.

## Priorities from the full sample

Of 148 unanswered default turns, 85 executed no tool and 63 made calls but
returned no citation. Of its 52 cited replies, 26 were acceptable, one was
partial and 25 were wrong. Source presence alone gave weak assurance that the
evidence addressed the intended referent and property.

An offline diagnostic searched local encyclopedia leads by exact normalized
title using the benchmark's seed or a previous reference entity. In 53 of the
148 unanswered turns the lead contained the nonbinary reference text. This
counts textual overlap and uses oracle identities. It estimates neither how
many are answerable nor how many the planner should accept. In 32 of those
53 cases the article title had appeared literally in a user question by that
turn. Six had previously cited the title. These sets may overlap. Preserving
user-mentioned candidates separately from verified source identities deserves
a transfer test across more than one source type.

## Reproduction

Use the authors' development and test archives. Create the original development
panel with `panel.py sample` as documented in the [development review](README.md).
Run the following commands from the demo root with the toolkit beside it.

```sh
python3 benchmarks/convquestions/confirmation.py DEV_ZIP TEST_ZIP DEV_PANEL/input.json OUT
node benchmarks/receipt-continuation/run.mjs OUT/input.json . ../goal-to-tool OUT/default.json 3 tolerant default
node benchmarks/receipt-continuation/run.mjs OUT/input.json . ../goal-to-tool OUT/native.json 3 tolerant native
python3 benchmarks/convquestions/panel.py prepare OUT OUT/native.json OUT/native-judge.json
```

The reported questions have fingerprint `cb90d3c5507c…`. To create another
independent panel, pass a new `--seed` and supply each previous test panel
using `--exclude-test-panel`. Grading checks the generated manifest for that
lot and the fingerprint attached to the predictions. An initial deployment replay combined
incompatible packaged tool observations and source code and raised an
exception on all 200 turns. The table uses the corrected matched source runs.
The judgment preparation now flags interrupted turns and rejects a fully
interrupted run.
