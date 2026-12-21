# Reusable knowledge in the workspace

The [shipped inventory](QUALITY.md#knowledge-available-to-the-chat) counts the public runtime. The sources below also exist in the workspace. Several contain the same material in different representations. Their counts describe different units and cannot be added to obtain a larger fact count.

| Source | What is present | Use in the chat |
| --- | --- | --- |
| English grammar worlds | `w.lang.en` has 7,320 SOP shard wires, including ellipsis, context-property frames, question forms, role frames, time expressions and discourse. Four `w.reader.en*` overlays have another 607 wires about constructions, frames, phrase structure and requests. | These worlds sit outside the bulk `k.*` catalog. They are candidates for interpreting follow-ups against verified previous observations. The existing NLU bundle already includes its own English lexicon. [English grammar](https://github.com/ml-circuits-research/sop-knowledge-worlds/tree/3b2deebd85aa6ca070b7dc2ce94ff775fc891658/docs/worlds/w.lang.en/shards) |
| Procedures and actions | `k.procedures` has 951 wires, including 29 method declarations, 75 method steps, 145 bindings and 50 conditions. A further 23 how-to records have 143 steps. `k.actions` has 1,255 wires. | The agent can use a method to propose the next typed tool call, bind its observed result and check the next condition. The current scalar catalog does not execute the procedural relations. Each action still needs an implemented tool and a checked contract. [Methods](https://github.com/ml-circuits-research/sop-knowledge-worlds/tree/3b2deebd85aa6ca070b7dc2ce94ff775fc891658/docs/worlds/k.procedures) |
| Full Princeton WordNet 3.1 source | The four local data files contain 117,791 synsets, with pointers such as hypernym and meronym relations. The current runtime dictionary exposes 29,520 word senses for 11,619 headwords. | Concept generalization, multiple meanings and part-of reasoning could use the typed pointers. A synset and a word sense are different units. The source notice and revision identify the upstream archive. [WordNet source record](https://github.com/ml-circuits-research/sop-knowledge-worlds/tree/3b2deebd85aa6ca070b7dc2ce94ff775fc891658/sources/wordnet) |
| Local sop-to-action snapshots | `pb-head/knowledge` and `st-head/knowledge` have identical sets of 84 distinct SOP file contents. Their culture shards contain 317 Wikipedia/Wikidata items and 254 alias wires. They also have 62 discourse wires, 98 planning wires and 49 intent-pattern wires. | Reuse attributed entities, aliases, discourse moves and compatible planning rules after checking their contracts. Preserve CC BY-SA attribution for Wikipedia summaries. Separate practical cards include Dolly and TruthfulQA. Keep those question/answer collections outside production inference. The snapshots share one inventory. |
| WebMeet human annotations | Counting CSV data rows yields 1,070,647 training rows and 43,527 held-out rows across the annotation collection. The sources label dialogue acts, intents, slots and references. | Source-specific training and transfer evaluation for semantic goals and reference tracking. Keep evaluation data out of training and inference, and check the terms for each corpus. The 15 English WebMeet lexicon SOP files are already byte-identical to entries in the shipped NLU asset ZIP. [Annotation catalog](https://github.com/ml-circuits-research/webmeet-dataset/tree/6ac7f6fdff/corpus-annotations) |
| Other licensed world records | Of 360,689 source wires excluded from the public-domain catalog profile, audited roles include 43,615 lexical and 12,048 graph records. Many others describe drawings. | Use a relation-aware loader for graph edges and a lexical loader for senses. Each optional pack needs its own provenance. [Audit by source and representation](https://github.com/ml-circuits-research/goal-to-tool/tree/9ad32e4/skills/world-catalog/optional) |

For conversational coverage, start with English grammar and verified session evidence. For multi-step reasoning, start with procedure bindings and typed relations. The [paired chat measurements](legacy/benchmarks/world-catalog/README.md) show why both the knowledge and its path through the live reader need to be evaluated.

A new server-side acquisition contains the complete raw Wikidata5M graph,
with 21,354,359 triples over 828 property IDs, plus 4,813,491 entity alias
records. It is indexed independently of the evaluated questions in a local SQLite database.
The compressed inputs total about 357 MiB and are stored in
local-data/wikidata5m. Its graph has stable Q/P identifiers and lacks statement
qualifiers and claim ranks. The imported alias alternatives can be ambiguous.
The current Pages release inventory continues to describe the shipped assets.
[Source format and release](https://deepgraphlearning.github.io/project/wikidata5m)
[Acquisition and integration status](fail-proposal/missing-data.md#complete-wikidata5m-graph-acquisition)

YAGO 4.6.0 supplies the next structured-source intake: complete published
English-entity fact and label components, full taxonomy/schema and statement
metadata. A generic streaming importer has converted a bounded pilot of
4,005,536 occurrences into validated modular SOP and indexed SQLite. Root
independently reconstructed 230 sampled source occurrences, including 50
quoted metadata statements, without a mismatch. [Independent audit](legacy/benchmarks/knowledge-import/rdf-root-audit.json)

These are acquired and build-tested sources, not current chat knowledge.
The complete census checked 269,849,189 parsed occurrences and zero
oversized records. Capacity-guarded full conversion and SOP-described runtime
providers remain separate stages. The importer preserves dates, custom
quantity datatypes, source qualifiers and language tags; later tools must
respect those meanings before comparing or aggregating values.
[Source scope and status](fail-proposal/missing-data.md#yago-structured-literals-taxonomy-and-statement-metadata)
