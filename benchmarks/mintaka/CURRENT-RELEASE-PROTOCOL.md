# Current release and configured server diagnostic

Select 225 original English Mintaka test questions using the pinned complete release and the existing sampler. Use seed `mintaka-current-release-diagnostic-v12`. Select 25 from each of the nine complexity groups and exclude all 2,475 unique IDs from P1 through P11. Freeze the input and reference checksums before running any arm. The input digest is `fcc0406a77fcc79d155a09b2027ffaa120fb1d743114b1666a64bf4894a9005d`. The reference digest is `a509c2911ddc228feaac21455ae10937c053fc4aadfdbf8bc44b6442d8bcb3dd`. The runner receives only original questions. Keep panel records and references out of inference, feature development, and training.

## Matched evaluation

- **Default Node.** Use host `808f24592c9627b0c98ebaa992141f66bd50c844`, toolkit `9ea294dd70181363d7d95c7817745bc500dcd644`, and the reader packaged at source revision `ba24630b086b0c01219e64bffd33fdb5cda028ac`. Use three workers, automatic reader selection, spelling off, and tolerant interpretation. Start a fresh ordinary workspace pipeline for each question.
- **Configured server.** Use the same runner, source tree, reader, turn controls and budgets. Install precisely the existing P11 complete-source configuration, including the graph, exact-title passage index, semantic property hypotheses, verified complete RDF release, and the typed RDF capability. This bundled comparison tests configured capability exposure. It does not isolate individual data, provider, or operator effects.
- **GPT-2 XL.** Use the existing local Q8_0 checkpoint, `llama.cpp` revision `1579b02545274244eb159d204218d8dfab37baf0`, greedy generation capped at 48 generated tokens, and a fresh single-turn conversation per question. Share the panel with both native arms.

Use the existing common final-answer rubric and fixed local Qwen4-35B-A3B Q4_K_M judge with at most 30 replies per batch and all three existing controls. Preserve both full and useful partial outcomes. Equivalent answers can earn full credit and additional wrong factual statements can disqualify a response. Score final replies independently of which tools ran. Inspect the positives and partials against the references and citations. Preserve exact-match and token overlap as separate diagnostics.

## Failure grouping

Retain selected canonical semantic circuits, native wanted facts and missing prerequisites when exposed, supplied and observed evidence, tool stages, reply citations, and elapsed milliseconds. Report unknown and unmeasured categories explicitly. An accepted circuit does not prove faithful interpretation. Distinguish reading loss from unprojected roles, opaque whole-question intent, missing compatible operator, missing scoped evidence, and bounded search. Evaluate candidate coverage and independently witnessed data prerequisites where receipts permit. A source miss does not establish global absence. A typed source collection can carry incomplete enumeration, unknown membership, or qualifiers that prevent closure. Do not infer completeness from a full archive.

The panel will be diagnostic after this run. Any implementation changes must use source-generated cases or independent evaluation, with no rules fitted to its public questions.
