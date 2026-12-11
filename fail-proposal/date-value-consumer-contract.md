# Exact calendar values at the semantic-goal boundary

The month-name component portion now has a reusable pure calendar capability
and native query binding in toolkit `5b51072`. On the same 12 authored readings,
four now produce verified finite-source answers with unchanged original
circuits. A fresh 16-reading check gives eight verified answers, two explicitly
unresolved impossible dates and six unsupported forms. These are bounded
authored checks, not public QA results. Literal ISO-day input to the toolkit
still works directly. The unresolved producer shapes below remain open.

An exploratory check used the pinned `a83e942` rVSS and brainVSS readers on six
authored questions. Both the pinned form checker and the synchronized toolkit
checker accept all 12 recorded circuits. The collection-extremum projector
establishes none of the 12 exact day constraints. This is a downstream
admission gap with an unresolved date-representation question.

One authored probe was “Which is the earliest report that Linden Research
published since 2020-01-01?” The pinned rVSS circuit was:

```sop
@g1 semantic-goal.query concept="report" property=$i1 most="early"
@i1 semantic-goal.info concept="publish" tense=past agent=$q1 theme=$g1 time=$i2
@q1 semantic-goal.query name="Linden" name="Research"
@i2 semantic-goal.info concept="subtract" relation=since theme=2020 theme=1 theme=1
```

The relative backlink is accepted by the pinned checker. The current typed
projector has no declaration establishing that this time node denotes a
calendar day. Other authored readings contained month-name and numeric
properties. A separate gap concerns extremum scope when the ordering modifier
appears on a linked event. Form validation alone establishes neither intended
calendar meaning nor executable ordering semantics.

The intended day in the example is 2020-01-01, with an inclusive lower bound on
the publication date. Ask the producer session which explicit semantic wire
shape warrants that meaning. Once agreed, a checked declaration or pure
calendar-value operator can yield an exact day and a proof reference to the
original time wire. The comparison consumer should retain the original
operator, event attachment, and other criteria. Test distinct valid days,
leap-day handling, impossible dates, year-only precision, and an ordinary
subtraction expression as an independent negative control. Unresolved
representation or attachment leaves the requested constraint open.

This authored diagnosis makes no severe reader-error determination. It is
review material outside inference and training.
