# Source-crosswalk RDF hypotheses: public transfer

The new source probe changed seven final replies on the ninth disjoint 225-question Mintaka panel. Against the same runtime without the RDF hypothesis pack, it added **one acceptable reply and one useful partial, plus two plausibly wrong replies**. No previously acceptable reply was lost. This is a small mixed result, far below GPT-2 parity. [Protocol](RDF-HYPOTHESES-PROTOCOL.md) · [Selection](rdf-hypotheses-selection.json) · [Exact revisions and metrics](rdf-hypotheses.json)

| Reviewed final meaning, 225 turns each | RDF hypotheses off | RDF hypotheses on | GPT-2 XL Q8_0 |
| --- | ---: | ---: | ---: |
| Acceptable | 14 | 15 | 37 |
| Useful partial | 2 | 3 | 0 |
| Plausibly wrong | 8 | 10 | 148 |
| Obviously wrong | 1 | 1 | 35 |
| Unanswered | 200 | 196 | 4 |
| Uncertain | 0 | 0 | 1 |

All Node turns completed without runtime exceptions. The candidate has 6.67% acceptable replies, compared with 16.44% for this GPT-2 configuration under the review limits below. One additional complete reply is insufficient evidence of a broad or reliable capability improvement. The same four-component source, profiles, graph, composition options, fixed semantic metadata model, readers and budgets are present in both source arms; only the RDF hypothesis pack/backend is added. Frozen revisions are toolkit `33ef75b` and host `f6ac80c`.

## What the source path established

The mechanically built pack contains 175 predicate inventory entries and 213 archived crosswalk witnesses connecting 210 Wikidata properties to 154 RDF predicates. Nine unjoined source occurrences remain explicit. Both arms use the same global 14,127-property retrieval population and the same fixed encoder, vectors, neighborhood and cutoff. A generic same-metadata-ID diversity rule is shared by both arms, with the single-backend ordering retained. There is no source-forced nearest match. [Pack provenance and coverage](rdf-hypotheses-source.json)

The candidate produced 14 accepted RDF probe observations across nine turns. Seven returned scoped row misses; seven returned actual related values across five turns. Those positive probes contained one literal term and seven IRI terms, including repeat observations. Four final replies newly displayed related RDF values. One independently correct year answered the question, one leader-candidate set supplied useful partial information, and two other replies did not establish the requested class or ordinal subset. Three further changed replies merely reported a different set of attempted relations. No credit is awarded for those diagnostic changes. [Accepted native receipt audit](rdf-hypotheses-receipt-audit.json)

These results distinguish actual source facts from metadata suggestions and generic failure text, but do not establish the intended relation, complete membership, requested class, time, count or order. Current related evidence can still be irrelevant to the requested subset. A bounded row miss is not a proven absence of knowledge. No exclusive missing-data/tool/planning percentages are inferred from these overlapping traces.

Review also found a generic attribution problem: the source crosswalk can merge several narrower Wikidata origins into one broader RDF predicate, while the original presenter displayed the retrieval label as the source relation. Later code separates the actual attested RDF predicate label from the unconfirmed retrieval cue. That correction, the composed-RDF partial presenter and the queried-noun schema alignment are **absent** from these frozen arms and receive no benchmark credit here. No individual public question or entity was used as a runtime trigger.

## Official metrics and review limits

| Unmodified upstream text metric | Hypotheses off | Hypotheses on | GPT-2 XL |
| --- | ---: | ---: | ---: |
| Text EM / Hits@1 | 7.11% | 7.56% | 16.00% |
| Token F1 | 4.66% | 4.66% | 7.76% |

Official text EM uses reference-token sequence containment. Token F1 and complete final-reply judgments measure different things; F1 gives no gain here. Preserve the upstream numbers rather than treating source calls, internal solved status or a matching leading token as success.

The common local judge graded 450 control/GPT-2 replies in 15 batches and all seven changed candidate replies in one additional batch. All three calibration controls passed in every batch. Root reviewed all 66 initially machine-acceptable/partial control/GPT-2 replies, all ten machine-wrong control replies and every changed candidate reply. GPT-2 machine-wrong replies were not exhaustively independently adjudicated. Grades are reused only for the 218 same-question replies whose final text and citation arrays are identical.

Review credited the correct country as useful intermediate progress on a nested population question even though it does not supply the population. The correct year in a candidate final reply was accepted independently of the engine leaving its relation proof open. Thirteen GPT-2 replies were downgraded for materially false additions, wrong set membership or unsupported purported partials. A movie-version/reference ambiguity remains uncertain. Correct release years with insufficiently resolved edition/month or season details were retained rather than forcing one unqualified calendar convention. Snapshot-dependent entertainment answers are assessed in the dataset period, without a current-world freshness claim. [Raw common judge](rdf-hypotheses-base-judge.json) · [Changed-reply judge](rdf-hypotheses-changed-judge.json) · [Review decisions](rdf-hypotheses-review-overrides.json) · [All final replies](rdf-hypotheses-final-replies.jsonl)

The panel excludes all 1,800 earlier question IDs. It is question-disjoint, not entity-disjoint. Public inputs, references and derived case diagnoses remain outside inference knowledge and model training. The implementation worker did not receive panel content. The source was held fixed while its independent full import continued; timings remain descriptive under concurrent work.
