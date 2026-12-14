# Acceptance v2 provenance

These 30 turns across 10 dialogues were authored independently of the prior benchmark prompts and before any reader or execution results were inspected for these scenarios. They are a fixed functional acceptance set and must stay outside training, rule authoring, and prompt tuning. Compare implementations against the same committed fixture.

- Country and element expectations use the bundled GeoNames country snapshot and PubChem periodic-table records. They test exact observations and named sources.
- Definitions use the bundled Princeton WordNet 3.1 snapshot. Visible-answer expectations check a relevant gloss fragment, while structured expectations require the headword and source.
- Arithmetic expectations derive from the written inputs. Continuation cases require the previous successful operation with only the new complete operands. Expected tool arguments and exact numeric outputs are specified.
- The workspace, archived turns, and user claims are fictional scenarios. The claim-conflict case preserves both reported values and their user provenance. History counts the visible unsupported turn as unmatched. The question-scope case returns to the local workspace only after the user explicitly names it.
- Ambiguous references and missing operands call for clarification without execution. Unsupported external actions, unavailable predictions, and contradictory instructions call for an explicit stop without tool calls.

The existing scorer supports all expected outcomes in this file. A silent no-goal or runtime failure is recorded as a failure even when no tool ran. The sample tests these scenarios and is not an estimate of broad conversational ability.

The initial independent run is recorded in the [acceptance report](../ACCEPTANCE.md).
Failures were subsequently diagnosed and informed changes to grounding and
knowledge resolution. Later scores on this fixture are regression results.
