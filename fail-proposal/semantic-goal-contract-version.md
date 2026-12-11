# Upstream queried-noun contract alignment

This is a producer/consumer version issue, not a proposal to change the upstream analysis or to reinterpret benchmark questions. The separate semantic-goal session should retain its intended representation. Adapt the toolkit boundary and consumers to that representation without discarding information.

Observed on 2026-12-11:

- Upstream `soplang-nlu` commit `ac5d9a2` adds `identity=asked` to its semantic-goal wire schema. A question noun can remain a referenced query wire with its own concept. Its schema documentation gives the fragment `time=$q1` with `@q1 semantic-goal.query concept="year" identity=asked`.
- Toolkit `lib/semantic-goal.mjs` is still pinned to upstream `acff08dbf502dc627c8f81548b8baea0ec113c7b`. Its inlined schema does not declare `identity`. Activating the new producer against that checker can reject an otherwise valid new-format circuit.
- The demo's frozen Node studies currently load older packaged portable reader assets. Those studies do not automatically include a later upstream checkout merely because that checkout is present next to the demo.
- `portableLib` imports shared JavaScript goal rules. Rebuilding that library can incorporate new rule behavior without rewriting the research implementation. Verify actual build provenance, schema/checker parity, model assets and defaults rather than assuming compatibility.

The required consumer behavior is generic: distinguish an asked entity wire from a definite referenced noun, dereference the requested role, retain the noun's class and all modifiers, and preserve the full original circuit. Do not flatten every referenced `year`, `city` or `book` into an untyped `asked` atom, infer an asked value from a noun's mere presence, or special-case one question phrase. Existing bare `asked` roles still need their established meaning. A referenced queried noun is part of the original reading, not a heuristic recovery.

Before adoption, compare the complete current upstream schema and checker with the pinned boundary. Audit consumers that currently compare a role directly with atom `asked`, including property, composition, count, comparison and proposition bindings. Use independently authored circuits and producer-native/portable parity checks, with old-form, queried-noun, definite-noun, modifier and wrong-role controls. Record any unsupported downstream operation explicitly. A Node-only reader rebuild and consumer update can be evaluated together without rebuilding or testing the Pages interface.

Keep the already frozen public panels on their recorded reader/checker revisions. Evaluate the aligned candidate separately on fresh inputs. Do not feed public questions or gold references to the implementation worker, and do not modify the upstream research as a shortcut around a consumer mismatch.
