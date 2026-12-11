# Confirmed severe semantic-goal errors

Include a case here when a reviewed trace shows that semantic formalization materially changed or lost the request. Examples include losing an operator or an argument, reversing a role, changing a question to a claim, and emitting an invalid semantic-goal circuit. A later tool may still recover the intended answer. Preserve the original input, spelling and syntax stages, semantic goal, intended meaning, and run identifiers when available.

- [Proper-name numeral loss](proper-name-numeral-loss.json) records an actual confirmation turn whose proper-name suffix became absent or a user reference. It also retains the original evaluator verdict and manual correction.
- [Mintaka role and title loss](mintaka-role-and-title-loss.json) preserves six independently replayed severe count, title and relative-clause binding errors from a fresh public sample, including captured syntax and four schema-checked proposals. These are diagnostics from the packaged reader revision, not runtime knowledge.
- [Mintaka reference exception](mintaka-reference-exception.json) preserves a second-panel request that throws in the shared pronoun binder with both readers, including actual stacks, a schema-checked possible reading and independent regression suggestions. No NLU research code was changed here.
- [Inherited scope and tentative sources](inherited-scope-and-tentative-source.json) preserves two actual Node dialogues and independent reader probes where a prior school qualifier or a tentative source title contaminates a person reference.
- [Dialogue references and connective scope](discourse-reference-and-scope.json) records seven reviewed cases and seven control dialogues with both syntax readers. Each case includes a proposed goal circuit. Run `node benchmarks/diagnostics/replay-discourse.mjs` from the demo checkout to compare the current outputs with both captured versions. A changed reading warrants review.
- [ConvQuestions role loss](convquestions-role-loss.json) preserves three development turns with their actual preceding chat replies and expected role constraints.
- [Contextual relation loss](contextual-relation-loss.json) records a follow-up where the syntax retains the relation but the semantic circuit loses it.
- [Arithmetic operator loss](operator-loss.json) preserves eight observations, including different operations with identical operands.
- [Conversational arithmetic](conversational-arithmetic.json) preserves four observations across a two-turn exchange. The intended addition uses the current turn’s operands.
- [Singular term in an indirect definition](singular-noun-in-definition.json) records both readers changing the noun in the question and assigning it plural quantity despite a singular determiner in the original syntax.
- [Confirmed observations in mixed captures](confirmed-formalizations.md) identifies exact rows while preserving the original capture files.

Keep new downloads and benchmark collections in local review until their cause is established. Mixed evidence belongs in the [diagnostic archive](../benchmarks/diagnostics/README.md), which also documents the collection and replay commands.

[Expected semantic-goal proposals](expected-semantic-proposals.json) link the
mixed captures to schema-checked reading proposals and explicit unresolved
constraints. The individual failure fixtures also carry proposed expected
semantic goals. These are reviewed meanings with possible alternative
encodings. For cases whose original meaning survived formalization, see the
[downstream obligation review](../benchmarks/diagnostics/downstream-obligations.md).
