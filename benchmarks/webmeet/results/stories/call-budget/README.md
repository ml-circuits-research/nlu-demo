# Does raising the call cap affect the released editor?

[Runner](../../../scripts/stories/call-budget.mjs) · [72 inspected development messages](../../../cases/stories/diagram.jsonl) · [toolVSS](toolVSS.json) · [wireVSS](wireVSS.json)

pworker `gpu-b68da38c8f76` used the released 66-operation editors on empty boards. rVSS read each message once. Each editor chose actions, arguments and termination twice, with the cap set to 12 and 100 in memory. All other settings were fixed. The two editor releases have different observation catalogs. toolVSS includes role evidence. Neither uses the separate interview head here.

| Editor | Read | Initial positions | Peak positions | Largest number of attempted calls | Rejections at either cap | Different calls or error between caps |
| --- | ---: | --- | ---: | ---: | ---: | ---: |
| toolVSS e62cf14521a4 | 72 | 113–226 | 254 | 9 | 68 | 0 |
| wireVSS 061e149f3e23 | 72 | 95–160 | 173 | 4 | 60 | 0 |

Neither cap nor the position check was reached. An accepted transaction may still have produced the wrong drawing. This is a paired diagnostic of actual policy choices, not the proportion of correct diagrams. It cannot tell us how a model trained on longer programs would perform. These data are visible development material, never sealed.
