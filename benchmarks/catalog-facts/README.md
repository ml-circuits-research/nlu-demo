# Pantheon biography transfer in Node

The 248-turn panel was frozen before running the candidate. It hash-draws 208 distinct unambiguous people with reported values across eight fixed English forms, all 12 same-name groups eligible after development exclusions, 12 people whose birthplace is unreported, and 16 unsupported field or mixed-scope controls. Each arm used the same normal Node pipeline, unchanged English, and independent conversation state. The scorer received the original source records outside the pipeline. No remote requests, browser, or language model judge were used.

| Positive measure (208) | Baseline | Indexed catalog |
|---|---:|---:|
| Exact visible value mention | 30 | 183 |
| Exact value with the correct Pantheon record citation | 0 | 180 |
| Verified requested field, named person, exact value and source citation in final affirmative reply | 0 | 180 |

There were 153 new value mentions, zero lost value mentions and 205 changed final replies. The mention count can include incidental strings and miss paraphrases. The strongest measure separately requires the original question in the observed receipt, one matched typed field value, the expected stable person ID and licensed source citation, and a matching affirmative final reply that names the field, person and value. The three candidate value mentions without Pantheon evidence came from alternative providers.

All 12 same-name cases asked which source record to use. The separate two-turn check selected the politician Andrew Johnson and returned the exact cited birthplace. Eleven of 12 known-unreported cases attributed the absence to Pantheon. The 16 unsupported requests retained the baseline response with no Pantheon citation. Neither arm wrote data. Zero wrong identities or wrong field values were found among the cited Pantheon positives. The 28 positive cases without Pantheon proof include upstream identity problems involving particles, abbreviated names, initials and possessive attachment. Public fallbacks can still miss or answer a different relation. This panel does not certify unrelated fallback answers or general biography coverage.

The canonical source has 11,341 distinct source records and 23 preserved source fields. The indexed distribution exposes three declared fields, with 33,508 asserted values. SQLite is 2,265,088 B raw and 923,411 B gzip. The native and WASM readers produced identical indexed lookups on the packaged bytes in Node. Five paired replay workers took 156 s wall clock.

```sh
node benchmarks/catalog-facts/pantheon-panel.mjs WORLD_CHECKOUT PINNED_PERSON_TSV PANEL
node benchmarks/catalog-facts/replay.mjs BASELINE_TOOLKIT CANDIDATE_TOOLKIT RESULTS PANEL DATABASE_DIRECTORY 5
node benchmarks/catalog-facts/score.mjs PANEL RESULTS
node benchmarks/catalog-facts/smoke.mjs CANDIDATE_TOOLKIT DATABASE_DIRECTORY
```

The frozen panel digest is `e59f7b7506810be6969d03a3f142dbefc59be5a99222010a1fa4c5b7943cf248`. [Data provenance and license](https://pantheon.world/data/datasets).
