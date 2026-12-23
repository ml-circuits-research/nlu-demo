# Where wireVSS loses directed arrows

This is a visible development measurement on the archived joint93 predictions.
[The protocol](PROTOCOL.md) predates these joins. These drawings have been
inspected. None of the counts estimates performance on unseen messages.

**On the blank sketches the dominant failure is a missing node.** In
sketch139, paths100 delivered 389 of 6,900 observed requested arrows. At
least one name was missing for 5,792. Of the 1,108 requests for which both
names were on the final board, 49 had only the reverse and 670 had neither
direction. Even perfect binding with those same node identities could not
repair the other 5,792 arrows. The condition depends on this specific
trajectory. A new policy may create different names.

## What the original runs did

Each cell in the last four columns counts asked arrows. A proposal is the
policy's recorded pair of IDs, resolved to names in the actual prefix. A
retained view is a changed receipt with a linked edge in a part that did
not roll back. A final hit requires a fresh edge in the returned scene.

| Panel and model | Assigned | Observed | Proposed exactly | Retained exactly | Final hit | Missing one or both labels |
|---|---:|---:|---:|---:|---:|---:|
| networks115 paths100 | 4,148 | 4,083 | 1,849 | 2,005 | 2,003 | 941 |
| networks115 paths118 | 4,148 | 4,083 | 1,768 | 1,919 | 1,919 | 1,042 |
| sketch139 paths100 | 7,112 | 6,900 | 289 | 389 | 389 | 5,792 |

For paths100 on networks115, 158 goals absent from its literal ID proposals
were present at the end, and four proposed goals were lost. On sketch139
the corresponding counts were 105 and five. This is a paired comparison of
two observations, without attributing each difference to one tool rule.
For a closer intervention count, networks115 had 207 arrow calls with IDs
different from their own verified view. Of these, 161 moved from an
unrequested pair to a requested pair, and three moved the other way. A
single action can be repeated, so these are call counts.

In networks115 the observed initial availability breakdown was 382 hits
of 1,306 goals with neither endpoint present, 231 of 631 with one, and
1,390 of 2,146 with both. These denominators concern the requested pair,
including mixed requests where only some nodes have to be created.

## Both ends, one end and no attempt

The next table counts asked arrows with a definite individual proposal
class under the protocol. No attempt requires a turn with zero recorded
arrow choices and no incomplete arrow decision. Other goals can remain
unserved in turns with proposals. A self attempt means the two raw IDs
are equal. Reverse means two correct identities in the wrong order.

| Initial proposals | Both right | Reverse | One role right | Same ID | No attempt | One wrong role only | Neither label | Ambiguous | Unresolved | Other goal served | Unattributed |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| networks115 paths100 | 1,849 | 319 | 165 | 226 | 433 | 43 | 2 | 331 | 0 | 584 | 131 |
| networks115 paths118 | 1,768 | 311 | 190 | 310 | 310 | 47 | 3 | 369 | 0 | 567 | 208 |
| sketch139 paths100 | 289 | 147 | 515 | 169 | 2,788 | 188 | 65 | 553 | 16 | 835 | 1,335 |

“One wrong role only” means one name is shared but is on the wrong side,
and the other requested name is absent from that pair. In tied allocations,
the count of correct matches within a turn can be known without knowing
which goal received a partial match. On networks115 paths100, the optimal
allocations contain 231 one-role matches and 311 self matches overall.
Only 165 and 226 are invariant on each individual goal. On the returned
board there are 251 one-role matches across turns, of which 181 have a
definite goal. The per-turn results and every tied option are archived.

The number of self-loop **calls** is a different quantity. On networks115
paths100 made 3,417 arrow calls, including 384 terminal retries. Of the
3,033 remaining calls, 399 had the same ID twice and 390 of these were
refused. This includes 17 same-ID proposals on remarks that requested no
edge. Paths118 had 498 self attempts and 496 refusals after setting aside
487 retries. On sketch139 paths100 had 523 self attempts and 518 refusals
after separating 508 retries. Four incomplete arrow records were retained
as unresolved evidence. None was converted to a definite no-attempt.

## Repeated names are confounded with structure

Both endpoints have at least one exact spelling in this table. The first
split uses the requested graph. The second uses exact full-message SOP
intervals. A shared endpoint can appear once in the reading. A single
requested arrow can have several mentions. Entries are final hits out of
observed goals.

