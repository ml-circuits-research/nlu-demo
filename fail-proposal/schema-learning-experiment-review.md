# Focused SG fragment experiment: review checkpoint

## Review target

Learn typed SG-subgraph → subobligation fragments from generated checked
requests and independently verified answers. Train on separate constrained
intersection and group-count lessons; test comparison of counts from two
differently constrained groups. Reference paths and expected answers stay
outside solver inputs. Atomic comparison is installed in both arms before fit.

The current scope and acceptance criteria are in the toolkit's
[single experiment report](https://github.com/ml-circuits-research/goal-to-tool/blob/main/docs/learning/baseline.md).
The extended [supplied proposal](goal-to-tool-schema-learning-proposals.md)
is background, not a list of simultaneous implementation tasks.

## Measured results available now

- Existing scalar arena: no verified outcome gain from whole-graph hints.
  This is a different, earlier experiment; it is not the focused learner result.
- Prerequisite `3744605`: optional selected-effect and accepted-receipt
  provenance. Eleven focused tests pass; the full suite has 1,043 passes,
  11 optional skips and zero failures. This fixes evidence used by learning,
  with no demonstrated new solving capability.
- Focused train/evaluate comparison: not run yet. No success rate is claimed.

## Pre-fit review findings

| Finding | Evidence | Required correction |
| --- | --- | --- |
| Contrasts were counted as distinct requests | Initial manifest had ten SG requests across five world revisions; SG text does not change with revision. Rejected before fit; checksum `cd4de8d7e5404ca2b63ceb41d89d996696c3354711a8882f79979d5fb089d25c`. | Corrected before fit: 40 distinct requests, each with five source contrasts; replacement manifest checksum `f84dbaa78bae2609573852e57c18ab35f6ca1a0a4ef4e5689c81b0c784eeae23`. |
| Possible parallel operator inventory | Draft grammar used an auxiliary signature array alongside SOP declarations. | Derive eligibility, ports, types and effects from the installed contracts. Keep only atomic semantic declarations needed for candidate binding. |
| Count-fragment frontier needs justification | Cutting the enumeration from enumerate→count leaves a one-operation fragment; it does not establish a reusable two-operation counting method. | Show the learned SG capture and contract-backed boundary. Do not relabel a hand-written generalization as learned. Report a limitation if it cannot be derived. |
| List/set semantics could disappear | Collection type is list-shaped, while intersection/count implementations deduplicate. | Explicitly preserve declared set semantics, bounds, source/revision and duplicate behavior through abstraction. |
| Baseline could be mischaracterized | Existing temporal-extremum projection and relation/class cardinality interfaces differ from the proposed numeric composite SG. | Run the real existing projections, preserve shared interpretation in both arms and distinguish unsupported projection from exhausted native search. |

These are design and protocol findings, not semantic-reader failures or
measured causal percentages. The implementation session is addressing them
before fit. Other sessions should review the typed SG captures, fragment
boundaries, contract-derived grammar and baseline fairness first.

## Results and failure artifacts

This checkpoint will link the committed frozen protocol, learned SOP library,
reproduction script and per-case results once they exist. Each case must retain
original SG, source variant, answer, independent verdict, status, timing,
expansions, fragments used and proof. Failure attribution must preserve the
exact pending pattern and distinguish observation from a proposed cause.
Evaluation artifacts are never inference knowledge or training examples.
