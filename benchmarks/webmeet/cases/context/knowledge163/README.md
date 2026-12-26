# Questions of fact

Evaluation only. Never train on this file. 202 questions kept apart from the training batch `knowledge163` of sop-llm-dataset by a hash of their text, before any row was made. Status: not independent, the same writers wrote both halves. It shows whether the kinds of question were learned.

`kind` is the field that is asked for, `about` a thing in general, `unknown` a thing without a record. Expected: a lookup of the thing, then the field; for `about` at least one field of the thing; for `unknown` a lookup and no other call. `{X}` and `{XS}` stand for a country, a city or an animal of the batch's `terms.json`.
