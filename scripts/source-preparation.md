# Optional Node source preparation

Ordinary tolerant Node workspace sessions enable the two optional passage reads for a genuinely selected user passage, including inline passage submission. The default uses worker preparation and returns the ordinary reply immediately when preparation is unavailable. Strict sessions, ordinary chat without a selected passage and older toolkit installations without the optional providers keep their existing paths.

When neither passage flag is supplied, the workspace route opens a shared preparation lease only after source selection. Explicit corroboratePassages or supportingExcerpts flags select those capabilities as before. Explicit reads without a queue or prepared callback still use their experiment's on-demand path. Pass sourcePreparationQueue: false to turn off the automatic path, and supply your own sourcePreparationQueue to reuse a caller-managed worker. Explicit corroborationReadings or supportingExcerptReadings take priority over preparation.

The automatic queue is shared by one resource collection and toolkit root. It derives the revisions from the installed rVSS bundle, model and rule assets, and the actual semantic-goal and selected-source validator files. No Git checkout is required. The selected source's SHA-256 ID and those revisions identify each cached preparation. Closing the final workspace pipeline releases the pooled worker. Separate resource collections are independent. Use a new resource collection after changing the installed assets in a running process.

For direct queue use within a server trust boundary, the caller supplies pinned reader and semantic-goal package revision strings. Create one preparation session for each chat that owns a selected passage.

    import {createSourcePreparationQueue} from './source-preparation.mjs';

    const queue = createSourcePreparationQueue({
      goalToToolRoot: new URL('file:///path/to/goal-to-tool/'),
      readerRevision,
      packageRevision
    });
    const reading = queue.openSession();
    void reading.prepare(selectedSource);
    const supportingExcerptReadings = source => reading.get(source);

A lower-level caller can supply the callback directly to the optional Node passage skill. The callback returns complete immutable sentence ranges or undefined immediately. The caller can run the ordinary path while preparation is unavailable. The queue starts only for an explicitly submitted selected source with an exact matching hash. Passing a different source to prepare releases the session's previous claim; call release on source removal, dispose when the chat closes, and await queue.close on server shutdown. A closed queue releases all ownership and terminates its worker. The queue does not receive questions or answer text. It retains only sentence offsets and verified semantic-goal wires after preparation. The get call reconstructs exact excerpts from the caller's matching selected passage.

The prepare promise resolves to an object with one status. Ready means an atomic, complete assertion array is available for the owned source. Invalid means missing or mismatched source identity, bad Unicode or source text over 10,000 UTF-16 units. Limit means more than 48 sentences or a read result larger than the configured budget. Busy means pending count or bytes reached the queue bound. Timeout means the queue wait or active preparation expired. Cancelled and closed cover lifecycle changes. Error covers a failed or unusable reader response. All non-ready dispositions leave the immediate get call unavailable.

The queue uses one reusable Node worker. Default budgets are eight pending sources, 128 KiB of pending source UTF-16 data, sixteen cache entries, 1 MiB of cached serialized offsets and wires, 256 KiB per result and 64 sessions. Queue wait is bounded at 20 seconds, worker execution at 12 seconds and an unused worker retires after 30 seconds. The caller may set a smaller waiting budget by using the immediate cache read. Repeated prepares for the same owned source share a job. Other sessions explicitly selecting the identical source may join it. Release cancels only that owner, and the last release terminates active work. The queue terminates a timed-out worker and decides with its own monotonic clock before publishing any result.

The worker loads the existing rVSS assets from the local package, with file-only asset requests. It closes the independent language session on each result, including when the output exceeds its budget. Worker heap limits supplement the source and result budgets. Node worker heap limits do not impose a hard process RSS ceiling on the WebAssembly runtime or its model weights. The single-worker limit bounds concurrent model overhead. Queue stats expose counts and configured revision strings for local operations, without source identifiers or text.
