# Default native reference planning review

The paired run used the rVSS browser distribution through the Node adapter. The baseline was nlu-demo `b36c655`. The reviewed default build was `6860a37`, using goal-to-tool `d6f9d83`. Both runs used the existing 30-turn cross-domain acceptance fixture.

| Measure | Baseline | Native reference |
| --- | ---: | ---: |
| Correct execution answers and observations | 22/22 | 22/22 |
| Correct abstentions | 6/6 | 6/6 |
| Correct clarifications | 2/2 | 2/2 |
| Runtime errors | 0 | 0 |
| Strict existing trace score | 30/30 | 26/30 |

The four strict trace differences are the country and periodic-table lookups. Their expected handler is `knowledge.lookup-fact`. The reviewed runtime invoked `knowledge.intent.lookup-fact`, which runs the same factual lookup under a separate native contract so an observed miss may enable another declared provider. All four results retained the expected observations and answers. The benchmark scorer and fixture were unchanged.

On the independent 13-turn routing panel, nine turns reached the new native path. The three expected direct facts and two complete catalog compositions matched the baseline. The France motto question stopped without an answer after search and extraction. The Albania and Chile chains stopped with unresolved second-hop observations. None of the four controls returned a complete native proof. An additional fifth positive outside the native gate followed the existing host path. The nickname question produced a complete literal span proof for the wrong relation on both hosts. [Nickname failure](symbolic-reference-australia-nickname.md)

The Chromium module worker also ran the packaged default path over HTTP localhost. Portugal completed with one registered factual operation. The time-base symbol question used two registered operations with a typed link. The France motto question issued factual lookup, catalog lookup, search, and extraction, and returned the extraction abstention. All three workers completed without transport errors.

Reproduce the 30-turn comparison in each checkout with `node tests/benchmark.mjs --reader rvss --fixtures tests/fixtures/acceptance-v2.json`. The focused routing evaluator is `skills/agenda-routing/evaluate.mjs` in the pinned goal-to-tool source. [Review source](https://github.com/ml-circuits-research/goal-to-tool/tree/d6f9d83/skills/agenda-routing)
