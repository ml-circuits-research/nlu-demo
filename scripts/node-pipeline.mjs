// Adapt local distribution URLs for the same browser ESM entry used by Pages.
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {createPipeline} from '../docs/pipeline.mjs';
import {prepareStructuredTable} from './structured-table.mjs';
const base = new URL('../docs/build/', import.meta.url);
let installed = false;
export function createNodePipeline(options) {
  if (!installed) {
    const fetchRemote = globalThis.fetch;
    globalThis.fetch = async (input, init) => {
      const href = input instanceof Request ? input.url : String(input);
      if (href.startsWith(base.href)) {
        const path = fileURLToPath(href);
        try {
          return new Response(await readFile(path, {signal: init?.signal ?? (input instanceof Request ? input.signal : undefined)}));
        } catch (error) {
          if (error.code === 'ENOENT') return new Response(null, {status: 404});
          throw error;
        }
      }
      return fetchRemote(input, init);
    };
    installed = true;
  }
  return createPipeline(options);
}

// Use sibling checkout sources for server development while retaining the
// packaged knowledge and trained assets. A standalone demo uses createNodePipeline.
export function createWorkspacePipeline({resources = {readers: new Map()}, goalToToolRoot =
  new URL('../../goal-to-tool/', import.meta.url), rememberArticle = false, corroboratePassages = false,
  supportingExcerpts = false, corroborationReadings, supportingExcerptReadings, sourcePreparationQueue, structuredTable, allowSelectedSource = false, allowTableBinding = false, ...options} = {}) {
  resources.agentModules ??= Promise.all([
    import(new URL('lib/index.mjs', goalToToolRoot)),
    import(new URL('tools/index.mjs', goalToToolRoot)),
    import(new URL('knowledge/browser.mjs', goalToToolRoot))
  ]);
  let workspacePolicy;
  resources.loadWorkspaceReadPolicy ??= ()=>
    workspacePolicy ??= readFile(new URL('skills/dialogue/workspace-read.sop',goalToToolRoot),'utf8');
  const articleSkill=rememberArticle ? Promise.all([
    import(new URL('skills/remembered-article/index.mjs',goalToToolRoot)),
    readFile(new URL('skills/remembered-article/routing.sop',goalToToolRoot),'utf8')
  ]).then(([skill,routingText])=>({...skill,routingText})) : undefined;
  const corroborationSkill=corroboratePassages ? Promise.all([
    import(new URL('skills/semantic-evidence-search/window-tool.mjs',goalToToolRoot)),
    readFile(new URL('skills/semantic-evidence-search/window-intent.sop',goalToToolRoot),'utf8')
  ]).then(([skill,routingText])=>({...skill,routingText,readings:corroborationReadings})) : undefined;
  const supportingExcerptSkill=supportingExcerpts ? Promise.all([
    import(new URL('skills/semantic-evidence-search/supporting-excerpt-tool.mjs',goalToToolRoot)),
    readFile(new URL('skills/semantic-evidence-search/supporting-excerpt-intent.sop',goalToToolRoot),'utf8')
  ]).then(([skill,routingText])=>({...skill,routingText,readings:supportingExcerptReadings??corroborationReadings})) : undefined;
  const selectedSourceSkill=structuredTable===undefined ? options.selectedSourceSkill : prepareStructuredTable(structuredTable,goalToToolRoot,{
    allowSelectedSource,allowTableBinding
  });
  return createNodePipeline({resources, ...options, articleSkill, corroborationSkill, supportingExcerptSkill, selectedSourceSkill, sourcePreparationQueue});
}
