# Candidate source vocabulary bridge

The complete pinned YAGO schema and current Wikidata property vocabulary were joined mechanically through YAGO `fromProperty`, its asserted SHACL `path`, and Wikidata's explicit `wikibase:directClaim` relation. Property entity identifiers were not rewritten into predicate identifiers. No evaluation prompt, entity or answer selects a row.

The join yields 2,147 candidate English label/alias bindings over 154 target predicates, from 210 source properties. There are 99 ambiguous alias strings and 27 shapes that merge multiple origin properties. Nine source bindings remain unmapped: eight use other vocabularies and one historical Wikidata property has no binding in the current relation. Raw origins and unresolved bindings are retained. [Counts and source digests](summary.json) · [Direct-claim query and acquisition](direct-claims-intake.json)

These are **candidate projection descriptions**, not logical equivalences or installed runtime facts. YAGO can combine different roles into one target property. A general start date is insufficient evidence for a publication, founding or membership date without the relevant event and class scope. Importing every alias as a proven synonym would silently discard that distinction.

Raw source responses and joined candidates remain in `local-data/` outside Git. A production importer should emit modular SOP records carrying the origin property, target path, schema scope, exact source revision and ambiguity. Discovery may propose those candidates; a subsequent source observation must establish the requested role and qualifiers. This audit does not claim any increase in final-answer quality.
