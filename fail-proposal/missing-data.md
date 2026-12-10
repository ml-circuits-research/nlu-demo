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
