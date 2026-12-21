# Missing data and bulk acquisition

A missing source record is confirmed only after checking the requested
entity/role and the inventory of the eligible source. An absent passage span
or an unsupported query plan can also yield no answer. The Natural Questions
runtime contrasts include a search that executed and stopped during extraction,
and a separate verified span whose content missed the question. Neither proves
the fact is absent from the index. [Captured contrasts](../legacy/benchmarks/diagnostics/nq-runtime-audit.md)

A typed source check can express a concrete obligation to locate a declared
term and its named property relation. A published class and a
`schema:domainIncludes` link answer a vocabulary question with citations. A
missing instance measurement still needs a suitable source. Coverage should
be measured per reachable source and relation before using a no-record status
as a diagnosis.

| Gap | Initial complete acquisition | Boundary |
| --- | --- | --- |
| Procedure steps, alternatives, conditions and effect contracts | Pin and inventory the full existing `k.procedures` and `k.actions` worlds, including each schema, shard and cited source. | Their method names and roles need mappings to registered typed contracts. Describing a procedure grants no execution authority. |
| Lexical ambiguity and synonyms | Import the full Princeton WordNet 3.1 dictionary release, including all POS data, sense keys, exception forms, glosses, pointer edges and source notices. Compare to the current world before adding redundant assets. | Keep senses distinct. Lexical synonymy is evidence of a candidate interpretation. [Princeton WordNet and license](https://wordnet.princeton.edu/license-and-commercial-use) |
| Verb argument frames | Pin a full official VerbNet release. Verify its distribution terms and inventory XML classes, subclasses, members, frames, role restrictions and mappings before release. | Keep frame alternatives, cross-references and unknown roles. Link to WordNet only where a released mapping validates. [University of Colorado VerbNet](https://github.com/cu-clear/verbnet) |
| Class, property and relation coverage | Mechanically import the complete Schema.org 30.1 all-HTTPS vocabulary including attic and external references. | Schema vocabulary supplies declarations. Instance facts and tool permissions require independent source records. [Official release and downloaded formats](https://schema.org/version/30.1/) |

An initial completed acquisition is the official Schema.org 30.1 JSON-LD
source, byte-identical to the release-tag copy. The SOP importer under
`sop-knowledge-worlds/tools/import/schema-org.mjs` is canonical. It records
source, release, digest, native type schema and an exhaustive inventory. The
3,259 nodes and 15,926 predicates round-trip across typed SOP value wires.
The 11,482 directly queryable relation wires preserve subject, predicate
and target identifiers. Packaged SQLite indexes the same native data for
server and client lookups. Its companion SOP ZIP is a portable interchange
option. Source comments are vocabulary descriptions, and cited relationships can
be queried independently of any chat question. [Schema.org terms and license](https://schema.org/docs/terms.html)

For future bulk imports, pin the complete release and legal terms, retain the
raw bytes outside runtime, and produce deterministic typed shards with
source attribution on every wire. Check file and record counts, duplicate
IDs, unresolved references, datatype retention, ordered and multivalued
structures, exact round-trip or a documented rejection, byte bounds and
native schema load. Pack derived indexes from canonical wires and compare
server and browser typed reads. Keep withheld terms and independent
relationship checks out of parser prompts and generated knowledge.

Use reviewed pworker batches only after a source gap is established. A batch
must specify exact source files or independently authored contract examples,
retain per-row provenance and generation version, and keep source, derived
and conjectural rows distinct. Validate schemas, deduplicate against original
data, and compare with held-out identities, predicates and ambiguity controls
before publication. Start with local deterministic imports and fixtures.
There is no paid job in this proposal.

## Complete Wikidata5M graph acquisition

The raw graph and complete entity/relation alias archive have been downloaded
and scanned on the server. The graph has 21,354,359 valid triples across 828
property identifiers. The alias archive has 4,813,491 entity rows with
24,021,703 alias cells, and 825 property rows with 3,589 alias cells.
These are the observed raw-release counts. The project page also describes
smaller training/evaluation splits.
[Upstream project and formats](https://deepgraphlearning.github.io/project/wikidata5m)

The compressed inputs total 374,475,724 bytes. They live outside version
control in local-data/wikidata5m. The acquisition manifest records exact
input hashes, byte counts, original URLs and the pinned alias-mirror revision.
The importer belongs to goal-to-tool/skills/knowledge-graph and builds a
local indexed SQLite pack. Generated database and SOP exports are derived
from the complete sources, independently of any benchmark question.

Three graph properties have no alias row, namely P1962, P2439 and P3484.
Retain them by stable ID. Preserve ambiguous aliases, the original ordering
of each alias row, multivalued edges and exact source rows. The first alias
has no guaranteed canonical-name status. The raw graph has no statement
qualifiers or claim ranks. Answers need to identify the historical source
snapshot and its limits.

The structured graph originates from Wikidata, whose structured data is
released under CC0. Preserve the upstream dataset and mirror provenance
alongside that source license. Any future Wikipedia text corpus requires its
own attribution.
[Wikidata structured-data terms](https://www.wikidata.org/wiki/Wikidata:Database_download)

The staged import addresses the evidence gaps measured over the 240-question
public panel. A final chat outcome still depends on source identification,
semantic role conservation, relation binding and the ordinary planner.
[Extractor evidence audit](../legacy/benchmarks/popqa/extractor-audit.md)

## Source labels and relation semantics

An additional source-schema intake now exists outside Git at
`local-data/wikidata-schema/2026-12-11`. It comes from recorded public
Wikidata Query Service queries over the entire property vocabulary, without
question or benchmark filters. The definition response contains 14,127
distinct property IDs with datatypes, available English labels/descriptions
and 1,007 equivalent-property bindings. A separate 43,456,154-byte response
preserves all 121,567 bindings for the selected schema predicates: English
labels, descriptions and aliases, datatypes, equivalent and related
properties, subproperties, inverse properties and property classes.

This is a live source-vocabulary acquisition, not an atomic Wikidata dump.
It covers 819 of the historical graph's 828 predicates. Preserve the nine
unmatched historical IDs and their existing aliases; missing current
metadata does not establish that a property is invalid. Two current
properties have no English label and 103 have no English description.
The complete constraint-statement query ended with an incomplete HTTP
response and was not accepted as a complete data file. Its acquisition
remains pending, with service rate limits respected.

The next importer should mechanically preserve every typed binding in
modular SOP with source query, acquisition time and raw digest, then build
search/storage indexes from those wires. This intake is not loaded by the
chat yet. Source-asserted links to RDF type and RDFS subclass semantics
can support generic future membership tools. Declared datatypes can also
separate a backend without time/quantity values from a record-level miss.
Neither an equivalent-property link nor an English description by itself
authorizes an arbitrary query rewrite.
[Wikidata data access and formats](https://www.wikidata.org/wiki/Help:Data_access)

The complete graph retains alternative labels whose first position has no
canonical status. Some output values display foreign-language, misspelled
or colloquial alternatives. Acquire a complete authoritative English
label or English Wikipedia title-to-Wikidata mapping and join it mechanically
by Q/P ID. Preserve the original alias table, its source and its ambiguities.
Apply the mapping to the entire pack independently of benchmark questions.

The property alias table also assigns a common word to several predicates.
A complete property-definition import should retain English descriptions,
datatypes, declared scope and constraint qualifiers for all source property
IDs. Independent subject types and declared property constraints can then
supply evidence for disambiguation. The presence of an answer edge by itself
cannot establish which same-named record or property the user meant.

## English entity metadata intake

The complete en_wikidata_5M_entities gzip release has been acquired at
revision e9fa22e37d9efb16f28115a6981fb7d8107860e9. It contains 5,000,000
unique Q IDs, each with a label, description and English Wikipedia title.
The compressed input is 220,713,544 bytes and its SHA-256 is
f0cad6777333be60e662bb20a59e614a5a2ca82148dc84e013058b80172a1450.
The source card declares CC0 for the Wikidata-derived metadata.
[Publisher and field definitions](https://huggingface.co/datasets/dhruv-anand-aintech/en_wikidata_5M_entities)

An independent join by Q ID covers 2,448,368 of the graph's 4,813,491
distinct alias owners. This is a separate source with its own release and
provenance. Its labels and descriptions can support clearer display and
clarification. The historical graph assertions retain their original
source identity. The intake currently lives in local-data/wikidata-labels
and has passed gzip integrity, JSON row and duplicate-ID checks.
Runtime indexing and integration remain pending.

## YAGO structured literals, taxonomy and statement metadata

The complete English-Wikipedia-entity components of YAGO 4.6.0 are now
downloaded under `local-data/yago-4.6`: facts, multilingual labels, full
taxonomy, schema and fact annotations. These are the publisher's complete
components, selected independently of questions. The separately published
beyond-English components and rejection logs are outside this declared
scope. Every archive passed its published MD5 and a separately recorded
SHA-256. The five entries contain 19,896,084,150 uncompressed Turtle bytes.
This is a source-byte count, not an asserted-fact count.
[Publisher release, CC BY 4.0](https://zenodo.org/records/10949648)

The generic toolkit importer streams a pinned Turtle-star parser into
independently schema-validated modular SOP ZIP shards. SQLite is derived
from those actual shards. The bounded pilot covers the complete schema
and the first million parsed occurrences of each other component:
4,005,536 occurrences in total. It retains original IRIs, document-scoped
blank nodes, typed lexical values, source language spellings, duplicate
occurrences, SHACL/RDFS statements and RDF-star annotations. Quoted triples
are not silently asserted. Source dates and quantities retain precision
and datatypes; no calendar or unit normalization is claimed by the importer.

Reindexing the identical pilot SOP reduced SQLite from 975,544,320 to
536,244,224 bytes. Canonical compressed SOP occupies 127,628,566 bytes.
Root separately checked 230 hash-sampled actual occurrences, including 50
quoted metadata statements, against exact reconstructed database terms
and both lookup indexes. Prefix-based full-output estimates remain
uncertain because source ordering is not a representative sample. The
original whole-component index build exceeds safe scratch headroom;
online indexing now bounds transactions and avoids a whole-component disk
sort. On the identical pilot it uses 555,220,992 SQLite bytes versus
536,244,224 with bulk indexes. The largest observed online rollback journal
was 27,353,672 bytes. Capacity checks retain 25 GiB free plus a 128 MiB
working allowance. These are measured pilot bounds, not proof of a final
whole-corpus footprint.

A complete one-core census subsequently parsed all five archives and
verified their source bytes. It found 269,849,189 occurrences: 74,496,996
facts, 185,924,920 label-component records, 6,221,745 metadata statements,
3,199,992 taxonomy statements and 5,536 schema statements. Every metadata
statement has a quoted subject. The largest measured one-occurrence SOP
envelope is 2,573 bytes; zero exceed the shard limit. The scan took 14m25s
with about 199 MiB peak RSS. Histograms are occurrence counts, not unique
entity counts. [Complete scan artifacts](../legacy/benchmarks/knowledge-import/README.md)

The complete five-component conversion finished on 2026-12-11. Its release manifest is `963e33b1f6ffa979bb21acf2fbed0bd579980ee39889eff3444e8b31c748d273`. It preserves 269,849,189 RDF occurrences and 534,026,096 SOP wires in 7,388,282,265 compressed SOP bytes and 37,131,210,752 SQLite bytes. Manifest/census/SQLite checks, all ZIP shard inventories and bounded exact boundary/annotation reads passed. Earlier size projections above are historical capacity measurements, not remaining import work.

The Node source adapter supports explicit complete or positive-subset coverage, exact Wikidata identity links, typed observations, hypotheses and composition. Complete mode retains labels; coverage does not establish world closure. The full pack is opt-in and does not retroactively change older public evaluations. The bulk corpus remains server-local; the browser does not download these multi-gigabyte databases.

Remaining acquisition proposals above are separate from missing runtime mappings or operators. Check the exact indexed source scope before declaring facts absent. [Importer, actual sizes, source license and reproduction](https://github.com/ml-circuits-research/goal-to-tool/blob/main/docs/knowledge/rdf-import.md)
