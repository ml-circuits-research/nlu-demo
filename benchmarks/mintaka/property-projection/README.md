# Semantic property admission diagnostic

This diagnostic reuses the two frozen 225-question Mintaka panels described in the parent directory. Both original rVSS and brainVSS readers were independently previewed for all 450 questions. No annotated entity, reference answer, source lookup, dialogue history or recovery reading entered the preview. A single complete reading was passed to the provider-independent property and comparison projectors. The same cached circuits were then passed to the frozen shared-matcher implementation. Source readers remain the packaged `ed585ec` assets.

[Admission counts and exact implementation revisions](admission.json) and [original circuit shape aggregates](shapes.json) are diagnostics, not final-answer scores. The raw circuit archive remains outside inference knowledge. The reprojector supplies placeholder text because this projector uses it only as an input envelope, never to interpret its words.

| Either original reader admits the request | First 225 | Second 225 |
| --- | ---: | ---: |
| Named property, before and after | 5 | 3 |
| Pairwise comparison, before and after | 3 | 0 |
| Binary extreme selection, before and after | 0 | 0 |

The shared semantic matcher and scoped property contracts improve accounting of constraints in supported families. They did **not** increase admission on these panels. Generated component tests cannot be substituted for this result. A larger source cannot answer a circuit that never reaches a source provider, and a stronger plan ranker cannot rank a missing candidate.

The most frequent complete primary-reader root shapes are nominal queries containing nested `property` references and event queries containing `agent` and `theme` references. Many have additional temporal, class, quantity or comparison constraints. A general relational interpretation must preserve those constraints, establish intermediate identities from actual observations, and expose set/filter/projection obligations to the planner. Adding isolated event-to-field interpretations alone is insufficient. Circuit validity does not establish faithfulness to the English request; that is a separate assessment.

The live 225-question ordinary Node replay checks the complete reader cascade, existing recovery, source calls and final rendering. It uses the current graph and passage sources while the complete RDF release is still building. Until that replay is graded, there is no new public accuracy claim from this implementation.
