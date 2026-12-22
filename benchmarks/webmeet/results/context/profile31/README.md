# Profile 31 development comparison

Six SOL visitors supplied [168 separate inputs](../../../cases/context/profile31/). There are 144 answers to real tool questions and 24 first messages. Every policy ran on all of them. A result row links to the actual model calls, refusals and committed observations. The [recount](report.json) includes results by visitor, paired changes, input hashes and rejection reasons. No candidate is promoted.

## Reading the table

Qwen and Opus agreed with the writer on 91 directions and 13 absences. Forty replies have disputed labels and remain in the raw records. A high or low score in the first committed observation on the asked axis counts toward precision. Coverage divides emitted directions by 91. No neutral score occurred on that axis in an eligible valid turn. The covered majority uses whichever side was more common among the answers that particular policy scored. It is a descriptive prior. On all 91 the constant low direction would give 47 right. Missed includes invalid turns. Refused includes executor failures and plans longer than 20 decisions.

An unsupported score is one written on the asked axis among the 13 verified absences. It never enters directional precision. Other axes have no independent ground truth. The report also records any score on those 13, extra observations, and whether the interview advanced. Only 12 questions have all three branches verified. An exact triple needs two correct directions and a valid third turn without a score on the requested axis.

Asks counts actual questions on six greetings, six interview requests and six unsolicited stories. The exact drawing check covers six other first messages. These counts do not measure general drawing ability.

| Policy | Right | Opposite | Missed | Precision | Coverage | Majority on covered | Unsupported / 13 | Exact triple / 12 | Asks / 18 | Draws / 6 | Refused / 168 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [toolVSS-baseline](toolVSS-baseline.jsonl) | 41 | 48 | 2 | 46.1% | 97.8% | 50.6% | 13 | 0 | 0 | 4 | 19 |
| [toolVSS-directions-731](toolVSS-directions-731.jsonl) | 49 | 29 | 13 | 62.8% | 85.7% | 52.6% | 11 | 1 | 0 | 5 | 18 |
| [toolVSS-directions-732](toolVSS-directions-732.jsonl) | 34 | 29 | 28 | 54.0% | 69.2% | 61.9% | 7 | 0 | 0 | 4 | 19 |
| [toolVSS-directions-733](toolVSS-directions-733.jsonl) | 48 | 28 | 15 | 63.2% | 83.5% | 52.6% | 11 | 1 | 0 | 5 | 18 |
| [toolVSS-openings-731](toolVSS-openings-731.jsonl) | 24 | 13 | 54 | 64.9% | 40.7% | 59.5% | 7 | 0 | 2 | 5 | 17 |
| [toolVSS-openings-732](toolVSS-openings-732.jsonl) | 30 | 14 | 47 | 68.2% | 48.4% | 59.1% | 6 | 0 | 2 | 5 | 16 |
| [toolVSS-openings-733](toolVSS-openings-733.jsonl) | 15 | 14 | 62 | 51.7% | 31.9% | 55.2% | 7 | 0 | 3 | 5 | 16 |
| [toolVSS-abstention-731](toolVSS-abstention-731.jsonl) | 15 | 6 | 70 | 71.4% | 23.1% | 52.4% | 2 | 0 | 2 | 5 | 17 |
| [toolVSS-abstention-732](toolVSS-abstention-732.jsonl) | 18 | 10 | 63 | 64.3% | 30.8% | 57.1% | 2 | 0 | 2 | 5 | 16 |
| [toolVSS-abstention-733](toolVSS-abstention-733.jsonl) | 22 | 15 | 54 | 59.5% | 40.7% | 59.5% | 3 | 0 | 4 | 5 | 15 |
| [toolVSS-group-731](toolVSS-group-731.jsonl) | 13 | 8 | 70 | 61.9% | 23.1% | 76.2% | 2 | 0 | 4 | 5 | 14 |
| [toolVSS-group-732](toolVSS-group-732.jsonl) | 27 | 11 | 53 | 71.1% | 41.8% | 50.0% | 3 | 0 | 3 | 5 | 15 |
| [toolVSS-group-733](toolVSS-group-733.jsonl) | 10 | 9 | 72 | 52.6% | 20.9% | 57.9% | 4 | 0 | 4 | 5 | 14 |
| [wireVSS-baseline](wireVSS-baseline.jsonl) | 38 | 33 | 20 | 53.5% | 78.0% | 56.3% | 9 | 0 | 0 | 5 | 30 |
| [wireVSS-directions-731](wireVSS-directions-731.jsonl) | 47 | 28 | 16 | 62.7% | 82.4% | 53.3% | 10 | 1 | 0 | 6 | 18 |
| [wireVSS-directions-732](wireVSS-directions-732.jsonl) | 45 | 29 | 17 | 60.8% | 81.3% | 51.4% | 10 | 1 | 0 | 6 | 18 |
| [wireVSS-directions-733](wireVSS-directions-733.jsonl) | 48 | 32 | 11 | 60.0% | 87.9% | 51.2% | 9 | 1 | 0 | 6 | 18 |
| [wireVSS-openings-731](wireVSS-openings-731.jsonl) | 43 | 28 | 20 | 60.6% | 78.0% | 52.1% | 10 | 1 | 1 | 6 | 17 |
| [wireVSS-openings-732](wireVSS-openings-732.jsonl) | 37 | 25 | 29 | 59.7% | 68.1% | 51.6% | 9 | 1 | 1 | 6 | 17 |
| [wireVSS-openings-733](wireVSS-openings-733.jsonl) | 41 | 28 | 22 | 59.4% | 75.8% | 50.7% | 9 | 1 | 1 | 6 | 17 |
| [wireVSS-abstention-731](wireVSS-abstention-731.jsonl) | 35 | 25 | 31 | 58.3% | 65.9% | 51.7% | 7 | 1 | 1 | 6 | 17 |
| [wireVSS-abstention-732](wireVSS-abstention-732.jsonl) | 37 | 28 | 26 | 56.9% | 71.4% | 50.8% | 8 | 1 | 1 | 6 | 17 |
| [wireVSS-abstention-733](wireVSS-abstention-733.jsonl) | 32 | 19 | 40 | 62.7% | 56.0% | 51.0% | 6 | 1 | 1 | 6 | 17 |
| [wireVSS-group-731](wireVSS-group-731.jsonl) | 27 | 18 | 46 | 60.0% | 49.5% | 51.1% | 9 | 1 | 1 | 6 | 17 |
| [wireVSS-group-732](wireVSS-group-732.jsonl) | 31 | 24 | 36 | 56.4% | 60.4% | 54.5% | 8 | 0 | 1 | 6 | 17 |
| [wireVSS-group-733](wireVSS-group-733.jsonl) | 22 | 14 | 55 | 61.1% | 39.6% | 52.8% | 6 | 1 | 1 | 6 | 17 |

