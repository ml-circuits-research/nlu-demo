# Semantic-goal failure corpus

These inputs retain language understanding failures even when a downstream skill recovers the right answer. Each observation records the reader, preceding messages, syntax, actual semantic goal, intended semantic distinction, executed skill and answer. The manifest digest identifies the shipped build. The two operations in the collision pair have the same operands, so a match on numbers alone cannot distinguish them.

Run `node fails/capture.mjs /tmp/candidate-readings.json` to inspect a new build alongside the original evidence. Review the circuit as well as the answer. New entries should distinguish information lost by semantic formalization from a correct reading for which the tool library lacks a skill.

The workbench's execution trace also offers **Save a reading example**. Describe the intended meaning and download a JSON record with the preceding conversation. Review its contents before contributing it to this directory.

To collect missed cases from a frozen dialogue benchmark, supply its JSON report and the original fixture files. The output retains the session state, syntax, semantic goal, tool outcome, and expected behavior. Each missed case enters review. A missing tool and a faulty semantic goal need different fixes.

```sh
node tests/benchmark.mjs --fixtures tests/fixtures/acceptance-v2.json --out /tmp/acceptance.json
node fails/collect.mjs /tmp/acceptance.json /tmp/reading-failures.json tests/fixtures/acceptance-v2.json
```

[Encyclopedia readings](encyclopedia-readings.json) records the lowercase question about The Night Watch, the conjunction inside the title Pride and Prejudice, and a spelling change to two names. Each entry includes the original input, spell output, syntax circuit, semantic goal and actual tool outcome. These are diagnostic examples for future reader work.
