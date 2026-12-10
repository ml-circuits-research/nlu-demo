# The Australia nickname question returned its official name

Question “What is the nickname of Australia?”

The browser rVSS reader emitted this circuit.

```sop
@g1 semantic-goal.query concept="nickname" possessor="Australia"
```

The released workbench and symbolic intent review both answered “Commonwealth of Australia”. The passage explicitly described it as the official name. The answer therefore does not satisfy the requested nickname relation. The reader retained the correct relation, and the decision to fall back after structured lookup was supported by the observed misses. The error occurred when the passage reader proposed a span for a different relation and the verifier accepted its source identity and literal offsets. [Cited article](https://simple.wikipedia.org/wiki/Australia) · [Contributors](https://simple.wikipedia.org/w/index.php?curid=27&action=history) · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)

The citation was Simple English Wikipedia passage `simplewiki:27:lead`, snapshot `20231101.simple`, source revision `3e1f92c331f318af862b87e2319ed5dc26d80f5d`, UTF-16 offsets 33–58. The source contains the exact returned phrase. Span verification alone cannot establish that the answer has the requested relation to the subject.

The review trace records the definite factual and world-catalog misses, then the actual passage search, extraction and verification calls. This reproducer is a diagnosis fixture. It is excluded from grounding, training and retrieval sources.
