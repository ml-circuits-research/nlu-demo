import {chatPreferencesKey} from '../docs/chat-preferences.mjs';
// Run against a local static docs server and an isolated Chromium CDP session.
import assert from 'node:assert/strict';
import {setTimeout} from 'node:timers/promises';

const [cdpUrl, appUrl, mode] = process.argv.slice(2);
const reference = mode === 'reference';
const measured = mode === 'activity' || reference;
const integrated = measured || mode === 'integrated';
if (!cdpUrl || !appUrl) throw Error('Usage: node tests/chat-ui-probe.mjs CDP_URL APP_URL');
const pages = await fetch(cdpUrl + '/json/list').then((response) => response.json());
const socket = new WebSocket(pages.find(({type}) => type === 'page').webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.onopen = resolve;
  socket.onerror = reject;
});
const pending = new Map();
let sequence = 0;
socket.onmessage = ({data}) => {
  const envelope = JSON.parse(data);
  if (!envelope.id) return;
  const callback = pending.get(envelope.id);
  pending.delete(envelope.id);
  if (!callback) return;
  if (envelope.error) callback.reject(Error(envelope.error.message));
  else callback.resolve(envelope.result);
};
function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    pending.set(++sequence, {resolve, reject});
    socket.send(JSON.stringify({id: sequence, method, params}));
  });
}
async function inspect(expression) {
  const reply = await send('Runtime.evaluate', {expression, returnByValue: true,
    awaitPromise: true, userGesture: true});
  if (reply.exceptionDetails)
    throw Error(reply.exceptionDetails.exception?.description ?? reply.exceptionDetails.text);
  return reply.result.value;
}
async function wait(expression) {
  const limit = Date.now() + 90_000;
  while (Date.now() < limit) {
    if (await inspect(expression)) return;
    await setTimeout(80);
  }
  throw Error('Timeout for ' + expression);
}
const width = '(document.querySelector("main").getBoundingClientRect().width / window.innerWidth)';
const fits = 'document.documentElement.scrollWidth <= window.innerWidth';

