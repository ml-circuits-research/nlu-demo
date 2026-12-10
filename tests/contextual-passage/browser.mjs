import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {createReadStream} from 'node:fs';
import {stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {panel} from './panel.mjs';

const [playwright,executablePath] = process.argv.slice(2);
if (!playwright) throw Error('Pass the installed Playwright entry point and optionally a Chromium executable');
const {chromium} = await import(pathToFileURL(resolve(playwright)));
const root = fileURLToPath(new URL('../../docs',import.meta.url));
const media = {'.html':'text/html','.mjs':'text/javascript','.css':'text/css','.wasm':'application/wasm','.zip':'application/zip'};
const server = createServer(async (request,response)=>{
  const path = resolve(root,'.'+new URL(request.url,'http://localhost').pathname);
  const file = path===root ? resolve(root,'index.html') : path;
  try {
    if (!file.startsWith(root+sep) || !(await stat(file)).isFile()) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200,{'Content-Type':media[extname(file)]??'application/octet-stream'});
    createReadStream(file).pipe(response);
  } catch {response.writeHead(404).end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin = 'http://127.0.0.1:'+server.address().port;
let browser;
try {
  browser = await chromium.launch({headless:true,executablePath,args:['--no-sandbox']});
  const page = await browser.newPage();
  await page.route('**/*',route=>route.request().url().startsWith(origin) ? route.continue() : route.abort());
  await page.goto(origin);
  const modes = {};
  for (const enabled of [false,true]) {
    const metrics = {exact:0,controlsAbstained:0,contextual:0};
    for (const row of panel) {
      await page.locator('#reset').click();
      await page.locator('#reading-source summary').first().click();
      await page.locator('#reading-text').fill(row.passage);
      const checkbox = page.locator('#contextual-passage');
      assert.equal(await checkbox.isChecked(),false);
      if (enabled) await checkbox.check();
      await page.locator('#apply-reading').click();
      const messages = page.locator('#messages article.agent');
      let answer = '';
      for (const [index,text] of row.turns.entries()) {
        await page.locator('#message').fill(text);
        await page.locator('#send').click();
        const message = messages.nth(index);
        await message.waitFor({timeout:60_000});
        assert.match(await page.locator('#status').textContent(),/^Ready for a request/u);
        const quote = message.locator('blockquote'), mark = quote.locator('mark');
        answer = await mark.count() ? await mark.textContent() : '';
        if (answer) assert.equal(await quote.textContent(),row.passage);
        const output = page.locator('#trace section').last().locator('pre');
        const trace = await output.count() ? JSON.parse(await output.textContent()) : null;
        if (trace?.[0]?.skill==='contextual-passage-evidence') {
          assert.equal(enabled,true);
          assert.ok(answer);
          assert.deepEqual(trace[0].calls.map(call=>call.tool),[
            'knowledge.search-passages','knowledge.extract-passage-answer','knowledge.verify-passage-answer'
          ]);
          metrics.contextual++;
        }
      }
      if (row.expected) metrics.exact += Number(answer===row.expected);
      else metrics.controlsAbstained += Number(!answer);
    }
    modes[enabled?'enabled':'disabled'] = metrics;
  }
  console.log(JSON.stringify(modes,null,2));
} finally {
  await browser?.close();
  await new Promise(resolve=>server.close(resolve));
}
