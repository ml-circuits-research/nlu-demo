# Interview v3

The only experimental change from [v2](../interview-v2/) is a learned count of observations from 0 to 54. Both models used the same visible data and development selection. [Training](training.json) ran via pworker gpu-27db02ffcc23. The [browser](browser/browser.json), [toolVSS](browser/toolVSS.jsonl), [wireVSS](browser/wireVSS.jsonl), [support](support.tap) and [mobile](mobile.log) records are from gpu-160e26e85294. Each candidate ran in an isolated copy with the learned count decoder and a manifest pointing to its own weights.

After five replies, toolVSS agreed with the reference direction on 22 of 50 dimensions scored out of 378 possible. wireVSS matched 5 of 17. The mobile check stopped when wireVSS produced no chart update. toolVSS did not run in that check. We kept both results out of the public chat.
