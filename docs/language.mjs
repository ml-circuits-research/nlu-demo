// Re-read a turn with another validated syntax candidate in the same context.
// Replay uses the selected circuits cached for previous turns, without rerunning
// their syntax readers. A tentative interpretation never changes earlier turns.
export async function createLanguage(name, resources) {
  const nlu = await import('./build/nlu/soplang-nlu.mjs');
  if (!resources.readers.has(name)) {
    resources.readers.set(
      name,
      await nlu.createReader({strategy: nlu[name], readings: 3})
    );
  }
  const engine = resources.readers.get(name);
  const history = [];
  let session, queue, records;
  function open() {
    return nlu.createGoalSession({
      strategy: nlu.goalRules,
      reader: {
        async propose(text) {
          if (queue) {
            const saved = queue.shift();
            if (saved?.text !== text)
              throw Error(
                'The selected syntax does not match its saved context.'
              );
            return saved.reading;
          }
          const reading = await engine.propose(text);
          records.push({text, reading});
          return reading;
        }
      }
    });
  }
  session = await open();
  async function replay(turn, target) {
    queue = turn.records.slice();
    try {
      return await target.send(turn.text);
    } finally {
      queue = null;
    }
  }
  const syntaxOf = (turn) =>
    turn.records.flatMap((r) =>
      r.reading.candidates.slice(0, 1).map((c) => c.sop)
    );
  return {
    async read(text) {
      records = [];
      const result = await session.send(text);
      const turn = {text, records};
      history.push(turn);
      return {
        ...result,
        syntax: syntaxOf(turn),
        unread: records
          .filter((r) => !r.reading.candidates.length)
          .map((r) => r.text)
      };
    },
    async alternatives() {
      const current = history.at(-1),
        options = [];
      // Preserve all previous context. Bound the cost of speculative replay.
      if (history.length > 16) return options;
      for (const [piece, record] of current.records.entries()) {
        for (const candidate of record.reading.candidates.slice(1)) {
          if (options.length === 2) return options;
          const alt = await open();
          for (const past of history.slice(0, -1)) await replay(past, alt);
          const selected = current.records.slice();
          selected[piece] = {
            text: record.text,
            reading: {
              ...record.reading,
              candidates: [candidate],
              hints: undefined
            }
          };
          const turn = {text: current.text, records: selected};
          const result = await replay(turn, alt);
          options.push({
            ...result,
            syntax: syntaxOf(turn),
            async select() {
              await session.close();
              session = alt;
              history[history.length - 1] = turn;
            },
            close: () => alt.close()
          });
        }
      }
      return options;
    },
    close: () => session.close()
  };
}
