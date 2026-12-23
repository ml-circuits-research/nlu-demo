# Published drawing check

The [GitHub Pages site](https://ml-circuits-research.github.io/nlu-demo/?mode=wireVSS&view=diagram)
deployed from b402913c was read directly with Chromium. No preview, server,
local model substitution or network routing was used. The two screenshots
show a narrow desktop viewport and a wide one. These are not timings from
a phone. The [browser check](../../../../../../tests/pages-drawing.mjs) records
both models, content versions and loaded assets. The browser commanded an
arrow, then an edit to Client. Inspect the object and the edge. The comparison
model coloured the edge. All demonstration prompts here have been seen.

The [build instructions](../../../../../../scripts/staging99/README.md)
were replayed from four detached Git checkouts with shared local object
stores and npm in offline mode. The build used the committed dependency
lock. The resulting stage manifest matched the [pre-release inventory](../staged99-clean/stage.json)
byte for byte. The log replaces the temporary checkout path with a placeholder.
