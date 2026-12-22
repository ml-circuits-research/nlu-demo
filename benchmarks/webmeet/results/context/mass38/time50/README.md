# End-to-end Chromium session times

The first three visible demo scripts (29 turns in total) and the first ten standalone knowledge questions were replayed in order. The session starts on an empty board for each script and once for all ten facts. Each selected model makes its own calls and retains its own committed history. Contention is possible because the four pworker jobs overlap. The public files are from nlu-demo dcc030b and the candidate builds use wireVM-webmeet 005be44 before the review 50 vocabulary changes.

| Browser log | Load ms | All median ms | p95 ms | Maximum ms | Demo median ms | Facts median ms | Accepted /39 |
|---|---:|---:|---:|---:|---:|---:|---:|
| [Public toolVSS](pages-toolVSS.json) | 1608 | 59 | 643 | 731 | 219 | 50 | 8 |
| [Public wireVSS](pages-wireVSS.json) | 1688 | 115 | 794 | 898 | 268 | 113 | 11 |
| [Balanced toolVSS](balanced45-toolVSS.json) | 1596 | 95 | 824 | 2104 | 285 | 58 | 23 |
| [Balanced wireVSS](balanced45-wireVSS.json) | 1589 | 157 | 898 | 1281 | 281 | 122 | 14 |

The timer covers session.respond from English text through live rVSS, policy, execution, response and board snapshot. Loading is measured separately. The browser received local bytes through Playwright interception. There was no server, internet download, UI animation or translation. Accepted means the session did not reject the transaction. It gives no evidence that the effect is correct. The candidate histories reach only six and eight previous commits. This is a short-session timing sample on one host. No mobile estimate follows from it.

[Worker jobs](jobs.json) · [Timings by panel](summary.json) · [Driver](../../../../scripts/context/mass38/time50.mjs) · [Recount](../../../../scripts/context/mass38/time50.py)
