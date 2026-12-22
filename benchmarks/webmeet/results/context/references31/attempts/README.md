# Fixture preparation attempts

- pworker gpu-dc88ae8a2e14 prepared the 144 input readings and stopped at the first pre-inference scene audit before any policy ran. Reconstructing nodes through the SOP codec changed the order of fields inside each node. Byte-level JSON differences were not sufficient to identify an edit. The original scripts, readings, empty fixture stream and failure log are retained.
- pworker gpu-561c574c3867 added a deep structural assertion and canonical property order for the scene hash. The 144 text readings match the previous attempt exactly. The [complete fixture audit](../fixtures.jsonl) covers every pair under all three input conditions. No test utterance, target or frozen scoring rule changed.
