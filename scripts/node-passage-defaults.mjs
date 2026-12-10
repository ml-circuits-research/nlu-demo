import {createHash} from 'node:crypto';
import {createReadStream} from 'node:fs';
import {readFile} from 'node:fs/promises';
import {asset} from '../docs/build-paths.mjs';
import {createSourcePreparationQueue} from './source-preparation.mjs';

const resourcesByRoot=new WeakMap();
const passagePools=new WeakMap();

export function workspaceResources(resources,root) {
  let entry=resourcesByRoot.get(resources);
  if (!entry) {
    resources.readers ??= new Map();
    entry={original:{...resources},roots:new Map()};
    resourcesByRoot.set(resources,entry);
  }
  if (!entry.roots.has(root.href))
    entry.roots.set(root.href,entry.roots.size?{...entry.original}:resources);
  return entry.roots.get(root.href);
}

async function hashFiles(files) {
  const combined=createHash('sha256');
  for (const file of files) {
    const item=createHash('sha256');
    for await (const chunk of createReadStream(file)) item.update(chunk);
    combined.update(item.digest());
  }
  return 'sha256:'+combined.digest('hex');
}

async function versionedQueue(root) {
  const bundle=asset('nlu/soplang-nlu.mjs');
  const [readerRevision,packageRevision]=await Promise.all([
    hashFiles([bundle,...['rvss.zip','soplang-nlu-assets.zip','goal-heads.zip'].map(file=>new URL(file,bundle)),
      new URL('../docs/language.mjs',import.meta.url)]),
    hashFiles([...['lib/semantic-goal.mjs','skills/evidence-qa/reading-source.mjs','knowledge/sha256.mjs']
      .map(file=>new URL(file,root)),
    new URL('./source-preparation-worker.mjs',import.meta.url),new URL('./source-preparation.mjs',import.meta.url)])
  ]);
  return createSourcePreparationQueue({goalToToolRoot:root,readerRevision,packageRevision});
}

/** Outer Node pipeline owns one lease, opened only when a selected source is prepared. */
export function leaseSourcePreparation(resources,root) {
  let group,closed=false;
  function shared() {
    if (!group) {
      let roots=passagePools.get(resources);
      if (!roots) {
        roots=new Map();
        passagePools.set(resources,roots);
      }
      group=roots.get(root.href);
      if (!group||group.closing) {
        const previous=group?.closing;
        group={users:0,roots,queue:Promise.resolve(previous).then(()=>versionedQueue(root)).catch(()=>undefined)};
        roots.set(root.href,group);
      }
      group.users++;
    }
    return group.queue;
  }
  return {
    openSession() {
      let real,disposed=false,promise;
      return {
        prepare(source) {
          if (disposed||closed) return Promise.resolve({status:'closed'});
          promise ??= shared().then(queue=>disposed||closed?undefined:queue?.openSession()).catch(()=>undefined);
          return promise.then(session=>{
            if (disposed||closed) return {status:'closed'};
            if (!session) {
              promise=undefined;
              return {status:'error'};
            }
            real=session;
            return real.prepare(source);
          });
        },
        get:source=>disposed||closed?undefined:real?.get(source),
        dispose() {
          disposed=true;
          real?.dispose();
          real=undefined;
        }
      };
    },
    async close() {
      if (closed) return;
      closed=true;
      if (!group||--group.users) return;
      group.closing=group.queue.then(queue=>queue?.close());
      try {await group.closing;}
      finally {if (group.roots.get(root.href)===group) group.roots.delete(root.href);}
    }
  };
}

async function optionalSkill(root,module,policy,readings,toolList,ground) {
  try {
    const [skill,routingText]=await Promise.all([
      import(new URL('skills/semantic-evidence-search/'+module,root)),
      readFile(new URL('skills/semantic-evidence-search/'+policy,root),'utf8')
    ]);
    return Array.isArray(skill[toolList])&&typeof skill[ground]==='function'&&routingText.trim()
      ? {...skill,routingText,readings}:undefined;
  } catch (error) {
    if (error.code==='ENOENT'||error.code==='ERR_MODULE_NOT_FOUND') return undefined;
    throw error;
  }
}

/** Called only for an actual selected user source with optional reading enabled. */
export function selectedPassageOptions(root,{corroboratePassages,supportingExcerpts,
  corroborationReadings,supportingExcerptReadings,sourcePreparationQueue}={}) {
  const allowDefault=sourcePreparationQueue!==false
    && corroboratePassages===undefined && supportingExcerpts===undefined;
  const corroborate=corroboratePassages??allowDefault;
  const supporting=supportingExcerpts??allowDefault;
  let prepared;
  return ()=>prepared??=Promise.all([
    corroborate && optionalSkill(root,'window-tool.mjs','window-intent.sop',corroborationReadings,'corroborateEvidenceSearchTools','groundWhEvidenceIntent'),
    supporting && optionalSkill(root,'supporting-excerpt-tool.mjs','supporting-excerpt-intent.sop',
      supportingExcerptReadings??corroborationReadings,'supportingExcerptTools','groundSupportingExcerpt')
  ]).then(([corroboration,excerpt])=>({corroboration:corroboration||undefined,supporting:excerpt||undefined}));
}