| Endpoint belongs to another goal | Either name repeated in SOP | networks115 paths100 | networks115 paths118 | sketch139 paths100 |
|---|---|---:|---:|---:|
| No | No | 408 / 582 | 401 / 582 | 27 / 347 |
| No | Yes | 79 / 176 | 78 / 176 | 41 / 214 |
| Yes | No | 2 / 7 | 0 / 7 | 44 / 1,532 |
| Yes | Yes | 1,514 / 3,307 | 1,440 / 3,307 | 277 / 4,745 |

In networks115 every observed multi-arrow goal shares an endpoint with
another requested arrow. Of those 3,324 goals, 3,307 have repeated names
and only seven have two exact single mentions. The remaining ten lack an
exact endpoint spelling. Here a graph-sharing effect cannot be separated
from the number of edges. Sketch139 has a larger shared-and-once stratum
but starts empty throughout. Using the score on repeated names alone would
hide the performance on simpler goals.

## Paired check on another model

The historical and the later base145 recordings of paths100 agree on all
4,083 observed directed-hit bits, despite six source-hash changes. The
base145 and paths118 runs share the recorded executable and policy settings.
They differ in weights. Paths118 is an available comparison, separate from
the proposed training experiment with distinct occurrences.

* Against base145, paths118 gained 241 hits and lost 325. Among the goals
  with both names present on both returned boards, 185 were gained and
  211 lost. A further 56 hits appeared when both endpoints became available,
  and 114 were lost when one disappeared. These associations explain the
  bookkeeping of the net change. They do not identify the causal operation.
* With both names mentioned once there were 31 gains and 40 losses. With
  either name repeated, 210 gains and 285 losses. No claim about the effect
  of repetition follows from those different group sizes and graph shapes.
* Across the 1,776 observed edit requests, clean semantic successes fell
  from 608 to 585. Success on 494 remarks rose from 390 to 429. Combining
  these would produce 998 to 1,014 and obscure the decline in drawing.
  Paths118 had one recorded loss of existing objects and one blocked
  transaction. Paths100 had neither.
* On 2,155 observed sketch139 assignments, paths100 produced all requested
  arrows on 68 and a proper nonempty subset on 236. Only 48 achieved full
  clean semantic success. The archived grades report 2,608 extra nodes,
  1,482 extra arrows and 1,629 turns with unwanted changes.

## Reproduction and limits

[The commands](README.md) reproduce the two reports from the original
request, trace and score packets. The runs were read after their grades
were available. The 65 unobserved networks115 edges correspond to 27
missing messages and ten reading errors. The 212 unobserved sketch139
edges correspond to 48 missing messages, 11 reading errors and one runtime
failure. Both populations retain failed teacher replays.

| Evidence under wireVM-webmeet/runs | SHA-256 |
|---|---|
| rectangle108/networks115/endpoints150-a/summary.json | `1f0008a86a02feb4b2806da7323e8c3ae282d2cdb131e7f670c6fd637c97b353` |
| rectangle108/networks115/endpoints150-a/rows.jsonl.gz, decompressed | `c3ebd1b50661c98f1104ed3a848adf433b237ded0840b18c47c5ffb6d4fb29dc` |
| sketch139/endpoints150-a/summary.json | `09c19d1a4b961180064a1cc5f91bcdb1fa7d1f40cafa7cb463c1941cc9c1b125` |
| sketch139/endpoints150-a/rows.jsonl.gz, decompressed | `cd2475990dae4876fca6bb3ec95c77e7e40a2a51413b489f3c22104d7677d521` |
| paths100 wireVSS weights | `32f9f36eaaa8ffaf6dcc1888560261f54a22dced18552aa6a6ed3c1babdfd7c7` |
| paths118 wireVSS weights | `e69dc4266147fb34d6ceeb9c70a959110f2a4bd53059b24aa50de6caf04629dd` |

### What might flatter the results

Allocation deliberately gives priority to the most compatible pair. A hit
on an individual arrow can coexist with destructive changes elsewhere.
A relationship between a selected object and a mention cannot be inferred
from spelling alone. One writer can contribute several related requests.
The pending occurrence-only and directed-supervision arms require their
own archived predictions on the same cache before a claim about them is
possible.
