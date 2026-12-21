# Original verified editor refits

Pworker job gpu-4d087127ea3a trains toolVSS and gpu-c8fe06daaaff trains wireVSS. Schedule and source hashes are in wireVM-webmeet/PLAN.md and tests/lineage/prepared.json. The archive digests in the training logs identify the quantized exports. The loss is cross-entropy on labeled prefixes, including the STOP choice. It is not a measure of completed user requests. These fits contain no interview head.

The existing development.py replays identical complete histories on each of the five exported passes and the original base model. The original unseen.py selects candidates separately by module using only targets with sentence patterns absent from training. Run scripts/continuity/full-editor.sh as a pworker payload with the strategy name from the workspace root after the fit exits. No automatic publication of weights.