try {
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false
  });
  await send('Page.navigate', {url: appUrl});
  await wait('document.querySelector("#composer")?.onsubmit instanceof Function');
  assert.ok(await inspect(width) >= 0.8);
  assert.ok(await inspect(fits));
  assert.equal(await inspect('document.querySelector("nav a[href*=guide]").textContent'), 'Documentation');
  assert.equal(await inspect('Boolean(document.querySelector("#reading-source, #proof-settings"))'), false);
  if (integrated) {
    assert.ok(await inspect('Boolean([...document.querySelectorAll("nav a")].find(link=>link.href.endsWith("/settings.html")))'));
    assert.equal(await inspect('document.querySelector("#message").maxLength'), 16000);
  }
  assert.equal(await inspect('document.querySelector("#copy-chat").disabled'), true);
  assert.ok(await inspect(`
    (() => {
      const center = (selector) => {
        const box = document.querySelector(selector).getBoundingClientRect();
        return box.top + box.height / 2;
      };
      return Math.abs(center('.motif') - center('#welcome-title')) < 2;
    })()
  `));

  const example = 'document.querySelector("[data-prompt*=\'12 plus\']")';
  await inspect(example + '.click()');
  assert.equal(await inspect('document.querySelector("#message").value'), 'What is 12 plus 37?');
  assert.equal(await inspect('document.querySelectorAll(".msg").length'), 0);
  await inspect(`
    localStorage.setItem(${JSON.stringify(chatPreferencesKey)}, JSON.stringify({reader:'rvss',spelling:'browser'}));
    document.querySelector('#composer').requestSubmit();
    document.querySelector('.trace-link').click();
  `);
  assert.ok(await inspect('document.querySelector("#trace-dialog").open'));
  assert.ok(await inspect('document.querySelector("#trace-dialog").getBoundingClientRect().width / window.innerWidth >= 0.82'));
  assert.equal(await inspect('document.querySelector("#trace-status").textContent'), 'Starting request…');
  assert.equal(await inspect('document.activeElement.textContent'), 'Close');
  if (measured) {
    await wait('document.querySelector(".reply-activity [role=status]").textContent !== "Starting request…"');
    await wait('document.querySelector(".activity-time").textContent !== "0.0 s"');
    assert.match(await inspect('document.querySelector("#trace").textContent'), /In progress/u);
  }
  assert.match(await inspect('document.querySelector(".reply-activity").textContent'), /[0-9]+\.[0-9] s/u);
  await wait(`document.querySelector('#trace [data-stage="0"]')`);
  await inspect(`document.querySelector('#trace [data-stage="0"]').click();
    document.querySelector('#trace .trace-graph-panel details').open = true;`);
  await wait('document.querySelector("#trace-status").textContent === "Reply received"');
  assert.match(await inspect('document.querySelector(".msg.agent p").textContent'), /49/u);
  assert.ok(await inspect('document.querySelector("#trace .trace-graph-panel details").open'));
  assert.equal(await inspect('document.querySelector(".reply-activity").hidden'), true);
  assert.match(await inspect('document.querySelector("#trace-elapsed").textContent'), /^Total [0-9.]+ s$/u);
  assert.match(await inspect('document.querySelector("#first-status").textContent'), /^First worker status [0-9.]+ (ms|s)$/u);
  await wait(`document.querySelector('#trace [data-stage="3"]')`);
  await inspect(`[...document.querySelectorAll('#trace [data-stage="3"]')].at(-1).click()`);
  assert.match(await inspect('document.querySelector("#trace").textContent'), /rational/u);
  assert.match(await inspect('document.querySelector("#trace").textContent'), /Observations/u);
  if (measured) {
    await inspect(`[...document.querySelectorAll('.trace-graph-node')].find(node => node.dataset.tool?.includes('rational')).click()`);
    const selected = await inspect('document.querySelector(".trace-graph-panel").textContent');
    assert.match(selected, /Tool ID/u);
    assert.match(selected, /Measured duration<?[\d.]+ ms/u);
    assert.match(selected, /Method/u);
    assert.ok(await inspect('Boolean(document.querySelector(".trace-graph-children button"))'));
    await inspect('document.querySelector(".trace-graph-list button").focus()');
    await send('Input.dispatchKeyEvent', {type: 'keyDown', key: 'ArrowDown', code: 'ArrowDown'});
    assert.equal(await inspect('document.activeElement === document.querySelectorAll(".trace-graph-list button")[1]'), true);
  }
  assert.equal(await inspect('document.querySelector("#example").hidden'), false);

  await send('Input.dispatchKeyEvent', {type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27});
  await send('Input.dispatchKeyEvent', {type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27});
  await wait('!document.querySelector("#trace-dialog").open');
  await wait('document.activeElement.getAttribute("aria-label") === "Execution trace for turn 1"');

  await inspect(`
    document.querySelector('#message').value = 'What is 11 plus 12?';
    document.querySelector('#composer').requestSubmit();
    document.querySelector('.trace-link').click();
  `);
  await wait('!document.querySelector("#send").disabled');
  assert.match(await inspect('document.querySelector("#turn").textContent'), /^Turn 1/u);
  assert.doesNotMatch(await inspect('document.querySelector("#trace").textContent'), /11 plus 12/u);
  await inspect('document.querySelector("#trace-dialog [method=dialog] button").click()');

  // Check the same complete transcript over the clipboard and its visible fallback.
  await send('Page.bringToFront');
  await send('Browser.grantPermissions', {
    origin: new URL(appUrl).origin, permissions: ['clipboardReadWrite', 'clipboardSanitizedWrite']
  });
  await inspect('document.querySelector("#copy-chat").click()');
  await wait('document.querySelector("#copy-chat").textContent === "Copied"');
  const copied = await inspect('navigator.clipboard.readText()');
  await inspect(`
    document.execCommand = () => false;
    Object.defineProperty(navigator.clipboard, 'writeText', {value: async () => { throw Error('denied'); }});
    document.querySelector('#copy-chat').click();
  `);
  await wait('document.querySelector("#transcript-dialog").open');
  const transcript = await inspect('document.querySelector("#transcript-text").value');
  assert.equal(transcript, copied);
  for (const text of ['What is 12 plus 37?', '49', 'What is 11 plus 12?', '23', 'Turn 2'])
    assert.ok(transcript.includes(text));
  await inspect('document.querySelector("#transcript-dialog").close()');
  await inspect('document.querySelector("#reset").click()');
  assert.ok(await inspect('document.querySelector("#copy-chat").disabled'));

  await send('Emulation.setDeviceMetricsOverride', {
    width: 390, height: 844, deviceScaleFactor: 2, mobile: true
  });
  assert.ok(await inspect(width) >= 0.8);
  assert.ok(await inspect(fits));
  await inspect(example + '.click();document.querySelector("#composer").requestSubmit();document.querySelector(".trace-link").click()');
  await wait('document.querySelector("#trace-status").textContent === "Reply received"');
  assert.ok(await inspect('document.querySelector("#trace-dialog").getBoundingClientRect().width <= window.innerWidth'));
  await send('Page.navigate', {url: new URL('./guide.html', appUrl).href});
  await wait('document.querySelector("main h1")?.textContent.startsWith("Documentation")');
  await wait('getComputedStyle(document.body).marginTop === "0px" && window.innerWidth === 390');
  assert.ok(await inspect(width) >= 0.8);
  assert.ok(await inspect(fits));
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false
  });
  await wait('window.innerWidth === 1920 && getComputedStyle(document.querySelector(".guide-body")).display === "grid"');
  assert.ok(await inspect(width) >= 0.8);
  console.log('Desktop and mobile chat, live trace, focus, copy fallback, reset and documentation passed.');

  if (integrated) {
    await send('Page.navigate', {url: appUrl});
    await wait('document.querySelector("#composer")?.onsubmit instanceof Function');
    await inspect('document.querySelector("[data-prompt*=Mira]").click()');
    assert.equal(await inspect('document.querySelector("#message").value'),
      'The note says “Mira Bell was born in Geneva. She later moved to Paris.” Where was Mira Bell born?');
    await inspect('document.querySelector("#composer").requestSubmit(); document.querySelector(".trace-link").click()');
    await wait('document.querySelector("#trace-status").textContent === "Reply received"');
    assert.match(await inspect('document.querySelector(".msg.agent p").textContent'), /Geneva/u);
    assert.match(await inspect('document.querySelector("#trace").textContent'), /Bound passage/u);
    if (measured) {
      await inspect(`(() => {
        for (const node of document.querySelectorAll('.trace-graph-node')) {
          if (node.dataset.stage) continue;
          node.click();
          if (document.querySelector('.trace-dependencies button')) return;
        }
      })()`);
      assert.match(await inspect('document.querySelector(".trace-graph-panel").textContent'), /Evidence used/u);
      await inspect('document.querySelector(".trace-dependencies button").click()');
      assert.match(await inspect('document.querySelector(".trace-graph-panel").textContent'), /Tool ID/u);
    }
    assert.match(await inspect('document.querySelector(".msg.agent blockquote mark").textContent'), /^(?:in )?Geneva$/u);
    await inspect('document.querySelector("#trace-dialog [method=dialog] button").click()');
    await inspect(`
      document.querySelector('#message').value = 'What is 12 plus 37?';
      document.querySelector('#composer').requestSubmit();
    `);
    await wait('!document.querySelector("#send").disabled');
    assert.match(await inspect('document.querySelector(".msg.agent:last-child p").textContent'), /49/u);
    await inspect('document.querySelector("#reset").click()');

    const proof = 'The vault is sealed. If the vault is sealed, then the alarm is armed. ' +
      'If the alarm is armed, then the alarm is active. Can you prove that the alarm is active?';
    await inspect(`document.querySelector('[data-prompt*="vault is sealed"]').click()`);
    assert.equal(await inspect('document.querySelector("#message").value'), proof);
    await inspect('document.querySelector("#composer").requestSubmit()');
    if (reference) await inspect('document.querySelector(".trace-link").click()');
    await wait('!document.querySelector("#send").disabled');
    if (reference) {
      await wait('document.querySelector("#trace [data-tool] .trace-graph-time")?.textContent.endsWith("ms")');
      assert.match(await inspect('document.querySelector("#trace").textContent'), /proof/iu);
      await inspect('document.querySelector("#trace-dialog [method=dialog] button").click()');
    }
    assert.match(await inspect('document.querySelector(".msg.agent p").textContent'), /^Verified the alarm is active/iu);
    assert.match(await inspect('document.querySelector(".msg.agent p").textContent'), /Rule 3 uses the alarm is armed/iu);
    await inspect(`
      document.querySelector('#message').value = 'What is 11 plus 12?';
      document.querySelector('#composer').requestSubmit();
    `);
    await wait('!document.querySelector("#send").disabled');
    assert.match(await inspect('document.querySelector(".msg.agent:last-child p").textContent'), /23/u);
    console.log('Automatic reader, prose passage citation, full proof chain, and ordinary chat after both examples passed.');
  }
  if (reference) {
    await inspect('document.querySelector("#reset").click()');
    async function ask(text) {
      await inspect('document.querySelector("#message").value = ' + JSON.stringify(text) +
        '; document.querySelector("#composer").requestSubmit()');
      await wait('!document.querySelector("#send").disabled');
      return inspect('[...document.querySelectorAll(".msg.agent p")].at(-1).textContent');
    }
    const choices = await ask('What do you know about Dune?');
    assert.match(choices, /Dune \(novel\)/u);
    const alternate = /^([1-6])\. Dune \(2021 movie\)/mu.exec(choices);
    assert.ok(alternate, choices);
    const film = await ask('option ' + alternate[1]);
    assert.match(film, /Dune \(2021 movie\)/u);
    assert.match(film, /(?:film|movie)/iu);
    const creditLinks = await inspect(`(() => {
      const source = [...document.querySelectorAll('.msg.agent:last-child details')].at(-1);
      source.querySelector('summary').click();
      return [...source.querySelectorAll('a')].map(link => {
        const result = {name: link.textContent, url: link.href};
        link.addEventListener('click', event => {event.preventDefault(); result.clickable = true;}, {once:true});
        link.focus();
        link.click();
        if (!result.clickable || document.activeElement !== link) throw Error('Source credit is not actionable');
        return result;
      });
    })()`);
    assert.ok(creditLinks.some(({name, url}) => name === 'Article contributors' && /wiki.*(?:history|action=history)/u.test(url)));
    assert.ok(creditLinks.some(({name, url}) => /license|CC BY/iu.test(name) && /^https:\/\/creativecommons\.org\//u.test(url)));
    const partial = await ask('Do you know what is a QXZ novel?');
    assert.match(partial, /novel/iu);
    assert.match(partial, /QXZ/u);
    assert.match(partial, /(?:could not|unresolved|not verify)/iu);
    assert.match(await inspect('document.querySelector(".msg.agent:last-child details summary").textContent'), /Novel/u);

    await send('Page.navigate', {url: new URL('./specifications.html', appUrl).href});
    await wait('document.querySelector("main h1")?.textContent.startsWith("Specifications")');
    await wait('getComputedStyle(document.body).marginTop === "0px"');
    for (const viewport of [{width:1920,height:1080,mobile:false}, {width:390,height:844,mobile:true}, {width:320,height:720,mobile:true}]) {
      await send('Emulation.setDeviceMetricsOverride', {...viewport,deviceScaleFactor:1});
      await wait('window.innerWidth === ' + viewport.width);
      assert.ok(await inspect(width) >= 0.8);
      assert.ok(await inspect(fits));
      assert.ok(await inspect('document.querySelector("#functional p").getBoundingClientRect().width <= window.innerWidth'));
      assert.equal(await inspect(`(() => {
        const functional = document.querySelector('#functional').getBoundingClientRect();
        const nonfunctional = document.querySelector('#nonfunctional').getBoundingClientRect();
        return nonfunctional.left >= functional.right;
      })()`), !viewport.mobile);
    }
    await inspect(`document.querySelector('a[href="#nonfunctional"]').click()`);
    await wait('location.hash === "#nonfunctional"');
    console.log(JSON.stringify({choices, film, creditLinks, partial}));
    console.log('Dune alternate, source credits, partial compound definition and responsive specifications passed.');
  }
} finally {
  socket.close();
}
