# Bulk world knowledge diagnostic

This diagnostic tests whether a fact imported by schema can be reached through an ordinary chat turn. One deterministic hash draw per eligible world gives smaller domains the same representation as larger ones. The question frame is fixed before running either host. Names must have one to three alphabetic words, slot names must be alphabetic, and the underlying observation must have one string or numeric value. Every selected item is retained regardless of the language model’s reading or the uniqueness of its name. The diagnostic receives its reference answers and source lines independently from the pinned package. Only the question enters the runtime.

The primary metric counts a case when the answer contains the expected token sequence and cites the exact upstream path and wire line. A secondary string-match count helps detect incidental matches or answers with alternative provenance. The panel measures a single compositional English frame with spelling disabled. General dialogue accuracy, ambiguity, counterfactuals, and effects of spelling are separate questions.

Run from the demo root with `node benchmarks/world-catalog/evaluate.mjs --reader rvss`. The runner accepts `--assets DIRECTORY` and `--pipeline FILE` to evaluate an earlier host with the same reference rows. Results are observations for reporting. They cannot be used to train the reader or select per-world exceptions.

## First paired run

The previous public host (8f07201) scored 0/33 for both readers on exact source line plus value. With the bulk catalog the rVSS host scored 12/33 and the brainVSS host 11/33. The secondary token-match counts were also 0/0 before and 12/11 after. Sampling by world includes opaque internal slot names and ambiguous unqualified entities. Results measure addressability of the store through the released host. A missing exact source citation can coexist with a correct answer from a different source. One shared success was “What is the symbol of milligram?”, which returned “mg” with the original wire citation.

## Compound-name transfer panel

The second deterministic draw uses a separate seed and requires multiword source names. Run with `--compounds`. Its score uses the same exact value and source-line test and one item per eligible world. Compare identical prompts on the frozen host and the candidate. Report how many identities or prompts overlap the initial panel. Retain all collisions and ambiguities. Development uses the recorded compound-name failure and constructed syntax controls. The new panel is opened only after freezing the candidate.

The frozen compound panel has 27 eligible worlds. With host 65ab72e, both readers scored 0/27. Aligning complete nominal syntax with the semantic owner and attribute (goal-to-tool cdd3f27) raised rVSS to 12/27 and brainVSS to 10/27. Every changed reply contained the expected value and cited the exact source line. One question and entity also occurred in the first panel. Removing that item yields 0→11/26 and 0→9/26 respectively. The original red panda failure is outside this panel. Its replay returned the attributed value with spelling enabled on both readers. [Paired outcomes](compound-results.csv)
