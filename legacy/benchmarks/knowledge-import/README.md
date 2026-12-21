# Independent RDF import checks

These artifacts concern source fidelity and capacity, not final-answer
quality. The source is YAGO 4.6.0, published by the YAGO team at Télécom
Paris under CC BY 4.0. The declared scope is the complete English-entity
facts and labels components, full taxonomy/schema and fact metadata;
beyond-English components and rejection logs are separate releases outside
this scope. [Pinned publisher release](https://zenodo.org/records/10949648)

The census streamed each complete pinned archive through N3 1.26.0 in
strict Turtle-star mode on one CPU. It verified both compressed archive
and decoded-entry digests. No full SOP or database was emitted by that scan.
Top-level parsed occurrences are counted separately from embedded quoted
terms. Histograms count occurrences and do not measure unique entities.

| Complete component | Parsed occurrences | Decoded Turtle bytes |
| --- | ---: | ---: |
| Schema | 5,536 | 117,074 |
| Taxonomy | 3,199,992 | 218,444,322 |
| Facts | 74,496,996 | 5,087,821,943 |
| Labels | 185,924,920 | 13,868,829,973 |
| Metadata | 6,221,745 | 720,870,838 |
| **Total** | **269,849,189** | **19,896,084,150** |

The largest measured single-occurrence SOP envelope is 2,573 bytes, below
the 300,000-byte shard bound. Zero occurrences were oversized; the scan
detected zero unresolved relative IRIs or ill-formed Unicode strings.
Typed literal lexical forms remain unnormalized; this does not validate
their datatype semantics.
The scan took 14m25s with peak RSS 203,832 KiB. These source checks do not
establish semantic truth or constraint satisfaction.

Per-component original aggregates retain predicates, datatypes, languages,
quoted-term accounting, limits, elapsed times and digests:
[schema](census/schema.json), [taxonomy](census/taxonomy.json),
[facts](census/facts.json), [labels](census/labels.json), [metadata](census/meta.json).
For example, the complete facts component contains 1,889,223 birth-date
assertions. That is available source coverage, not a count of answerable
English requests.

An independent root audit selected 230 actual occurrences from the earlier
4,005,536-occurrence SOP pilot. It reconstructed exact SQLite terms with
a separate Python reader, including 50 quoted metadata statements, and
checked indexed forward/reverse lookup against each source ordinal.
[Sampling, source revisions and results](rdf-root-audit.json)

The full data build must retain completed components on a later capacity
failure, publish a complete rollup only after every component matches the
census, and keep original archives, canonical SOP ZIP parts and derived
SQLite outside Git. The opt-in runtime provider still needs ordinary Node
chat evaluation after real data installation. Source integrity, planner
composition and final-answer quality are distinct measurements.
[Importer and pilot reproduction](https://github.com/ml-circuits-research/goal-to-tool/blob/4162d991bb05a82e399a47122dd0698fab134bf3/docs/knowledge/rdf-import.md)

## Ordinary Node provider integration

The opt-in provider now uses the shared named-property goal. Field resolution
uses source ontology labels and asserted SHACL paths, while source selection
comes from each tool's own capability. Machine observations retain typed
lexical values and exact qualifiers. Partial reads publish a separate
`sourced-rdf-values` fact with enumeration completeness, while the requested
scalar answer remains unproved. A pure consumer test changes its output
with the observed lexical value and does not execute without that premise.

Root separately authored four English turns against a new synthetic RDF
release with a renamed provider. A precise decimal survived unchanged.
A qualified scalar and two distinct values initially disappeared after a
later source miss ended the native run as `tool_stopped`. The corrected
presenter retains their actual citations and unresolved status. An absent
value remains uncited. All four semantic readings were faithful and
unchanged. [Independent before/after replies](property-root-review.json)

The repaired scope includes 973 toolkit tests, ordinary Node integration
and invalid/stale/forged observation controls. These authored regressions
prove specific data-flow and presentation behavior, not broad answer
quality or GPT-2 parity. Public transfer awaits installation of the complete
data release; the full conversion is running outside Git.

## Separating missing identities from missing interpretation

A separate offline audit used the public panels' annotated entity IDs **after inference** to inspect the already installed Wikidata5M graph. Those annotations did not enter runtime knowledge, semantic reading or tool calls. On each 225-question panel, all annotated question entities existed in 205 questions. The graph also contained all annotated entity answers in 127/132 and 128/134 questions with usable entity-answer annotations. These existence checks do not establish the required relationship. An arbitrary direct edge in either direction connected some question entity to some answer entity in 75 and 71 questions; it may be a different relation entirely.

Exact source aliases uniquely matched the intended question mention for 212/328 and 232/345 entity occurrences. Twelve and nineteen more were ambiguous but included the intended identity. The remaining 104 and 94 mention strings were not aliases of the annotated identity. Thus, missing entities alone cannot explain the very low final answer rate. Identity grounding, relational interpretation and incremental obligations remain substantial gaps. Literal dates, counts and boolean answers need separate capabilities and source support.

[Aggregate audit and source revisions](graph-source-coverage.json) · [Read-only reproduction script](graph-source-coverage.mjs). Run the script with the graph database, original Mintaka test JSON, two prepared panel inputs, frozen toolkit root and a new output path. It makes only indexed existence, alias and direct-edge queries; it neither edits the database nor fits a runtime rule.

## Retaining facts while preserving semantic scope

An inherited projector treated possession, partitive membership, purpose and use as the same property-owner relation. Preserving their distinct meanings exposed a public Node regression: a known source value disappeared because only the direct factual compatibility API could still produce its partial receipt. Root reproduced the loss with unchanged original semantic circuits and a separate direct-property control.

The native related-value provider now publishes cited candidate context while the original scoped root remains blocked. When no provider can establish the root, a specifically declared read-only evidence investigation may run in tolerant mode after complete blocked search; it does not manufacture a verified effect. Strict mode retains the previous requirement. Root independently checked the repaired reply both with and without the optional graph. The direct-property control remained solved; its pre-existing default compatibility route has an inline source name but no clickable citation array. [Before, regression and fixed ordinary replies](property-scope-root-review.json)

This four-turn follow-up validates information retention and open-goal status. It does not establish general accuracy. Fresh 225-question transfer is running separately.
