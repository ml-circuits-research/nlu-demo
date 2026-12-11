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
