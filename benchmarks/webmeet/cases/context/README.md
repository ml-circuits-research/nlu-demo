# Paired drawing edits for context studies

[English](#english) · [Română](#română)

## English

[paired.jsonl](paired.jsonl) contains 32 visible development requests written independently for this study. Each request concerns a fresh board with four existing nodes. The eight topics are ferry travel, film production, a mountain race, pottery, college admissions, a cloud service, railway operations and recycling. Each has one request of each kind.

For each operation, the target occurs twice at each board position, once with a one-word name and once with a two-word name. Each arrow destination position occurs twice. The 128 initial names and eight replacement names are unique across the file.

For a paired comparison, reuse the same ID, request and initial labels in order across context conditions. Start each case independently. Only the board and request belong in the interaction. Keep the expected effect and group outside inference. Record the actual policy calls, resulting state and any input overflow or rejection. These short requests measure whether an edit survives a context change. They cannot by themselves establish performance on long instructions.

| Expected operation | Single requested effect |
| --- | --- |
| `colour` | Change the target's foreground colour to `value` with `tool.draw-set` and `p.colour`. |
| `rename` | Give the existing target the new name in `value` with `tool.draw-rename`. |
| `connect` | Draw one directed arrow from `target` to the existing node in `value` with `tool.draw-arrow`. |
| `grow` | Increase the target by one size step with `tool.draw-scale` and `p.grow`. The JSON value is `null`. |

The author used the public drawing contracts and palette. No training or sealed examples were consulted. Keep these cases for development only.

## Română

Fișierul [paired.jsonl](paired.jsonl) conține 32 de cereri publice de dezvoltare, scrise independent pentru acest studiu. Fiecare pornește de la o tablă nouă cu patru noduri existente. Cele opt teme sunt călătoria cu feribotul, producția de film, o cursă montană, olăritul, admiterea la facultate, un serviciu în cloud, transportul feroviar și reciclarea. Fiecare temă include câte o cerere din fiecare tip.

Pentru fiecare operație, ținta apare de două ori în fiecare poziție de pe tablă, o dată cu un nume dintr-un cuvânt și o dată cu un nume din două cuvinte. Fiecare poziție apare de două ori ca destinație a unei săgeți. Cele 128 de nume inițiale și cele opt nume noi sunt distincte.

La comparația pe perechi se păstrează același identificator, aceeași cerere și aceeași ordine inițială a nodurilor în toate condițiile de context. Fiecare caz pornește independent. Interacțiunea primește doar tabla și cererea. Efectul așteptat și grupul rămân în afara inferenței. Se înregistrează apelurile reale, starea rezultată, depășirile ferestrei de intrare și refuzurile. Cererile scurte arată dacă modelul păstrează editarea la schimbarea contextului. Performanța pe instrucțiuni lungi necesită o măsurare separată.

| Operație | Singurul efect cerut |
| --- | --- |
| `colour` | Schimbarea culorii de prim-plan a țintei în `value` prin `tool.draw-set` și `p.colour`. |
| `rename` | Redenumirea țintei existente cu numele din `value` prin `tool.draw-rename`. |
| `connect` | O săgeată de la `target` spre nodul existent din `value` prin `tool.draw-arrow`. |
| `grow` | Mărirea țintei cu o treaptă prin `tool.draw-scale` și `p.grow`. Valoarea JSON este `null`. |

Autorul a folosit contractele publice de desenare și paleta de culori, fără a consulta exemple de antrenare sau cazuri sigilate. Aceste cereri sunt destinate exclusiv dezvoltării.

## SHA-256

`paired.jsonl` · `4f9105a77bef38cef8deccaa5e941043ca6b1acdf0d465ff479f978e8e64a219`
