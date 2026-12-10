# Schema-Guided Dialogue

Utterances in this directory are from the official test split of
[Schema-Guided Dialogue](https://github.com/google-research-datasets/dstc8-schema-guided-dialogue)
by Abhinav Rastogi, Xiaoxue Zang, Srinivas Sunkara, Raghav Gupta and Pranav Khaitan,
published by Google Research. They were selected from the
[WebMeet dataset's holdout export](https://github.com/ml-circuits-research/webmeet-dataset/tree/6ac7f6fdffff3da40c217e4377e34a77de55a888/corpus-annotations/eval/sgd)
at revision `6ac7f6fdffff3da40c217e4377e34a77de55a888`, which normalises whitespace
and checks for word-for-word overlap with its training corpus. Each selected
customer turn keeps its source ID. The benchmark omits the source system
turns and adds domain and expected-behavior annotations for this application.

These fixtures are licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
See [LICENSE](LICENSE). The utterances evaluate unsupported requests and
cross-domain follow-ups in this particular catalog.
