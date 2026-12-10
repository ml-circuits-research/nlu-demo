# Optional Node source preparation

Use a queue within one server trust boundary and a source-preparation session for each chat that owns a selected passage. The caller supplies pinned reader and semantic-goal package revision strings. The cache key combines those revisions, the configured toolkit path, and the selected source's verified UTF-8 SHA-256 ID. Create a new queue when any of those revisions change.

    import {createSourcePreparationQueue} from './source-preparation.mjs';

    const queue = createSourcePreparationQueue({
      goalToToolRoot: new URL('file:///path/to/goal-to-tool/'),
      readerRevision,
      packageRevision
    });
    const reading = queue.openSession();
    void reading.prepare(selectedSource);
    const supportingExcerptReadings = source => reading.get(source);

For the ordinary workspace Node entry point, pass sourcePreparationQueue alongside supportingExcerpts, corroboratePassages, or both. The workspace agent owns one preparation session for its current immutable passage. It schedules preparation on selection or a following turn and returns immediately on a miss. An explicit precomputed-readings callback retains priority. Strict, unselected, and option-disabled sessions do not schedule annotation. A lower-level caller can supply the callback directly to the existing optional Node passage skill. The callback returns complete immutable sentence ranges or undefined immediately. The caller can run the ordinary path while preparation is unavailable. The queue starts only for an explicitly submitted selected source with an exact matching hash. Passing a different source to prepare releases the session's previous claim; call release on source removal, dispose when the chat closes, and await queue.close on server shutdown. A closed queue releases all ownership and terminates its worker. The queue does not receive questions or answer text. It retains only sentence offsets and verified semantic-goal wires after preparation. The get call reconstructs exact excerpts from the caller's matching selected passage.

The prepare promise resolves to an object with one status. Ready means an atomic, complete assertion array is available for the owned source. Invalid means missing or mismatched source identity, bad Unicode or source text over 10,000 UTF-16 units. Limit means more than 48 sentences or a read result larger than the configured budget. Busy means pending count or bytes reached the queue bound. Timeout means the queue wait or active preparation expired. Cancelled and closed cover lifecycle changes. Error covers a failed or unusable reader response. All non-ready dispositions leave the immediate get call unavailable.

The queue uses one reusable Node worker. Default budgets are eight pending sources, 128 KiB of pending source UTF-16 data, sixteen cache entries, 1 MiB of cached serialized offsets and wires, 256 KiB per result and 64 sessions. Queue wait is bounded at 20 seconds, worker execution at 12 seconds and an unused worker retires after 30 seconds. The caller may set a smaller waiting budget by using the immediate cache read. Repeated prepares for the same owned source share a job. Other sessions explicitly selecting the identical source may join it. Release cancels only that owner, and the last release terminates active work. The queue terminates a timed-out worker and decides with its own monotonic clock before publishing any result.

The worker loads the existing rVSS assets from the local package, with file-only asset requests. It closes the independent language session on each result, including when the output exceeds its budget. Worker heap limits supplement the source and result budgets. Node worker heap limits do not impose a hard process RSS ceiling on the WebAssembly runtime or its model weights. The single-worker limit bounds concurrent model overhead. Queue stats expose counts and configured revision strings for local operations, without source identifiers or text.