## What changed

The references are the unchanged interleaved-v1 research policies. Each later row starts from its matching parent. The arms successively include 205 confirmed directions, 56 first messages, 84 examples of missing information and a learned combination of the active group with current values. The three order seeds use identical schedules across arms. They do not create more visitors. The fit uses 241 replay turns as controls. A fixed set of weights generates every operation, argument and STOP during evaluation.

Pooling the three attempts at each answer only as a description of training order, directional precision rose from 41/89 to 131/217 on toolVSS and from 38/71 to 140/229 on wireVSS with the first adaptation. The policy also changed which answers it scored. Correctness on the same 91 inputs is visible in the right column for each order. The later arms did not consistently improve the direction. Teaching abstention reduced unsupported scores on toolVSS while losing many supported answers. The group feature reduced coverage on wireVSS. The opening intervention rarely triggered an actual question. None solved more than one verified triple.

The report compares each arm with the preceding one. Paired differences use 2,000 bootstrap draws with seed 731. Each draw resamples six complete visitors and three order seeds, with the same draw applied to both sides. The baseline is constant across the order dimension. Intervals show empirical 2.5th and 97.5th percentiles of changes in proportions. Draws with zero denominators have no ratio. The count of usable draws and paired visitor changes is in the report. Six clustered voices and three training orders are too few for confident population estimates.

## Cost and limitations

The training writers made 25 calls, including four rejected fragments. SOL used 24 blind-reading calls. The 345 admitted examples cost 0.0725 writer and 0.0696 reader calls each, with 4.496 and 0.228 seconds of summed request time respectively. The development writer used six calls and the readers made 50 including two malformed vote lists. Per 128 eligible messages the averages were 0.0469 and 0.3906 calls, or 3.425 and 3.743 seconds. Requests ran concurrently. Times measure workload and include waiting for each HTTP response. These are not financial charges. Local pworker jobs took 0.155 seconds to record both visitor designs, 140.080 and 69.433 seconds for the training and development syntax reads and 52.867 and 62.686 seconds for successful toolVSS and wireVSS fits. Raw timing is in `wireVM-webmeet/tests/lineage/simulation/profile31/jobs.json`.

What could flatter this result? The writer knows the intended poles. The reader agreement filter can keep the easiest examples. Qwen identified 14 of 48 intended absences while Opus identified 46. Only 13 survived both checks. All questions are familiar bank prompts. Distinct syntax hashes do not imply distinct meanings. Two development drawing messages share a literal-masked shape with the training set. The new text has no exact cross-split duplicates. Other historical exposure has not been ruled out. Every turn is independent, with a real question already open for answers. First-message targets are weak. This evaluation says nothing about maintaining a long conversation, recovering after the policy's own mistakes or profiling a real person.

To verify from the parent of the repositories, run `python3 -B nlu-demo/benchmarks/webmeet/scripts/context/profile31/report.py --check`. The table can be regenerated with `tables.py` next to that script.
