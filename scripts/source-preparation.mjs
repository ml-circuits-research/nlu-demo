import {createHash} from 'node:crypto';
import {Worker} from 'node:worker_threads';

const sourcePrefix='user-passage:sha256:';
const bytes=value=>Buffer.byteLength(value,'utf16le');
const digest=value=>createHash('sha256').update(value).digest('hex');
const segmenter=new Intl.Segmenter('en',{granularity:'sentence'});
const integer=(value,min,max)=>Number.isSafeInteger(value)&&value>=min&&value<=max;
const revision=value=>typeof value==='string'&&/^[a-zA-Z0-9._:+/-]{1,160}$/u.test(value);
const outcome=status=>Object.freeze({status});

function validatedSource(source) {
  const text=source?.text;
  if (typeof text!=='string'||!text.trim()||text.length>10_000||
      /[\uD800-\uDFFF]/u.test(text)) return undefined;
  const id=sourcePrefix+digest(text);
  return id===source.id?{id,text}:undefined;
}
function rangesOf(text) {
  const ranges=[];
  for (const {index,segment} of segmenter.segment(text)) {
    const trimmed=segment.trim();
    if (!trimmed) continue;
    if (ranges.length===48) return undefined;
    const start=index+segment.search(/\S/u);
    ranges.push({start,end:start+trimmed.length});
  }
  return ranges;
}
function verifiedResult(job,rows,maxBytes) {
  if (!Array.isArray(rows)||rows.length!==job.ranges.length) return undefined;
  for (const [i,row] of rows.entries()) {
    const range=job.ranges[i];
    if (!row||row.start!==range.start||row.end!==range.end||
        !Array.isArray(row.goals)||row.goals.length>16||row.goals.some(goal=>typeof goal!=='string'||goal.length>8192))
      return undefined;
  }
  // Store only offsets and validated wires. The caller supplies the unchanged source again on read.
  const size=bytes(JSON.stringify(rows));
  if (size>maxBytes) return undefined;
  return {rows:rows.map(({start,end,goals})=>({start,end,goals})),size};
}

