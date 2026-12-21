# Clutter development cases · R16.1

[English](#english) · [Română](#română)

## English

[requests.jsonl](requests.jsonl) holds 300 original English requests authored by a Codex agent for visible development. Each starts on a different six-node board. There are 50 requests each for foreground colour, renaming, directed arrows, one-step resizing, shape changes and two edits on different targets. The 350 effects use all six target positions (55, 61, 59, 57, 59 and 59 occurrences). Similar names such as “Tray” and “Tray Rack” can occur together. This study isolates drawing clutter. Keep it separate from conversation distance, training and sealed evaluation.

The [fixture module](../../../scripts/context/clutter.mjs) constructs boards on demand. Every case has one common short reference and three placements at each of five sizes, giving 4,800 trials per policy. The placement moves the same block of six nodes among the same unrelated objects. New sizes extend the same stream. Neither the IDs nor the centres of existing objects change. The 35,200 unrelated names come from two lists used solely for fixture geometry and labels. Single and multiword names are present at every expanded size. The six original nodes stay near the spatial centre, so this measures order in the input wires, with a fixed spatial layout.

| Level | Nodes | Object wires | VM state wires | Number of unrelated nodes before the six, early / middle / late |
|---|---:|---:|---:|---|
| short | 6 | 12 | 14 | 0, one reference |
| 256 | 128 | 256 | 258 | 0 / 61 / 122 |
| 1000 | 500 | 1,000 | 1,002 | 0 / 247 / 494 |
| 4000 | 2,000 | 4,000 | 4,002 | 0 / 997 / 1,994 |
| 16000 | 8,000 | 16,000 | 16,002 | 0 / 3,997 / 7,994 |
| 64000 | 32,000 | 64,000 | 64,002 | 0 / 15,997 / 31,994 |

Each object supplies a handle and a view. State also contains a revision and a history wire. Report measured encoder positions separately, including extra syntax, declarations and transaction results. Use a separate configuration with sufficient space for each arm and record actual capacity failures. Use the same reading for all sizes of a request. Keep refusal, wrong scene, reader failure and overflow separate. Pair each expanded outcome with its short result by case ID. The three placements are repeated measures of the same request.

### Runner API

Import from the scripts/context directory in a Node runner. The caller supplies the active runtime, selected model and public reader output. Use a fresh session per trial. The expected effects only go to the grader after prediction. Record actual calls, failures, time and memory separately.

```js
import {cases,conditions,board,grade,casesSha256} from './clutter.mjs'
import {start} from '../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {request} from '../../../../../wireVM-webmeet/wireVMTools/common/inference.mjs'

async function trial(runtime,model,reading,c,condition){
  const before=board({id:c.id,labels:c.labels},condition)
  const actual=await request(runtime,start(before),reading).predict(model)
  const {matches,delta}=grade(runtime.host,before,actual.session.scene,c.expected)
  return {casesSha256,id:c.id,...condition,pass:!actual.error&&matches,
    error:actual.error,calls:actual.calls,decisions:actual.decisions,delta}
}
// cases[0].say is the message. conditions[0] is the common short reference.
```

### Checks on 21 December 2026

Run `node nlu-demo/benchmarks/webmeet/scripts/context/clutter-check.mjs` from the workspace root with Node and unzip available. The [offline checker](../../../scripts/context/clutter-check.mjs) tested every short goal using the typed drawing executor with explicit control literals. All 300 exact scenes passed. The checker rejected every unchanged board and every additional unwanted edit. These checks prove that the actions are available to the executor. No reader or policy ran, so literal extraction and learned action selection remain unmeasured.

For one case all 16 board conditions were compared for block order and immutable object content. The largest board passed the VM state round trip with 64,002 state wires and a check-only working capacity of 70,000. All 35,200 filler names were checked for collisions with core and replacement names. Maximum absolute centre coordinate was 46,800. Maximum node dimension was 312 on a 520-unit grid. Only short boards went through full rendering and edit execution.

The author checked for duplicate prompts after writing the cases. Lowercasing and removing all characters outside ASCII letters and digits gave 300 distinct requests, zero matches with the previous 32 paired requests and zero matches among 848,759 training rows. The training audit covered `*.csv.gz` files under `datasets/{common/assistant,diagram,profiling/assistant,knowledge/assistant}` with a `train` path component or filename beginning with `train`. Only the `text` field on rows with `split=train` was compared. This includes 430,841 historical diagram editor rows. No training generator supplied cases. This check detects normalized exact overlap only.

## Română

Cele 300 de cereri în engleză au fost scrise de un agent Codex pentru dezvoltare. Fiecare pornește de la o diagramă distinctă cu șase noduri. Sunt câte 50 de cereri pentru culoare, redenumire, săgeată orientată, schimbarea mărimii cu o treaptă, schimbarea formei și două modificări pe ținte diferite. Setul măsoară efectul obiectelor fără legătură cu cererea. Păstrați-l separat de antrenare, evaluarea sigilată și măsurarea distanței în conversație.

Modulul construiește diagrama la cerere. Pentru fiecare caz există o referință scurtă și trei poziții ale grupului de șase noduri la fiecare din cele cinci dimensiuni din tabel. Rezultă 4.800 de probe pentru fiecare politică. Identificatorii și coordonatele obiectelor rămân aceleași. Fiecare obiect are două fire, iar starea mai conține versiunea și istoricul. Măsurați separat lungimea efectivă a intrării în model. Folosiți aceeași analiză lingvistică pentru toate variantele unei cereri. Comparați fiecare rezultat cu referința scurtă după identificator. Cele trei poziții sunt măsurători repetate.

Exemplul de mai sus arată cum se separă datele de intrare de rezultatul așteptat. Verificarea locală a confirmat că executorul poate realiza toate cele 300 de obiective pe diagramele scurte, folosind valori explicite de control. Evaluatorul a respins toate variantele fără schimbări și toate schimbările suplimentare introduse deliberat. Diagrama cu 32.000 de noduri a trecut prin codificarea și restaurarea stării. Niciun model nu a fost rulat. Verificarea de suprapunere nu a găsit cereri identice după normalizare în cele 848.759 de rânduri de antrenare comparate.

## SHA-256

| File | Digest |
|---|---|
| requests.jsonl | `9ca48d7ce1d48db94ae1842e7f5c8cf251303af142f4ee91dd75ec79e8b4be40` |
| clutter.mjs | `a638b919913f8b2b0d3ea95d4dd73fa2721cc72c9a5a21a1f239a1207c7c32ef` |
| clutter-check.mjs | `38f471d0ca131db4e45b3c03fba39d973afbbbd0a834241a07220556c158e0b2` |
| boards.mjs, scene difference utility | `d723299c61e30195e8c7d5f0e1d99b7e3d27895db521fa14a63c280e1e2a25c9` |
| runtime.zip, static editor contract | `073c67869678346144c9e1ffd9c20e2dd921b75c5f49db03ff95c4bf6a8d3f90` |
