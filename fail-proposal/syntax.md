# Syntax reading

The [arithmetic captures](../fails/operator-loss.json) and
[paired reader replay](../benchmarks/diagnostics/reader-comparison.md) preserve
syntax and semantic-goal outputs. For subtraction, an observed syntax relation
has `marker="minus"` and links the first operand to the second. It is available
to the next reader stage. One multiplication reader instead treats "times" as
a nominal head with an unmarked relation. Its paired reading preserves an
operator relation. This is a confirmed structural contrast for that input.
The downstream arithmetic fallback can solve both, so final success alone
does not establish syntax accuracy.

A plausible upstream target retains both arguments, their order and the
operator reading, in the existing dialect:

```sop
@main syntax.clause form=interrogative verb="is" complement=$asked subject=$left
@asked syntax.nominal head="What"
@left syntax.nominal head="22"
@op syntax.relation marker="times" from=$left to=$right
@right syntax.nominal head="7"
```

The larger original Natural Questions error capture includes seven cases with
some syntax and absent semantic output. The retained syntax opens several
possible explanations. In an unfinished cloze, a reader could either preserve
an unresolved slot or request clarification. Those seven alone do not isolate
seven syntax defects. [Original NQ audit](../benchmarks/diagnostics/nq-runtime-audit.md)

Bulk remedy for upstream syntax maintainers: group contrast sets by attachment,
coordination, WH scope, quantification and name spans; preserve every original
token and verify role traces across both readers. Include ordinary literal
uses of operation words, paraphrases, competing referents and exact spelling.
Use complete independent VerbNet frames and reviewed grammar examples to
support evaluation. Frame data should not override the observed written text.
