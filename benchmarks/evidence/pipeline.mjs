import {createNodePipeline} from '../../scripts/node-pipeline.mjs';
import {factualReceiptAnswer, retrievedReceipt} from '../classic/scoring.mjs';
import {verifyRetrievedReceipt} from '../classic/nq-reference.mjs';
import {verifiedPassageReceipt} from './metrics.mjs';

export function openWorkbench(reader, trainingReference) {
  const resources = {readers:new Map()};
  async function runTurns(turns) {
    const session = createNodePipeline({resources}), results = [];
    try {
      for (const [i, text] of turns.entries()) {
        let answer = '', trace = [], failed = false, clean = text;
        await session.handleTurn({id:i+1,text,reader,spell:true}, event => {
          if (event.stage === 0 && typeof event.detail === 'string') clean = event.detail;
          if (event.stage === 3) trace = JSON.parse(event.detail);
          if ('answer' in event) {answer = event.answer; failed = Boolean(event.failed);}
        });
        const observed = Array.isArray(trace) ? trace.at(-1)?.status : trace.status;
        if (failed) {results.push({status:'error', answer}); continue;}
        const passage = verifiedPassageReceipt(trace,answer);
        const historical = retrievedReceipt(trace,answer);
        const retrieval = historical && verifyRetrievedReceipt(trainingReference,text,historical,clean) ? historical : null;
        const factAnswer = factualReceiptAnswer(trace, answer);
        results.push({
          status: observed ?? 'missing', answer, receipt: passage,
          archiveAnswer: retrieval?.answer, factAnswer,
          tool: Array.isArray(trace) ? trace.at(-1)?.tool : trace.tool,
        });
      }
      return results;
    } finally {await session.close();}
  }
  return {
    runTurns,
    async close() {
      await Promise.all([...resources.readers.values()].map(value=>value.close?.()));
      await resources.spellChecker?.close?.();
    },
  };
}
