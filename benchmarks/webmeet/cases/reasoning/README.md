# Reasoning Evaluation Benchmark (`cases/reasoning`)

28 December 2026. Reasoning evaluation sets for the WebMeet `reasoning` / `smallTalk` dialogue pipeline.

**Status:**
- `heldout.jsonl` (**316 cases, 4 categories**) is **development material** (its failures have been inspected to guide Slice 1 / Slice 2 balance and fixes).
- `external-public.jsonl` (**320 cases, 4 categories**) and `academic-verbatim.jsonl` (**400 unmodified HuggingFace rows, 4 datasets**) are **independent evaluation sets** (never copied into training and never inspected case-by-case during tuning).
- Evaluate models with plugins off and `origin: reasoning` / `origin: smallTalk` recorded separately from the selected drawing model.

## Files

| File | Status | Description | Cases |
| --- | --- | --- | ---: |
| `heldout.jsonl` | Development material | 316 everyday-English Slice-1 reasoning, cold commonsense, assistant identity/anaphora, and board-collision safety cases across 4 categories (includes verbatim `"Socrate is a man. All Mans are mortals. Is Socrate a mortal?"`, `"Can Pigs fly ?"`, `"Is mercury solid?"`, `"Can a penguin fly?"`, `"Can a terrier photosynthesize?"`, `"Can Zorgons fly?"`). | 316 |
| `external-public.jsonl` | Independent | 320 hand-authored natural-prose test cases modeled after 4 classic academic reasoning styles (bAbI, ProofWriter/ProntoQA/FOLIO, Sally-Anne ToM & Deontic rules, and SimpleWiki/ConceptNet/probabilistic/Bayes traps), with 0 exact normalized turn matches and 0 five-word n-gram overlaps against `reasoning185` and `heldout.jsonl`. | 320 |
| `academic-verbatim.jsonl` | Independent | 400 byte-for-byte unmodified examples fetched from the official HuggingFace `datasets-server.huggingface.co` API across `Muennighoff/babi` (`test`, 100), `tasksource/proofwriter` (`test`, 100), `ChilleD/StrategyQA` (`test`, 100), and `tasksource/folio` (`validation`, 100), with 0 exact normalized turn matches against `reasoning185`. | 400 |

## Categories (`heldout.jsonl`, 316 dev cases)

| Category | Cases | Notes |
| --- | ---: | --- |
| `syllogism-deductive` | 161 | Single- and multi-turn deductive chains (`is_a`, `capable_of`, `has_prop`, negation, direct/adjective contradictions), including verbatim Socrates syllogism. |
| `cold-knowledge` | 75 | Zero-premise commonsense & abductive questions (`"Can Pigs fly ?"`, `"Is mercury solid?"`, `"Can a penguin fly?"`, `"Can a terrier photosynthesize?"`, `"Can Zorgons fly?"`, etc.). |
| `identity-and-anaphora` | 40 | Assistant naming/recall, two-party confirmation (`frame-confirm`), user facts, and `knowledgeFocus` follow-ups. |
| `dialogue-board-safety` | 40 | Board-collision passes (`mentionsBoardNode=yes`) and personal `frame-set` statements. |

## Categories (`external-public.jsonl`, 320 independent cases)

Schema per JSONL line: `id`, `category`, `turns` (list of user message strings), `expected_verdict`, `expected_contains`, `source_style`, `notes`.

| Category | Cases | Notes |
| --- | ---: | --- |
| `babi-temporal-state` | 80 | Natural narratives, container persistence, spatial/size/temporal chains, cycle contradictions, and class deductions. |
| `proofwriter-prontoqa` | 80 | Open-world 2–5 hop syllogisms with distractors, unknown/fallacy traps, Modus Tollens, contradictions, and default overrides. |
| `tom-deontic` | 80 | Sally-Anne / Theory-of-Mind false-belief narratives and deontic compliance / access-control rules. |
| `commonsense-prob` | 80 | Commonsense/causal questions, probabilistic chains, Fréchet bounds, and unanswerable Bayes base-rate traps. |

## Verbatim Upstream Academic Benchmark (`academic-verbatim.jsonl`, 400 independent rows)

Schema per JSONL line: `id`, `upstream_dataset`, `upstream_split`, `upstream_row_idx`, `category`, `turns` (exact verbatim text strings), `gold_answer`, `source_notes` (plus optional `reference_facts` on StrategyQA kept strictly outside inference).

| Upstream Dataset | Split | Cases | Composition |
| --- | --- | ---: | --- |
| `Muennighoff/babi` | `test` | 100 | 10 rows each from Tasks 1, 2, 3, 4, 6, 14, 15, 16, 17, and 18. |
| `tasksource/proofwriter` | `test` | 100 | Stratified `True` (34), `False` (33), `Unknown` (33); `QDep=0` (30), `QDep>=1` (70). |
| `ChilleD/StrategyQA` | `test` | 100 | Stratified `Yes` (50) / `No` (50) implicit multi-hop commonsense questions. |
| `tasksource/folio` | `validation` | 100 | Stratified `True` (34), `False` (33), `Uncertain` (33) first-order logic stories. |

## Sources & Licenses

- WordNet 3.1 (Princeton University permissive license)
- ConceptNet 5.7 (CC-BY-4.0)
- PubChem Elements (Public Domain, NCBI/NIH)
- Disease Ontology / DOID (CC0 1.0, structural taxonomy only — no medical advice)
