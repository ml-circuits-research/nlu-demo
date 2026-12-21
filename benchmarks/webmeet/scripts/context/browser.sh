#!/bin/bash
set -eu
if [[ -z "${PLAYWRIGHT_PATH:-}" ]]; then source /tmp/profile/browserenv; fi
node nlu-demo/benchmarks/webmeet/scripts/context/browser.mjs
