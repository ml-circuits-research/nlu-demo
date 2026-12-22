# Locate missing and incorrect drawing edits

This is an offline diagnosis of the 300 visible development scenes in decomposition90. Every run was already inspected. Only recorded decisions, receipts, annotations and board states enter the analysis. No policy, reader or tool runs here. There is no aggregate quality score.

Run from nlu-demo. The default prints a comparison. Use `--json` for complete summary objects on standard output. Add `--write` to store the summaries and per-message evidence in `benchmarks/webmeet/results/context/execution99/<stage>/`. The first variant is the reference for each paired comparison. Existing files must agree byte for byte.

```sh
node benchmarks/webmeet/scripts/context/execution99/audit.mjs blend86 joint93 components boundary92 goal98 goallookup98
node benchmarks/webmeet/scripts/context/execution99/audit.mjs order74 joint93 whole
node benchmarks/webmeet/scripts/context/execution99/audit.mjs endpoints91 joint93
```

## What the records establish

* The cases and compressed runs are checked against their per-suite hashes. The script rebuilds target ID links across creations and renames from the stored reference. It checks the original pure [grade](../decomposition90/grade.mjs) against every archived hit, exact state, changed flag, wrong value and unwanted change. A strict win still requires exact state and a clean run.
* [choices94](../decomposition90/choices94.py) already counts emitted decisions. This audit links each step's actual calls to local receipt positions including failed, skipped and incomplete operations. The SOP reader parses only serialized executor observations. A changed receipt in a committed step needs a drawing result and a unique object view to count as an exact visible mutation. A failed request immediately repeated and explicitly skipped remains logged, with one candidate attempt for alignment.
* [visitor97](../visitor97/README.md) supplies the supplementary material-error judgment and the author annotation of prior dependencies. An earlier missed goal and another missed goal depending on it constitute evidence of a possible cascade. The association does not establish causation. Unrelated changes, overwrites, missing objects, wrong labels and extra arrows remain separate from omitted goals. The strict grade is unchanged.
* A lookup is usable here when the receipt reports one found object. Preceding lookups in the same step are context for the next edit. The script cannot infer whether the policy consulted them. An unmatched chain with any failed lookup is recorded separately from a chain whose lookups all resolved. Implicit endpoint searches are recorded on their own edit.

## How to read the numbers

`capacity` gives a sequence of independent maximum one-to-one matches within each scene. Start with any distinct attempted write, then constrain its operation family, commitment, field, target and recorded value in turn. For instance, a set operation could address either size or colour, a scale could address size, and a rename must address a label. A single set cannot count twice. Each restriction can change the assignment. These are counts for the canonical effects in this drawing panel. An alternate program can reach a final goal through several calls, or a subsequent call can undo a correct effect. The final state remains authoritative.

For individual goals, `align.mjs` enumerates injective assignments including omissions. It retains all assignments with the most exact committed effect matches, breaking ties first by equal field and subject, then by the presence of either a compatible operation or a subject link, and finally by the number of paired events. No sentence order determines the match. A residual pairing has no subject or operation support. A different operation paired by exclusion could equally be an unrelated change plus an omission. Inspect the saved `basis`, alternatives and event positions before inferring a mechanism.

`reasons` gives one symptom per missing goal, with ties marked uncertain. `intervals` adds the minimum and maximum per scene for each symptom over tied assignments. These are conditional ranges under the alignment method. They are neither confidence intervals nor a decomposition whose endpoints can be added across symptoms. `hints` compares directly comparable named, property, size and endpoint hints to their actual committed object views on uniquely aligned goals. It excludes relative directions, implicit endpoint hints and unsupported residuals. A hint correction is a local observation. It cannot establish what an entire run would have done without that tool behavior.

The number of policy runs may differ from the number of intended changes. A single invocation can correctly issue several writes. More invocations can also cause extra edits. Check strict completions, actual effects, collateral and unclean results together. Paired changes in goal counts report the net difference within each message, so gains and losses inside the same message may cancel.
