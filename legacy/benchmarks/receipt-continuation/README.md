# Verified-record follow-ups in Node

The tolerant Node continuation binds a newly requested field to the stable source record of a preceding verified read. It preserves the original semantic circuit and leaves an auditable, separately checked bound circuit. The planner selects a read provider from a declared SOP effect. That provider rechecks the original input, role, and preceding record before reading the requested field. The retained receipt expires after a turn without another verified reference and does not cross sessions or selected passages, tables, or proof boards. A conflicting earlier named entity prompts for the subject instead of reusing the old record.

## Design and comparison

The development and confirmation partitions each contain 24 five-turn dialogues drawn by hash from distinct source identities. The authored wording rotates through the same six semantic patterns on both partitions, so confirmation tests unseen records with shared templates. The separate public panels exercise unchanged original English. Both arms use their own visible conversational histories. Source labels and the expected field stay in the evaluator. The score requires the exact named subject, role and value in the affirmative final reply, a complete observed native receipt, and the matching record citation. It counts a question asking for the right missing subject separately from a factual answer.

The baseline confirmed 44 of 48 named turns in the development partition and none of 60 same or newly replaced subject follow-ups. Of those 60, 20 ended before any tool, 17 stopped after read attempts, four asked generally for a subject, and 19 produced other visible replies. The original reading sometimes had the right person but current text contained only a pronoun, so the standalone grounded lookup rejected it. Some city pronouns instead pointed at a preceding property query. An explicit subject change could leave the reader with a stale name. The new route uses the original role witness plus the observed provider receipt, and combines the shared English pronoun grammar with a small checked possessive addendum. In a witnessed possessive, such as “her birthplace,” syntax must distinguish a determiner from an object. A gendered form supplies no independent identity and a competing recent person blocks execution.

| Frozen confirmation outcome | Baseline | Candidate |
|---|---:|---:|
| Initial named source reads (24) | 23 | 23 |
| Named replacement source reads (24) | 22 | 22 |
| Same-record follow-ups (36) | 0 | 17 |
| Follow-ups after named replacement (24) | 0 | 12 |
| Grounded subject clarifications among those follow-ups | 0 | 6 |
| Cross-source birthplace-to-city property requests (3) | 0 | 0 |
| Unsupported controls without a catalog citation (9) | 9 | 9 |

The 120-turn frozen confirmation gained 29 verified replies and lost none. All 35 changed replies were either verified gains (29) or grounded clarifications of the correct replacement subject (six). No changed reply asserted a wrong source record or field. None of the nine candidate follow-ups without a verified preceding turn answered from retained evidence. Of the 51 with such a preceding answer, 29 verified. Three of 48 named seed or replacement turns did not verify in either arm. Common unhandled forms include fragments whose reader root repeats an older query and ambiguous names. Linking between catalogs is unimplemented. Offline examination of both original source tables matched country codes and coordinates within 0.73–4.38 km for the six cross-source requests across both partitions. This checks the panel expectation and is unavailable to execution. A shared spelling does not assert a link across sources.

An independent local Qwen evaluation graded the final visible words against the expected record values without checking formatting or calls. The raw acceptable count rose from 60 to 87. Two changed grades were spurious wrong labels on byte-identical complete histories. Sharing a verdict for all 65 identical histories gives 60 to 89 acceptable and 60 to 31 unanswered. Among the 35 different replies, 29 moved from unanswered to acceptable and six remained unanswered. All eight judge batches passed the control triples. These automated scores complement the tighter field and citation check. The reference values were available only to the judge.

The distinct 50-turn selected-source Stanford KVRET panel used 18 entire original test dialogues, disjoint from the first two hash slices used by the existing task-dialogue study. All 50 final replies and citations were identical, so this is a noninterference result. The [independent 200-turn ConvQuestions review](../convquestions/README.md) also found identical per-turn final replies and citations. Neither catalog provided a qualifying receipt on that open-domain panel.

## Reproduction

The frozen baseline is demo `624a771` and toolkit `110c3c2`. The opt-in evaluated arm is demo `c2868d7` and toolkit `88c9ebf`. Subsequent Node default wiring uses the same guarded projection, sources, and provider. Leave both catalogs and the source assets available as declared in the release manifest.

```sh
node benchmarks/receipt-continuation/panel.mjs DATABASE_DIRECTORY PINNED_KVRET OUTPUT_PREFIX
node benchmarks/receipt-continuation/run.mjs PANEL BASELINE_HOST BASELINE_TOOLKIT BASELINE_RESULTS 3 tolerant baseline
node benchmarks/receipt-continuation/run.mjs PANEL CANDIDATE_HOST CANDIDATE_TOOLKIT CANDIDATE_RESULTS 3 tolerant candidate
node benchmarks/receipt-continuation/score.mjs PANEL BASELINE_RESULTS CANDIDATE_RESULTS
```

Panel SHA-256 values are `7a38329377283456c023c23042bbac3430d6f31486bfdf5dc83273e40ea36b29` for development, `e4f0049233aef765d7b04d17062f9b4e80437615aba135598be82eb7222b7431` for confirmation, and `1c6f63656389f6befdd9ae5e18b8b6e959b4b1b91818c57fbe8eec24183eaec0` for public Stanford. Source licensing and the pinned Stanford distribution are listed in the [task-dialogue study](../task-dialogue/README.md).

For the final activation check, the ordinary tolerant workspace Node configuration reproduced all 120 frozen candidate final replies and citations exactly. The separate packaged Node test exercised matching tool-module and ZIP assets, default versus explicit opt-in, explicit opt-out, strict mode, and the unmodified client entry. The client entry still keeps continuation disabled by default.

### Optional typed RDF collections

Set `SOP_TYPED_OBLIGATION_CONFIG` to a local JSON file with exactly these
four keys.

```json
{
  "directory": "relative/path/to/complete-release",
  "manifestSha256": "<SHA-256 of release.sop>",
  "profilePath": "relative/path/to/source-profile.sop",
  "vocabularyPath": "relative/path/to/semantic-vocabulary.sop"
}
```

Relative paths resolve from the descriptor directory. The runner validates
the complete pinned manifest, component metadata, and both SOP declarations
before opening the panel. It records the descriptor, manifest, profile, and
vocabulary digests under `typedObligations`. The runner passes the installed
capabilities to the same Node pipeline used by ordinary chat. Replay keeps
network access disabled. Preserve immutable copies of the profile and
vocabulary with the release reference when freezing an evaluation.

The toolkit ships a YAGO birth-place and birth-day source profile and a
separate vocabulary for explicit `birth` frames. The a83 reader emitted
no compatible readings on 14 authored birth probes across rVSS and
brainVSS. These readings typically used `bear` with an inline place or put
the ordering or time modifier on a different node. The vocabulary does not
reinterpret those slots. An independent authored publication question over
a finite RDF fixture verifies the runner end to end with the same pinned
reader.
