# Confirmed severe semantic-goal errors

Include a case here when a reviewed trace shows that semantic formalization materially changed or lost the request. Examples include losing an operator or an argument, reversing a role, changing a question to a claim, and emitting an invalid semantic-goal circuit. A later tool may still recover the intended answer. Preserve the original input, spelling and syntax stages, semantic goal, intended meaning, and run identifiers when available.

- [Contextual relation loss](contextual-relation-loss.json) records a follow-up where the syntax retains the relation but the semantic circuit loses it.
- [Arithmetic operator loss](operator-loss.json) preserves eight observations, including different operations with identical operands.
- [Conversational arithmetic](conversational-arithmetic.json) preserves four observations across a two-turn exchange. The intended addition uses the current turn’s operands.
- [Singular term in an indirect definition](singular-noun-in-definition.json) records both readers changing the noun in the question and assigning it plural quantity despite a singular determiner in the original syntax.
- [Confirmed observations in mixed captures](confirmed-formalizations.md) identifies exact rows while preserving the original capture files.

Keep new downloads and benchmark collections in local review until their cause is established. Mixed evidence belongs in the [diagnostic archive](../benchmarks/diagnostics/README.md), which also documents the collection and replay commands.
