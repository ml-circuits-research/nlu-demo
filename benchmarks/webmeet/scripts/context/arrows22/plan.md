# Changing one thing at a time in a drawing

Visible development, written for this audit after inspecting unrelated failures. Twelve hand-authored English forms, each with six single-word labels. Each position is the source and destination twice in the base set. All inputs and scores are fixed before running. No changes to the earlier 300-request set.

* Base, then exchange the two names in the sentence. A successful reversal requires **both** diagrams to be correct.
* Change just the destination in the sentence. The source should stay fixed.
* Keep the sentence fixed. Exchange the target labels on the board while leaving the IDs and geometry fixed.
* Reverse only the storage order. Preserve IDs, geometry, labels and text.
* Keep only the two named objects with the original IDs and coordinates.
* Substitute unfamiliar single-word identifiers in the board and request together. Their novelty in pretraining is unverified.

Use the existing rVSS once per distinct request. Compare interleaved, gain100, wide16 and joint100 for each family. This crosses two existing parameter changes on the same underlying joint policy. Reuse the ordinary executor and original strict scene grader. Inspect the first complete predicted arrow, including rejected attempts. Record whether an arrow was proposed at all, whether both ends are identical, whether it identified the unordered pair, whether it got both ordered arguments right, and whether the complete requested effect was achieved without collateral changes. Separately count identical predicted endpoints under changes that should change them. Failed readings and missing calls earn no credit. Keep every prediction. A sentence may resemble training, and the variants within each family are correlated. No test of free interview dialogue or proof of general competence.
