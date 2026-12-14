// Both releases use one Chromium tab, one origin and the same browser cache.
import {strict as assert} from 'node:assert';
import {createReadStream} from 'node:fs';
import {stat} from 'node:fs/promises';
import {createServer} from 'node:http';
import {extname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {setTimeout} from 'node:timers/promises';

const [cdp, previousDocs] = process.argv.slice(2);
if (!previousDocs) throw Error('Usage: node tests/release-browser-probe.mjs CDP_URL PREVIOUS_DOCS_DIRECTORY');
const currentDocs = fileURLToPath(new URL('../docs/', import.meta.url));
const prefix = '/project/';
let docs = previousDocs;
const requests = [];
const server = createServer(async (request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname;
  if (!path.startsWith(prefix) || path.includes('..')) {
    response.writeHead(404).end();
    return;
  }
  const file = resolve(docs, './' + (path.slice(prefix.length) || 'index.html'));
  const type = extname(file);
  const info = await stat(file).catch(() => null);
  if (!info?.isFile()) {
    response.writeHead(404).end();
    return;
  }
  requests.push({docs, path});
  response.writeHead(200, {
    'Content-Length': info.size,
    'Content-Type': ({'.html':'text/html', '.mjs':'text/javascript', '.wasm':'application/wasm',
      '.zip':'application/zip', '.gz':'application/gzip'})[type] ?? 'application/octet-stream',
    'Cache-Control': type === '.html' ? 'no-cache' : 'public, max-age=3600',
  });
  createReadStream(file).pipe(response);
});
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const page = (await fetch(cdp + '/json/list').then(response => response.json())).find(row => row.type === 'page');
const socket = new WebSocket(page.webSocketDebuggerUrl);
const pending = new Map();
let id = 0;
socket.onmessage = ({data}) => {
  const result = JSON.parse(data);
  pending.get(result.id)?.(result);
  pending.delete(result.id);
};
await new Promise((ok, fail) => {socket.onopen = ok; socket.onerror = fail;});
async function send(method, params = {}) {
  const envelope = await new Promise(ok => {
    pending.set(++id, ok);
    socket.send(JSON.stringify({id, method, params}));
  });
  if (envelope.error) throw Error(envelope.error.message);
  return envelope.result;
}
async function inspect(expression) {
  const result = await send('Runtime.evaluate', {expression, returnByValue:true});
  if (result.exceptionDetails) throw Error(result.exceptionDetails.exception.description);
  return result.result.value;
}
async function wait(expression) {
  for (let i = 0; i < 600; i++) {
    if (await inspect(expression)) return;
    await setTimeout(100);
  }
  throw Error('Timed out waiting for ' + expression);
}
async function askDune() {
  await wait('document.querySelector("#composer")?.onsubmit instanceof Function');
  assert.ok(await inspect('Boolean(document.querySelector("#reader") || [...document.querySelectorAll("nav a")].find(link=>link.href.endsWith("/settings.html")))'));
  await inspect(`
    document.querySelector('#message').value = 'What do you know about Dune?';
    document.querySelector('#composer').requestSubmit();
  `);
  await wait('document.querySelector(".msg.agent p")?.textContent && !document.querySelector("#send").disabled');
  return inspect('document.querySelector(".msg.agent p").textContent');
}

try {
  const url = 'http://127.0.0.1:' + server.address().port + prefix;
  await send('Page.navigate', {url});
  const previous = await askDune();
  assert.doesNotMatch(previous, /Dune \(novel\)/u);
  assert.ok(requests.some(row => row.docs === previousDocs && row.path.endsWith('/build/agent/tools.mjs')));
  docs = currentDocs;
  await send('Page.reload');
  await wait('document.querySelector("script[src*=web]") && !document.querySelector(".msg.agent")');
  const current = await askDune();
  assert.match(current, /Dune \(novel\)/u);
  assert.match(current, /Dune \(2021 movie\)/u);
  const releaseRequests = requests.filter(row => row.docs === currentDocs).map(row => row.path);
  assert.ok(releaseRequests.some(path => /\/build\/web\/[0-9a-f]{24}\/pipeline\.mjs$/u.test(path)));
  assert.ok(releaseRequests.some(path => /\/build\/agent\/tools\.[0-9a-f]{24}\.mjs$/u.test(path)));
  assert.ok(releaseRequests.some(path => /\/build\/agent\/conversation-tools\.[0-9a-f]{24}\.zip$/u.test(path)));
  assert.ok(!releaseRequests.some(path => /\/(rvss|brainvss|soplang-nlu-assets|goal-heads)\.zip$/u.test(path)),
    'Upgrade requested an unchanged NLU archive: ' + releaseRequests.filter(path => path.endsWith('.zip')).join(', '));
  console.log('Same-origin reload upgraded the cached host, tools and conversation data without requesting unchanged NLU archives.');
} finally {
  socket.close();
  server.closeAllConnections();
  server.close();
}
