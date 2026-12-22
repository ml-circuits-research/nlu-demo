# Split integrity at 100 training visitors

Run gpu-0589a5d4f136 completed [all visible predictions](visible.jsonl). Its internal training curve then failed the identical-input assertion before the first fit at four training visitors. The original visible data and model settings are unchanged. Run gpu-244593ff3d31 replayed only the successful visible fit and verified byte equality. See [the original run and hashes for every overlapping split](manifest.json) and [the recovery procedure](../../../scripts/context/visible-100.py). There is no internal count curve at this size.

The [separate paired TF-IDF test](../../paired-tfidf/size-100/README.md) also stopped on an exact training reply across partitions. Neither failure was bypassed or counted as zero accuracy.
