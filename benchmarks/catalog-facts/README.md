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

# GeoNames city transfer in Node

The frozen second panel contains 251 unchanged English requests. It independently draws 192 complete, unambiguous official city records across six question forms, three combinations with an explicit country and a shared name, 12 ambiguous names, 12 unreported elevations, 24 unsupported or mixed-scope questions, and eight absent names. The holdout eligible pool contained 3,242 complete unique-name records. The baseline already had the Pantheon capability. Both arms used their own conversation state. The evaluator alone received the source labels.

| Positive measure (195) | Baseline | Indexed catalog |
|---|---:|---:|
| Exact visible value mention | 3 | 184 |
| Exact value with the correct city record citation | 0 | 184 |
| Verified requested field, city, exact value and dated source citation in final affirmative reply | 0 | 184 |

The strongest check requires a complete observed native tool receipt for the original request, the exact record identity and field, a matching citation and value, and a final reply explicitly asserting the field for the correct city with the source snapshot date. All candidate mentions met this stronger check. There were 181 added value mentions and no lost mentions. There were 207 changed final replies overall.

| Question form | Verified candidate |
|---|---:|
| Population of city | 32/32 |
| Possessive population | 30/32 |
| Number of people living in city | 28/32 |
| Country a city is in | 32/32 |
| Elevation of city | 31/32 |
| Time zone of city | 30/32 |
| Population with explicit country | 1/3 |

All 12 sampled shared names returned a cited clarification. This counts as ambiguity handling, separate from factual answers. Eleven of 12 known-unreported elevations were attributed to the source. All 24 unsupported requests and eight unknown names retained their original visible replies and cited no GeoNames record. Both arms did zero writes. No GeoNames positive had an incorrect cited city or field value. The two missed country-qualified prompt wordings used “in United States” without an article and the original semantic path did not retain the country as a bindable qualifier. This small slice does not establish broad country or administrative-division qualification.

A real Node conversation disambiguated Paris by accepting “France” and returned the same snapshot population as the full independently typed request “What is the population of Paris in France?”. A nonexistent qualification produced an attributed no-record result. A high-fan-out Santa Cruz request asked for a narrower identifier, and the current reader did not recover the complete typed city-and-country question “What is the population of Santa Cruz in Aruba?”. The indexed provider's typed lookup does resolve that country correctly. In all cases the population label is a snapshot value, never a claim about the present day.

The complete canonical import conserves all 19 source fields in 34,272 city rows and 252 country rows. The indexed database exposes four public fields and 107,312 asserted city values with 360,933 indexed aliases, including multiple aliases for the same stable location. Native SQLite and WASM gave identical results for 1,024 field lookups across 256 distinct independently hash-drawn cities, plus same-name, wrong-country and absent-record checks. The packaged city database is 16,867,328 B raw and 6,831,298 B gzip. The paired Node replay took 155 s with five workers.

```sh
node benchmarks/catalog-facts/geonames-panel.mjs WORLD_CHECKOUT CITIES_TXT COUNTRY_INFO_TXT PANEL
node benchmarks/catalog-facts/replay.mjs BASELINE_TOOLKIT CANDIDATE_TOOLKIT RESULTS PANEL DATABASE_DIRECTORY 5
node benchmarks/catalog-facts/score.mjs PANEL RESULTS 'geonames-cities 2026-12-10'
node benchmarks/catalog-facts/geonames-smoke.mjs CANDIDATE_TOOLKIT DATABASE_DIRECTORY
```

The frozen city panel digest is `80003f0e32aca82ed83ede196037a60d9c9feb3ad53648cbc8a6ae85c4549b22`. [Publisher extract and license](https://download.geonames.org/export/dump/).
