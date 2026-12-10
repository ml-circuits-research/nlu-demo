# Semantic consumer and native source fallback

The host now consumes registered local semantic lowerings from the
conversation catalog. Each binding can propose a complete, scoped
request or a clarification. Equivalent projections produce one request;
competing requests trigger a clarification. The execution policy checks
registered capabilities. Session claims retain their explicit write
qualification. Source-specific recoveries, supplied passages, checked
proofs, record choices, and continuation keep their existing state
boundaries.

Qualified source questions and valid fallback questions use the same
native planner path, with factual store, attributed catalog and passage
verification behind declared read contracts and prerequisites. The
native host no longer submits `knowledge.lookup-fact` as a catch-all
when another lowering fails. Dictionary senses and typed world
properties are also requested as desired facts. A documented lexical
miss may admit the source intent without naming a fallback provider.
The legacy comparison option retains the old policy for reproducibility.

## Paired workbench evaluation

On December 10, 2026 the spell settings from the fixed 76-turn panel
were replayed through the real Node pipeline with brainVSS. The baseline
was nlu-demo `34808e1` and its checked-in build. A second comparator
was `17623ed` with the already-enabled arithmetic/declarative intent
bundle, isolating the consumer change from the earlier native arithmetic
integration. The fixture input had SHA-256
`ac178e29599124a668961d43782f906c98b6543a5cff46abb54bb380c26a50e9`.

| Result | Prior shipped build | Already-native comparator | Semantic consumer |
|---|---:|---:|---:|
| Strict scored turns passed | 69 / 76 | 69 / 76 | 69 / 76 |
| Executions with correct final answer | 50 / 51 | 50 / 51 | 50 / 51 |
| Unsupported cases with no calls | 20 / 20 | 20 / 20 | 20 / 20 |
| Expected clarifications | 4 / 5 | 4 / 5 | 4 / 5 |
| Runtime failures | 0 | 0 | 0 |
| Abstract requests in the visible trace | 4 | 24 | 28 |

Every final visible reply string matched both baselines. Three dictionary
turns now request attested lexical senses; the actual
`dictionary.define` effect and reply stay the same. One prior direct
public reference path now requests the general native source intent.
That read adds the native factual and catalog attempts before reaching
the same passage verifier. The check did not rename provider calls to
inflate strict parity. The same five route-sensitive solved cases and
two unresolved source-confirmation cases account for the strict misses
across the three builds.

One intermediate build lost the third turn of a numeric replacement
chain. The consumer had copied a plan and accidentally discarded the
continuation's identity-bound proof of lineage. Retaining the original
accepted plan fixed it, and the final paired rerun reproduced the
same result and earlier-reference evidence. The consumer unit test
checks identity-preserving deduplication directly.

Pipeline build hashes were
`8781a34fcfd23d1b9267084287edeedcbcaca336ca103e911ef7237ded044bda`
for the shipped baseline,
`6f2664daffe0346292bcac554479eed91dc940237b8962283c23bccd421faa10`
for the already-native comparator, and
`e2f3dac0a944eb8ed36cc3deeabf32ca7b83992604c0d500bff0fa2d37348c43`
for the candidate. The last source-only refactor relocated the inactive
legacy adapter out of the host; neither the native policy nor the
pipeline changed after the paired run.

## Reproduce

Build the matching goal-to-tool feature branch. Overlay its packaged
agent modules in this feature checkout without altering the checked-in
release assets.

```sh
goal="/path/to/goal-feature-worktree"
npm --prefix "$goal" run build
cp "$goal"/dist/{runtime,knowledge,tools}.mjs docs/build/agent/
cp "$goal/dist/conversation-tools.zip" docs/build/agent/
cp -r "$goal/dist/chunks/." docs/build/agent/chunks/
node --test tests/native-skill-intents.test.mjs
node tests/benchmark.mjs --reader=brainvss --fixtures="$fixtures" --out=/tmp/semantic-consumer-results.json
```
