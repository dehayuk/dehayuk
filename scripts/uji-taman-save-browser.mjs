// Real Chrome, isolated shared browser context. Never touches the owner's tabs/storage or closes the browser.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const base = process.env.DEHAYUK_TEST_URL || 'http://127.0.0.1:4345';
if (!/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(base)) throw new Error('Only a local preview origin is allowed');
const KEY = 'dehayuk.taman-carita.solo.v1';
const artifacts = path.resolve(process.env.TAMAN_SAVE_ARTIFACTS || '../taman-save-browser');
fs.mkdirSync(artifacts, { recursive: true });
const screenshots = [];
const url = `${base}/taman-carita/?slot=p1&name=SaveGuardTest&quality=low`;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const info = await fetch(process.env.CANVAS_DEBUG_URL || 'http://127.0.0.1:9224/json/version').then((r) => r.json());
const ws = new WebSocket(info.webSocketDebuggerUrl);
const pending = new Map();
const errors = [];
let serial = 0;
function call(method, params = {}, sessionId) {
  return new Promise((resolve, reject) => {
    const id = ++serial;
    const timer = setTimeout(() => { pending.delete(id); reject(Error(`${method} timed out`)); }, 20000);
    pending.set(id, { resolve: (value) => { clearTimeout(timer); resolve(value); }, reject: (error) => { clearTimeout(timer); reject(error); } });
    ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
  });
}
ws.onmessage = ({ data }) => {
  const message = JSON.parse(data);
  if (pending.has(message.id)) {
    const entry = pending.get(message.id);
    pending.delete(message.id);
    message.error ? entry.reject(Error(message.error.message)) : entry.resolve(message.result);
  } else if (message.method === 'Runtime.exceptionThrown') {
    errors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
  }
};
await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
const { browserContextId } = await call('Target.createBrowserContext');
let assertions = 0;
const check = (condition, message) => { assert.ok(condition, message); assertions++; };
async function tab(init = '') {
  const { targetId } = await call('Target.createTarget', { url: 'about:blank', browserContextId, background: true });
  const { sessionId } = await call('Target.attachToTarget', { targetId, flatten: true });
  const c = (method, params = {}) => call(method, params, sessionId);
  const evaluate = async (expression) => {
    const result = await c('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result.value;
  };
  for (const domain of ['Page', 'Runtime', 'Network']) await c(`${domain}.enable`);
  await c('Network.setBypassServiceWorker', { bypass: true });
  await c('Network.setCacheDisabled', { cacheDisabled: true });
  await c('Network.setBlockedURLs', { urls: ['*://dehayuk.online/*', '*://wa.me/*', '*/.netlify/*', '*://*.googleapis.com/*', '*://*.firebaseio.com/*', '*://*.firebasedatabase.app/*'] });
  await c('Emulation.setDeviceMetricsOverride', { width: 393, height: 852, deviceScaleFactor: 1, mobile: true });
  await c('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 });
  await c('Emulation.setFocusEmulationEnabled', { enabled: true });
  await c('Page.addScriptToEvaluateOnNewDocument', { source: `(() => {
    const original = Storage.prototype.setItem;
    window.__testSaveWrites = 0;
    Storage.prototype.setItem = function (key, value) {
      if (key === ${JSON.stringify(KEY)}) window.__testSaveWrites++;
      return original.call(this, key, value);
    };
    ${init}
  })();` });
  await c('Page.navigate', { url });
  return { c, evaluate, close: () => call('Target.closeTarget', { targetId }) };
}

async function until(page, expression, label) {
  const end = Date.now() + 60000;
  while (Date.now() < end) {
    try { if (await page.evaluate(expression)) return; } catch { /* page boot/navigation */ }
    await wait(200);
  }
  throw new Error(`${label} did not become ready: ${await page.evaluate("JSON.stringify({ready:document.readyState,net:window.__hh?.net?.status,save:window.__hh?.net?.saveState,boot:document.getElementById('boot-text')?.textContent})")}`);
}
async function state(page) {
  return page.evaluate(`(() => {
    const net=window.__hh?.net, dialog=document.querySelector('.dh-save-dialog');
    return {open:net?.open,blocked:net?.blocked,owns:net?.ownsSave,reason:net?.saveState?.reason,
      dialog:!!dialog?.open,modal:!!dialog?.matches(':modal'),message:dialog?.innerText,
      writes:window.__testSaveWrites,raw:localStorage.getItem(${JSON.stringify(KEY)}),
      hasData:!!net?.data,dirty:net?.dirty,locks:typeof navigator.locks?.request==='function'};
  })()`);
}

async function capture(page, name) {
  const { data } = await page.c('Page.captureScreenshot', { format: 'png' });
  const file = path.join(artifacts, `${name}.png`);
  fs.writeFileSync(file, Buffer.from(data, 'base64'));
  screenshots.push(file);
}

try {
  const first = await tab();
  await until(first, `window.__hh?.net?.open && !!window.__hh?.net?.data?.state?.players?.p1`, 'First farm');
  await first.evaluate('clearInterval(window.__hh.net.dueTimer); window.__hh.net.saveNow();');
  const original = await state(first);
  check(original.locks && original.owns && original.open, 'Real Chrome grants Web Lock to first tab');
  check(JSON.parse(original.raw).state.players.p1.name === 'SaveGuardTest', 'First tab creates and saves real player');
  console.log('PASS: first tab owns and persists farm');

  const second = await tab();
  await until(second, "window.__hh?.net?.blocked && document.querySelector('.dh-save-dialog')?.open", 'Second-tab warning');
  const locked = await state(second);
  check(locked.reason === 'locked' && !locked.owns && !locked.open, 'Second tab is blocked before farm ownership');
  check(locked.dialog && locked.modal && /tab lain/.test(locked.message), 'Second-tab warning is a visible native modal with correct guidance');
  check(locked.raw === original.raw && locked.writes === 0, 'Blocked tab never overwrites the first farm');
  await capture(second, 'second-tab-locked');
  console.log('PASS: second tab shows lock warning without any save write');

  await first.close();
  await wait(300);
  await second.c('Page.reload', { ignoreCache: true });
  await until(second, "window.__hh?.net?.open && !!window.__hh?.net?.data?.state?.players?.p1", 'Recovered second tab');
  const resumed = await state(second);
  check(resumed.open && resumed.owns && !resumed.dialog, 'Closing owner and reloading warning tab resumes game');
  check(JSON.parse(resumed.raw).state.players.p1.name === 'SaveGuardTest', 'Resumed tab retains original player/farm');
  await second.evaluate('clearInterval(window.__hh.net.dueTimer); window.__hh.net.saveNow();');
  const valid = await second.evaluate(`localStorage.getItem(${JSON.stringify(KEY)})`);
  await second.close();
  await wait(200);
  console.log('PASS: owner close releases lock and reload resumes saved farm');

  const corruptRaw = '{save-guard-invalid-fixture';
  const invalid = await tab(`localStorage.setItem(${JSON.stringify(KEY)},${JSON.stringify(corruptRaw)});window.__testSaveWrites=0;`);
  await until(invalid, "window.__hh?.net?.blocked && document.querySelector('.dh-save-dialog')?.open", 'Invalid-save warning');
  const bad = await state(invalid);
  check(bad.reason === 'invalid-save' && bad.dialog && bad.modal, 'Invalid save shows visible recovery modal');
  check(bad.raw === corruptRaw && bad.writes === 0 && !bad.hasData, 'Invalid bytes are not reset or overwritten');
  check(/Jangan hapus/.test(bad.message), 'Recovery message explicitly preserves site data');
  await capture(invalid, 'invalid-save');
  await invalid.evaluate(`localStorage.setItem(${JSON.stringify(KEY)},${JSON.stringify(valid)})`);
  await invalid.close();
  await wait(200);
  console.log('PASS: corrupt bytes preserved with recovery instructions');

  const full = await tab(`const save = Storage.prototype.setItem; Storage.prototype.setItem=function(key,value){if(key===${JSON.stringify(KEY)})throw new DOMException('Test fixture quota','QuotaExceededError');return save.call(this,key,value);};`);
  await until(full, "window.__hh?.net?.blocked && document.querySelector('.dh-save-dialog')?.open", 'Storage-full warning');
  const quota = await state(full);
  check(quota.reason === 'storage-full' && quota.dialog && quota.modal, 'Actual browser quota exception shows full-storage modal');
  check(quota.raw === valid && quota.hasData && quota.dirty, 'Quota failure preserves persisted original plus unsaved in-memory farm');
  check(/penyimpanan browser penuh/.test(quota.message), 'Quota warning offers understandable backup guidance');
  await capture(full, 'storage-full');
  await full.close();
  console.log('PASS: quota failure blocks writes and preserves current backup data');

  check(errors.length === 0, `No uncaught browser exceptions: ${errors.join('\n')}`);
  console.log(JSON.stringify({ ok: true, assertions, errors, screenshots, context: 'isolated temporary browser context', browserClosed: false }, null, 2));
} finally {
  await call('Target.disposeBrowserContext', { browserContextId }).catch(() => {});
  ws.close();
}
