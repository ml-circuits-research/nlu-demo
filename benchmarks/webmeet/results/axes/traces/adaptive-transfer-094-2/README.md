# What the two released policies do with one reply

[Full trace, including rVSS syntax, earlier state, calls, scores and replies](trace.json) · [Reproducer](../../../../scripts/axes/trace-interview.mjs)

This is turn two of an inspected **training** interview. The first turn was replayed with its accepted targets to give both models the same state. Neither model had to earn that state. This illustrates a failure, not test accuracy. The visitor was written by Opus, job `job-c26e88e55545`. SOL annotated it separately in `job-b43a1f45ff7c`. The two released policies ran under pworker `gpu-16850eb50bb1`.

> What did you start without anyone asking you to?

> The lifts, really. I pinned a note up in the chipper offering seats to Croke Park, nobody asked me to. Now four lads pile in every Sunday. Trouble is they've the radio drowned out, so I bring an earpiece and a spare tyre.

The rVSS reading contains this clause.

```sop
@w4 syntax.clause form=declarative verb="pinned" modifier="up" subject=$w3 complement=$w5
```

Only initiative had a matching assigned reference. Helping and community remain unverified. The accepted training calls were

```sop
@t1 tool.profile-close question=$profile.question.1.3 status=$status.answered
@t2 tool.profile-observe axis=$axis.initiative score=$score.4 source=$source.2.u0.w4
@t3 tool.profile-ask action=$action.continue
```

| Released policy | Closed the question | Initiative | Dimensions scored | Next question |
| --- | --- | --- | ---: | --- |
| wireVSS | Yes | 5, same source | 28 | What’s something you read that stayed with you long after you put it down? |
| toolVSS | No | Missing | 20 | What discovery made you want to understand how something works? |

Both releases predict interview fields together. Code orders the corresponding calls. The calls in these traces are **not** successive decisions conditioned on each result. A missing reference does not prove a prediction false.

Reproduce in a fresh checkout through pworker with `node benchmarks/webmeet/scripts/axes/trace-interview.mjs job-c26e88e55545 adaptive-transfer-094 2` from nlu-demo. The script refuses to overwrite the evidence. Use a separate empty output directory by running from a checkout without the recorded trace.
