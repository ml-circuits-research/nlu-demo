# Opt-in contextual passage test

The panel contains eight original conversations and four answerable fragment turns. Freeze it before inference. Evaluate the feature branch through the actual local host twice per conversation with spelling and brainVSS, once with the opt-in disabled and once enabled. Start a new supplied-passage session each time. Feed only the human turns and original passage. Check the final rendered tool response for a verified span, unchanged source ID and literal offsets. Report exact matches on the four positives, abstentions on four controls, contextual requests, additional correct answers and regressions. Every contextual request must call only search, extract and verify, once each. Compare the browser checkbox off and on with the same panel. This is a small feature acceptance check.

## Reproduce

Run the Node host acceptance check from the feature checkout:

```sh
node tests/contextual-passage/host.mjs
```

Run the browser check with a locally installed Playwright entry point and Chromium:

```sh
node tests/contextual-passage/browser.mjs /path/to/playwright/index.mjs /path/to/chromium
```

The browser check operates the actual passage settings, checkbox, composer and tool inspector. It serves the feature checkout locally, blocks external requests and tests the marked answer in the rendered source quote. The model assets are already in the checkout.

The feature is off when a passage session starts unless the user checks the option. It only reaches the contextual route after the normal supplied-passage planner declines a complete, syntax-only temporal or spatial fragment. The host verifies the result before rendering, preserves the original quote and offsets, and does not turn a contextual result into a new chain of inferred follow-ups.

## Results

The feature improved exact answers from 0/4 to 1/4 in both the Node host and Chromium. Each mode abstained on all four controls in both runtimes. With the option enabled, each runtime displayed one contextual answer supported by the unchanged original-passage quote. That turn ran one search, one extraction and one verification, with no write calls. The two runtimes showed the same aggregate result. Coverage on this small panel remains limited, so keep the feature off by default pending broader live evaluation.