/** One optional local reader worker, with bounded pending jobs and completed source readings. */
export function createSourcePreparationQueue({
  goalToToolRoot=new URL('../../goal-to-tool/',import.meta.url),readerRevision,packageRevision,
  maxJobs=8,maxPendingBytes=128*1024,maxCacheEntries=16,maxCacheBytes=1024*1024,
  maxResultBytes=256*1024,maxSessions=64,queueTimeoutMs=20_000,workTimeoutMs=12_000,idleTimeoutMs=30_000
}={}) {
  const root=new URL(goalToToolRoot);
  if (root.protocol!=='file:'||!root.pathname.endsWith('/')||!revision(readerRevision)||!revision(packageRevision)||
      !integer(maxJobs,1,32)||!integer(maxPendingBytes,1,1024*1024)||!integer(maxCacheEntries,1,128)||
      !integer(maxCacheBytes,1,16*1024*1024)||!integer(maxResultBytes,1,maxCacheBytes)||
      !integer(maxSessions,1,1024)||!integer(queueTimeoutMs,1,120_000)||
      !integer(workTimeoutMs,1,120_000)||!integer(idleTimeoutMs,1,120_000))
    throw new TypeError('Invalid source preparation configuration.');
  const fingerprint=digest(readerRevision+'\n'+packageRevision+'\n'+root.href);
  const jobs=new Map(), cache=new Map(), sessions=new Set();
  let pendingBytes=0,cacheBytes=0,worker,stopping,active,idle,closed=false,serial=0;
  const cacheKey=source=>source&&fingerprint+':'+source.id;

  function publish(key,entry) {
    while (cache.size>=maxCacheEntries || cacheBytes+entry.size>maxCacheBytes) {
      const oldest=cache.keys().next().value;
      cacheBytes-=cache.get(oldest).size;
      cache.delete(oldest);
    }
    cache.set(key,entry);
    cacheBytes+=entry.size;
  }
  function finish(job,status) {
    clearTimeout(job.timer);
    jobs.delete(job.key);
    pendingBytes-=job.size;
    if (active===job) active=undefined;
    for (const subscriber of job.subscribers) {
      subscriber.job=undefined;
      subscriber.resolve(outcome(status));
    }
    job.subscribers.clear();
  }
  function stopWorker() {
    clearTimeout(idle);
    idle=undefined;
    if (stopping) return stopping;
    if (!worker) return Promise.resolve();
    const retiring=worker;
    worker=undefined;
    stopping=retiring.terminate().catch(()=>{}).finally(()=>{
      stopping=undefined;
      drain();
    });
    return stopping;
  }
  function cancel(job,status) {
    const running=active===job;
    finish(job,status);
    if (running) void stopWorker();
    else drain();
  }
  function spawn() {
    const spawned=new Worker(new URL('./source-preparation-worker.mjs',import.meta.url),{
      execArgv:[],
      workerData:{goalToToolRoot:root.href},
      resourceLimits:{maxOldGenerationSizeMb:256,maxYoungGenerationSizeMb:32}
    });
    worker=spawned;
    spawned.on('message',message=>{
      const job=active;
      if (worker!==spawned||!job||message?.id!==job.id) return;
      if (performance.now()>=job.deadline) {
        cancel(job,'timeout');
        return;
      }
      const verified=message.status==='ready'&&verifiedResult(job,message.assertions,maxResultBytes);
      if (verified) publish(job.key,verified);
      finish(job,verified?'ready':message.status==='limit'?'limit':'error');
      drain();
    });
    const onFailure=()=>{
      if (worker!==spawned) return;
      if (active) finish(active,'error');
      void stopWorker();
    };
    spawned.on('error',onFailure);
    spawned.on('exit',onFailure);
  }
  function drain() {
    if (closed||stopping||active) return;
    const job=jobs.values().next().value;
    if (!job) {
      if (worker&&!idle) {
        idle=setTimeout(()=>void stopWorker(),idleTimeoutMs);
        idle.unref();
        worker.unref();
      }
      return;
    }
    if (performance.now()>=job.queuedUntil) {
      cancel(job,'timeout');
      return;
    }
    clearTimeout(idle);
    idle=undefined;
    active=job;
    clearTimeout(job.timer);
    job.deadline=performance.now()+workTimeoutMs;
    job.timer=setTimeout(()=>cancel(job,'timeout'),workTimeoutMs);
    try {
      if (!worker) spawn();
      worker.ref();
      worker.postMessage({id:job.id,text:job.text,ranges:job.ranges,maxResultBytes});
      job.text=undefined;
    } catch {
      cancel(job,'error');
    }
  }
  function openSession() {
    if (closed||sessions.size>=maxSessions) throw new Error('Source preparation session limit reached.');
    let current,disposed=false;
    function release() {
      const subscription=current;
      current=undefined;
      const job=subscription?.job;
      if (!job) return;
      job.subscribers.delete(subscription);
      subscription.job=undefined;
      subscription.resolve(outcome('cancelled'));
      if (job.subscribers.size===0) cancel(job,'cancelled');
    }
    const session=Object.freeze({
      /** Enqueue only a source that this session explicitly selected. */
      prepare(source) {
        if (disposed||closed) return Promise.resolve(outcome('closed'));
        const selected=validatedSource(source), key=cacheKey(selected);
        if (key!==current?.key) release();
        if (!key) return Promise.resolve(outcome('invalid'));
        if (cache.has(key)) {
          current={key};
          return Promise.resolve(outcome('ready'));
        }
        if (current?.job) return current.promise;
        let job=jobs.get(key);
        if (!job) {
          const ranges=rangesOf(selected.text);
          if (!ranges) return Promise.resolve(outcome('limit'));
          const size=bytes(selected.text);
          if (jobs.size>=maxJobs||pendingBytes+size>maxPendingBytes) return Promise.resolve(outcome('busy'));
          job={id:++serial,key,size,text:selected.text,ranges,subscribers:new Set(),queuedUntil:performance.now()+queueTimeoutMs};
          job.timer=setTimeout(()=>cancel(job,'timeout'),queueTimeoutMs);
          jobs.set(key,job);
          pendingBytes+=size;
        }
        let resolve;
        const promise=new Promise(callback=>{resolve=callback;});
        current={key,job,promise,resolve};
        job.subscribers.add(current);
        drain();
        return promise;
      },
      /** Return immutable completed assertions, or undefined without waiting. */
      get(source) {
        const selected=validatedSource(source), key=cacheKey(selected);
        const prepared=key&&key===current?.key&&cache.get(key);
        if (!prepared||disposed||closed) return undefined;
        cache.delete(key);
        cache.set(key,prepared);
        return Object.freeze(prepared.rows.map(({start,end,goals})=>Object.freeze({
          start,end,text:selected.text.slice(start,end),goals:Object.freeze([...goals])
        })));
      },
      release,
      dispose() {
        disposed=true;
        release();
        sessions.delete(session);
      }
    });
    sessions.add(session);
    return session;
  }

  return Object.freeze({
    openSession,
    stats:()=>Object.freeze({sessions:sessions.size,pending:jobs.size,pendingBytes,cached:cache.size,cacheBytes,
      running:Boolean(active),worker:Boolean(worker||stopping),readerRevision,packageRevision}),
    async close() {
      closed=true;
      for (const session of sessions) session.dispose();
      cache.clear();
      cacheBytes=0;
      await stopWorker();
    }
  });
}
