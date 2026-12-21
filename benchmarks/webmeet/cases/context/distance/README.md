# Distance to a role assignment · Visible development data

## English

The question is whether an edit can use information introduced 1, 5, 20 or 50 user turns earlier. The roles are introduced in conversation. All 24 cards already exist. The drawing stores names and edits. It has no property for the role assignment. This distinction lets us test access to earlier wording even when the board is perfectly preserved.

An OpenAI Codex agent wrote the fictional material independently for this test. The eight settings are a festival, railway, newspaper, aquarium, theatre, warehouse, library and bakery. Every item is visible development material. Keep it out of training, runtime tools and sealed evaluation. This controlled test does not measure autonomous completion of 51 turns.

### Pairing and controls

There are 160 distinct final requests and 320 histories at each of four distances. A cue assigns two different jobs to two named cards. The counterfactual swaps the names. Both branches have the same jobs, names, board, edit and distractors. Only the name in each role changes. Selecting the same object on both sides can earn at most one correct side. Require both sides correct for pair success.

Each board contains eight code names interleaved with sixteen workflow cards. Each code name is targeted five times. Of 80 cases per operation, 40 refer to the first name in the cue and 40 to the second. Operations are foreground colour, grow one size, rename and add a directed arrow. The same 50 authored workflow edits are shared across cases. They make real, cumulative changes on the other cards. This is a matched fixture with repeated wording, so the number of independent final requests is 160.

| Condition | Cases | What the policy needs |
| --- | ---: | --- |
| history | 1,280 | The cue occurs once on turn 50, 46, 31 or 1. On turn 51 the exact same request uses only the role. |
| repeated | 1,280 | Same prefix as history. The final message repeats the cue verbatim before the role request. |
| immediate | 320 | All 50 edits without a cue. The cue and role request arrive together on turn 51. |
| direct | 320 | All 50 edits without a cue. Turn 51 names the card directly. |
| short | 320 | Use only the first actual edit with the cue. Ask the role request on turn 2. |

Lag one on the 51-turn session is the primary matched reference. The short control changes board complexity and history length together. Compare each lag to both references and report direct, immediate and repeated separately. These comparisons cannot by themselves establish how performance scales to 4,096 positions. Report measured positions.

### Freeze and replay

Run commands from the WebMeet benchmark directory. Data creation uses no random seed. In `pairs.tsv`, a star marks the target and a tilde the other card. Brackets delimit the role span for the direct control. These annotations are removed before reading. The deterministic expansion is in `cases.jsonl` and the source digests are in `registration.json`.

* `node scripts/context/distance.mjs --check` verifies sources and paired cases offline. The one-time `--freeze` mode refuses to overwrite existing cases.
* `node scripts/context/distance-audit.mjs --legal` checks scene legality and SVG geometry on both board lengths with no weights. This step supplies no evaluation states.
* Submit `node scripts/context/distance.mjs --prepare READINGS.jsonl` through pworker. It makes one published rVSS attempt per unique complete message, including the combined cue and setup edit. It keeps failures, checks input hashes on resume and never retries a failed reading.
* `node scripts/context/distance-audit.mjs ARM READINGS.jsonl OUTPUT_DIRECTORY` replays setup using stored readings only. The audit supports `editor`, `state` and `full`. Record the reader and job IDs, menu, case, script and reading digests with any reported experiment. Use a fresh output directory per arm.
* `distanceReplay(runtime, work, cache)` in `distance-replay.mjs` returns an async generator function. For each card, consume every result from `probes(card)`. A successful probe gives the actual session and current syntax to pass to the selected strategy as `model.run(runtime, state, syntax)`. Keep the separate audit, card and expected labels outside that call. No model job is part of the fixture replay.

For each uncredited setup step the VM executes the independently authored call using the actual reading. The executor validates and commits every step, including image checks. Common prefixes are reused only up to the point of divergence. Preserve the full returned session, including undo history. A rejected setup or failed reading blocks the corresponding probe. Keep all failures in the denominator. There is no replacement edit, filler reading or automatic repair. The final edit is left entirely to the policy.

### Memory and scoring

The audit stores the actual graph before and after each setup action and each retained history block by digest in `setup.jsonl`. The trace references the reading index, call, response and graph digests for each step. The chronological chain gives the prior drawing states. `visibility.jsonl` records the model input digest, position count, visible and omitted turns, identities and positions of the cards, and exact retained cue wire IDs and positions. Positions exclude the static public catalog and start at zero. The two card names are checked in typed syntax separately from their board handles. Name occurrence alone cannot validate the meaning of a reading. Inspect its recorded syntax.

Ordinary editor input exposes current drawing state, focus, history counts and last action, with current syntax. Its undo stack does not expose prior user syntax. The joint state-only variant may store older blocks while withholding them from the policy. The conversation variant packs recent complete blocks within its actual budget. Only observed encoder handles with matching marker wires count as packed. A cue can be absent, stored but omitted, partially visible or packed. Compare both sides' encoded inputs before attributing any result to recall. Identical model inputs cannot resolve opposite targets deterministically.

Report correct full scene edits with no collateral change, wrong edits, unchanged outcomes, refusals, reader failures and setup failures. Count an exact result only after the selected policy ran and its transaction committed. Record all calls, decisions, browser decision time and memory separately from replay. Report pair success, changes against the matched one-turn lag, and visible cue counts alongside per-side results. Do not filter the primary results by cue visibility.

## Română

Testul măsoară dacă o cerere de editare poate folosi o asociere între un rol și un nume, introdusă cu 1, 5, 20 sau 50 de intervenții mai devreme. Cele 24 de noduri există deja. Rolul apare numai în conversație. Datele sunt exemple fictive pentru dezvoltare, create de un agent OpenAI Codex. Se păstrează separat de antrenare și de evaluarea sigilată.

Există 160 de cereri distincte. Fiecare are două variante în care aceleași nume își schimbă rolurile. Diagrama rămâne identică. Pentru fiecare distanță există 320 de cazuri. În cele 50 de intervenții pregătitoare, executorul real modifică alte noduri și păstrează starea după fiecare tranzacție. Aceste operații pregătitoare nu primesc punctaj. Modelul alege singur operațiile pentru cererea finală.

Condiția principală folosește rolul dintr-o intervenție anterioară. Comparațiile repetă asocierea în mesajul final, o prezintă pentru prima dată acolo, indică direct numele sau folosesc o singură intervenție pregătitoare. Referința principală este distanța de o intervenție în aceeași sesiune lungă. În sesiunea scurtă se schimbă și complexitatea diagramei.

Auditul înregistrează starea, identificatorii nodurilor, intervențiile păstrate și pozițiile efectiv vizibile în intrarea modelului. Istoricul disponibil pentru anularea editărilor nu garantează accesul la sintaxa mesajelor anterioare. Raportați separat vizibilitatea indiciului, editările corecte, perechile complet corecte, refuzurile și erorile de citire sau pregătire. Toate încercările rămân în numitor.
