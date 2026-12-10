import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createNodePipeline} from '../../scripts/node-pipeline.mjs';
import {panel} from './panel.mjs';

const resources = {readers:new Map()};
const modes = {};
globalThis.fetch = async () => {throw Error('Host test requires local assets');};
try {
  for (const enabled of [false,true]) {
    const metrics = {exact:0,controlsAbstained:0,contextual:0,rows:[]};
    for (const row of panel) {
      const host = createNodePipeline({resources,readingText:row.passage,contextualPassage:enabled});
      try {
        const sourceId = 'user-passage:sha256:'+createHash('sha256').update(row.passage).digest('hex');
        let finalAnswer = '';
        for (const [index,text] of row.turns.entries()) {
          let trace, event;
          await host.handleTurn({id:index+1,text,reader:'brainvss',spell:true},message=>{
            if (message.stage===3) trace = JSON.parse(message.detail);
            if (typeof message.answer==='string') event = message;
          });
          assert(event && !event.failed, event?.answer);
          const results = Array.isArray(trace) ? trace : [];
          assert(results.length <= 1);
          const final = results.at(-1);
          const citation = final?.observation?.value?.citations?.[0];
          const answer = final?.observation?.value?.answer;
          const verified = final?.status==='solved' && final.observation.tool==='knowledge.verify-passage-answer' &&
            final.observation.epistemic==='observed' && final.observation.complete === true &&
            citation?.id === sourceId && citation.text === row.passage && citation.sourceType === 'user' &&
            Number.isSafeInteger(citation.start) && Number.isSafeInteger(citation.end) &&
            citation.start >= 0 && citation.end <= row.passage.length && citation.end > citation.start &&
            row.passage.slice(citation.start,citation.end) === answer &&
            event.sources?.some(source=>source.id===sourceId && source.start===citation.start && source.end===citation.end);
          if (final?.skill==='contextual-passage-evidence') {
            assert.equal(enabled,true);
            assert.equal(verified,true);
            assert.deepEqual(final.calls.map(call=>call.tool),[
              'knowledge.search-passages','knowledge.extract-passage-answer','knowledge.verify-passage-answer'
            ]);
            metrics.contextual++;
          }
          finalAnswer = verified ? answer : '';
        }
        if (row.expected) metrics.exact += Number(finalAnswer===row.expected);
        else metrics.controlsAbstained += Number(!finalAnswer);
        metrics.rows.push({id:row.id,expected:row.expected,answer:finalAnswer});
      } finally {await host.close();}
    }
    modes[enabled?'enabled':'disabled'] = metrics;
  }
  console.log(JSON.stringify(modes,null,2));
} finally {
  await resources.passageQA?.close();
  await resources.spellChecker?.close();
  await resources.factualStore?.close();
  for (const item of resources.readers.values()) await item.close?.();
}
