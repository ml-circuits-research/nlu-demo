# Drawing while a question is open

Visible development diagnostic, registered before VSS inference. These cases are already used individually in development. The inputs are [the 32 drawing cases](../../results/context/continuity/cases.jsonl) from the continuity test and [108 first replies](../../results/context/visitors/preregistration.md) from the same development visitors. Use existing readings, with one unreadable visitor reply retained. Sort visitor IDs by the SHA-256 of JSON [731, ID], cycle through the 32 fixed drawings in file order, so each repeats three or four times. No model is trained on the assignment. Each drawing starts on its own prepared board. The reference changes the visible objects in 31 of the 32 cases. Keep the no-op and count it separately.

For each pair, run the same drawing request on identical boards without an interview and with an initial question posed by the tool. Compare visible objects and bars to the reference, require a committed transaction and an actual model decision. Report focus and pending board state separately. Count refusals, losses and gains, and profile changes during drawing. After the second attempt, use only the state the executor returned, including on rejection. Give the actual visitor reply if its question is still pending. Do not answer a different question. Report correct direction on that dimension, new questions, involuntary board changes and unanswered slots separately. No composite score.

Compare target-copied and target-sum with the two repeated and the two pending controls. Also run the matched uniform and distinct history probes and the previous-argument fits. Each pair is weighted equally. Only 32 distinct drawing commands exist, so repetitions do not imply 108 independent commands. The question, reply and drawing are paired mechanically. The exercise isolates interruptions and does not measure the quality of a coherent conversation.

- Assignment digest `eebd6cccf3c7787e28d6f9178076c42d8e107a0b640994e34d3bf62d545a2b7b`
- Scorer digest `8b58e7618b9f98899fd37b0a8940137a69a929b16946fd0b8d1272d6ece3c84f`

Run `node interruptions.mjs check` for weightless preparation. Run `node interruptions.mjs MODE ARCHIVE OUTPUT.jsonl` via pworker for inference.
