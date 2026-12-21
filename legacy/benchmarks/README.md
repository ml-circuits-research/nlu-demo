# Archived workbench benchmarks

These are the original 20 folders and two shared trace files from [revision 64d6f4c](https://github.com/ml-circuits-research/nlu-demo/tree/64d6f4c/benchmarks). The benchmark files are preserved byte for byte. Use that revision in a separate checkout for old command paths and removed runtime assets. Current work is under [WebMeet](../../benchmarks/README.md).

| Scope | Historical experiments |
|---|---|
| Questions and supplied passages | [Classic](classic/), [SQuAD](reading/), [CoQA](coqa/), [ConvQuestions](convquestions/), [PopQA](popqa/), [Mintaka](mintaka/) |
| Data coverage, source import and graph queries | [Evidence](evidence/), [Catalog facts](catalog-facts/), [World catalog](world-catalog/), [RDF import](knowledge-import/), [Graph relations](graph-relational/), [Graph clarification](graph-clarification/) |
| Conversations, records and tools | [Table dialogue](task-dialogue/), [Mixed tools](heterogeneous-tools/), [Record follow-ups](receipt-continuation/), [Workspace views](workspace-read-views/), [Confirmation](workspace-read-confirmation/), [Recovery](conversational-recovery/) |
| Runtime checks | [Latency](latency/), [Diagnostics](diagnostics/), [Trace utilities](trace.mjs) and [tests](trace.test.mjs) |

Graph relation and clarification tests supply structured semantic targets directly. They measure specific components and cannot establish how well a model interprets English requests.
