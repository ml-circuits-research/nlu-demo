import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {setTimeout as delay} from 'node:timers/promises';
const dir=await mkdtemp('/tmp/proof-resume-ui-');
const origin=process.argv[2]??new URL('../docs/index.html',import.meta.url).href;
const chrome=spawn(process.env.CHROMIUM??'chromium',['--headless','--no-sandbox','--disable-gpu','--disable-dev-shm-usage',
    '--disable-background-networking','--disable-component-update','--disable-quic','--allow-file-access-from-files','--no-first-run',
    '--remote-debugging-port=0','--user-data-dir='+dir,'about:blank'],{stdio:'ignore'});
let ws;
try{
 let port;
 for(let i=0;i<120&&!port;i++){
  try{port=(await readFile(dir+'/DevToolsActivePort','utf8')).split('\n')[0]}catch{}
  if(!port)await delay(100);
 }
 assert.ok(port);
 const page=(await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(t=>t.type==='page');
 ws=new WebSocket(page.webSocketDebuggerUrl);
 await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});
 let next=0;
 const jobs=new Map();
 ws.onmessage=({data})=>{const x=JSON.parse(data);if(jobs.has(x.id)){jobs.get(x.id)(x);jobs.delete(x.id)}};
 function send(method,params={}){
  return new Promise((resolve,reject)=>{
   const id=++next,timer=setTimeout(()=>reject(Error('CDP timed out on '+method)),18000);
   jobs.set(id,value=>{clearTimeout(timer);resolve(value)});
   ws.send(JSON.stringify({id,method,params}));
  });
 }
 const ev=async expression=>{
    const value=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true});
    if(value.result.exceptionDetails)throw Error(value.result.exceptionDetails.exception.description);
    return value.result.result.value;
 };
 async function wait(expression){
   for(let i=0;i<180;i++){if(await ev(expression))return;await delay(250);}
   throw Error('UI wait timed out: '+expression);
 }
 await send('Page.bringToFront');
 console.log(await send('Page.navigate',{url:origin}));
 await wait("document.getElementById('apply-reading')?.onclick != null");
 async function ask(text){
  const before=await ev("document.querySelectorAll('.agent').length");
  await ev("document.querySelector('#message').value="+JSON.stringify(text)+";document.querySelector('#composer').requestSubmit()");
  await wait("!document.querySelector('#send').disabled && document.querySelectorAll('.agent').length > "+before);
  return ev("document.querySelector('.agent:last-child p').textContent");
 }
 assert.match(await ask('What is the population of the capital of Chile?'),/Which record for “Santiago”/u);
 assert.equal(await ev("document.querySelector('.agent:last-child').querySelectorAll('a[href*=\"sop-knowledge-worlds\"]').length"),1);
 assert.match(await ask('option 3'),/5720000/u);
 const links=await ev("Array.from(document.querySelectorAll('.agent:last-child a')).map(a=>a.href).filter(h=>h.includes('sop-knowledge-worlds/blob/'))");
 assert.equal(new Set(links).size,2);
 const trace=await ev("document.querySelector('#trace').innerText");
 assert.match(trace,/Relational proof · proved/u);
 assert.match(await ask('What is the population of the capital of Chile?'),/Which record/u);
 assert.match(await ask('country Panama'),/does not match the scope/u);
 console.log(JSON.stringify({answer:'5720000',links,foreignRejected:true},null,2));
}finally{
    ws?.close();
    if(chrome.pid&&chrome.exitCode===null){
        const exited=new Promise(resolve=>chrome.once('exit',resolve));
        chrome.kill();
        await exited;
    }
    await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:50});
}
