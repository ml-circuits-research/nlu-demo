# Knowledge, tools and planning

The [reviewed downstream cases](../benchmarks/diagnostics/downstream-obligations.md)
retain valid original semantic goals and replay typed requests against the
original seeded source. Two archived questions reached zero providers. One
was a correct task-count query whose `relation=across` workspace scope was
rejected. The other was a correct recap request whose `beneficiary=user`
was rejected. A third reached the correct fact-list provider and the reply
omitted values already verified in the receipt. These are distinct problems
in admission and presentation rather than missing provider knowledge.

A proposed typed count path selects the existing active-task provider and
reads its verified `total`:

```sop
@task semantic-goal.task concept="task.list" agent=assistant theme=$problem
@problem semantic-goal.info concept="value-record" quantity=1 theme=$status
@status semantic-goal.info concept="value-field" property="status" theme="active"
```

An equivalent provider can meet the same typed obligation. No specific call
order determines success. The archived native typed fixture produced zero
workspace revision changes on the three reviewed reads. A status distribution
can satisfy the bounded recap fixture. A request for a topical narrative
recap would require an additional disclosure and content contract.

The toolkit audit verified 100 isolated default examples, three same-source
table provider stages and the binding availability of individual optional
packs. An optional provider that registers successfully can still lack
executable coverage. The 240-turn WikiSQL experiment obtained one additional
native attempt and no verified answer. That broader sample does not support
promoting the nominal parser. It also does not isolate 204 syntax or planner
defects, because the exact semantic role alignment behind those stops has
not been independently adjudicated. [Quality findings](../QUALITY.md)

The toolkit owns typed intent and provider compatibility, source scoping and
precondition evidence. A rendering failure belongs to the consumer that
displays an accepted receipt. Repair these through declared role, scope and
result contracts in bulk, with positive transfer and no-call controls.
Measure how many faithful goals reach providers, how many tool results are
complete and source-verified, and how many requested results are visible.
