# Semantic-goal failure corpus

These inputs retain language understanding failures even when a downstream skill recovers the right answer. Each observation records the reader, preceding messages, syntax, actual semantic goal, intended semantic distinction, executed skill and answer. The manifest digest identifies the shipped build. The two operations in the collision pair have the same operands, so a match on numbers alone cannot distinguish them.

Run `node fails/capture.mjs /tmp/candidate-readings.json` to inspect a new build alongside the original evidence. Review the circuit as well as the answer. New entries should distinguish information lost by semantic formalization from a correct reading for which the tool library lacks a skill.
