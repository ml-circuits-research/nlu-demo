# Missing data and bulk acquisition

A missing source record is confirmed only after checking the requested
entity/role and the inventory of the eligible source. An absent passage span
or an unsupported query plan can also yield no answer. The Natural Questions
runtime contrasts include a search that executed and stopped during extraction,
and a separate verified span whose content missed the question. Neither proves
the fact is absent from the index. [Captured contrasts](../benchmarks/diagnostics/nq-runtime-audit.md)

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

The first completed acquisition is the official Schema.org 30.1 JSON-LD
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
[Extractor evidence audit](../benchmarks/popqa/extractor-audit.md)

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
