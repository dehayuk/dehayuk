/* Run against a local preview only. Isolated browser storage, all network APIs blocked. */
(async()=>{
const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');
const {browser,wait}=require('./uji-portal-experience-cdp.cjs');
const base=process.env.DEHAYUK_PREVIEW_URL||'http://127.0.0.1:4345';
if(!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(base))throw Error('Local preview required');
const b=await browser(base,393,852),passed=[];
function ok(condition,message){assert.ok(condition,message);passed.push(message)}
async function value(s){return b.evaluate(s)}
try{
await b.c('Network.setBlockedURLs',{urls:['*://*/.netlify/*','*://*/api/*']});
ok(await value(`document.querySelectorAll('#homeGrid a[data-slug]').length===15`),'All 15 active games discoverable on home');
ok(await value(`!document.querySelector('a[data-slug="ular-tangga"],a[data-slug="warung-rasa"],a[data-slug="nusa-properti"]')`),'Withdrawn games absent');
ok(await value(`!!document.querySelector('#homeGrid a[data-slug="taman-carita"]')`),'Taman Carita remains discoverable');
await value(`document.querySelector('#homeGrid a[data-slug="ludo"]').click()`);await wait(1500);
ok(await value(`document.querySelector('#stage iframe')?.contentDocument?.title.includes('Ludo')`),'One tap opens the real game on mobile');
ok(await value(`document.querySelector('#stage').getBoundingClientRect().height>600`),'Mobile player uses available screen height');
await value(`window.testFrame=document.querySelector('#stage iframe');window.testFrame.contentWindow.testMarker='running'`);
await b.viewport(1440,1000);await wait(300);
ok(await value(`window.testFrame===document.querySelector('#stage iframe')&&testFrame.contentWindow.testMarker==='running'`),'Resizing preserves the running iframe');
await value(`document.querySelector('#player [data-save]').click()`);
ok(await value(`JSON.parse(localStorage.getItem('dehayuk.simpan')).includes('ludo')`),'Favorite persists in existing storage key');
ok(await value(`[...document.querySelectorAll('[data-save]')].every(e=>e.getAttribute('aria-pressed')==='true')`),'Favorite buttons agree');
await value(`Object.defineProperty(navigator,'share',{value:undefined,configurable:true});Object.defineProperty(navigator,'clipboard',{value:{writeText:async u=>{window.testShared=u}},configurable:true});document.querySelector('#player [data-share]').click()`);await wait(100);
ok(await value(`window.testShared==='${base}/main/ludo/'`),'Share uses the actual game permalink');
// Exercise the native dialog with a real click/user activation, not an eval-only
// click that Chrome may intentionally exclude from its Escape close watcher.
await value(`document.getElementById('pHelp').scrollIntoView({block:'center',behavior:'instant'})`);
await b.c('Page.bringToFront');
const helpPoint=await value(`(()=>{let r=document.getElementById('pHelp').getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}})()`);
await b.c('Input.dispatchMouseEvent',{type:'mousePressed',...helpPoint,button:'left',clickCount:1});
await b.c('Input.dispatchMouseEvent',{type:'mouseReleased',...helpPoint,button:'left',clickCount:1});await wait(400);
ok(await value(`document.getElementById('playerHelp').open && document.querySelector('#playerHelpBody ol')?.children.length>=3`),'Help contains real instructions');
await b.c('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await b.c('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await wait(100);
ok(await value(`!document.getElementById('playerHelp').open && document.activeElement.id==='pHelp'`),'Escape closes help and restores focus');
await value(`document.getElementById('pFocus').click()`);
ok(await value(`document.body.classList.contains('game-focus')&&document.getElementById('pFocus').getAttribute('aria-pressed')==='true'`),'Focus mode has truthful pressed state');
await value(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))`);
ok(await value(`!document.body.classList.contains('game-focus')`),'Escape leaves focus mode');
await b.c('Runtime.evaluate',{expression:`document.getElementById('pFull').click()`,userGesture:true});await wait(500);
const nativeFullscreen=await value(`document.fullscreenElement===document.getElementById('stage')`);
ok(nativeFullscreen||await value(`document.body.classList.contains('game-focus')`),'Fullscreen opens the stage or truthfully falls back to focus mode');
if(nativeFullscreen){await value(`document.querySelector('#stage .fullscreen-exit').click()`);await wait(200);ok(await value(`!document.fullscreenElement`),'Visible exit control leaves native fullscreen')}else{await value(`document.getElementById('pFocus').click()`);passed.push('Headless context denies native fullscreen; visible fallback verified')}
await value(`document.getElementById('stage').requestFullscreen=()=>Promise.reject(new TypeError('test denial'));document.getElementById('pFull').click()`);await wait(100);
ok(await value(`document.body.classList.contains('game-focus')&&document.getElementById('toast').textContent.includes('tidak tersedia')`),'Unavailable fullscreen has visible focus-mode fallback');
await value(`document.getElementById('pFocus').click()`);
await value(`window.confirm=()=>false;document.getElementById('pRetry').click()`);
ok(await value(`testFrame===document.querySelector('#stage iframe')`),'Cancel retry preserves active game');
await value(`window.confirm=()=>true;document.getElementById('pRetry').click()`);await wait(1200);
ok(await value(`testFrame!==document.querySelector('#stage iframe')`),'Confirmed retry recreates game exactly once');
await value(`location.hash='permainanku'`);await wait(200);
ok(await value(`document.querySelector('#saved a[data-slug="ludo"]')!==null`),'Saved game appears in personal library');
await b.navigate(base+'/?portal-reload=1#main/ludo');
ok(await value(`document.querySelector('#player [data-save]').getAttribute('aria-pressed')==='true'`),'Favorite survives page reload');
await value(`document.getElementById('pFocus').click();location.hash='semua'`);await wait(200);
ok(await value(`!document.body.classList.contains('game-focus') && document.getElementById('pFocus').getAttribute('aria-pressed')==='false'`),'Leaving game resets focus mode');
await b.navigate(base+'/#main/ular-tangga');
ok(await value(`!document.getElementById('vHilang').hidden && !document.querySelector('#stage iframe')`),'Withdrawn direct portal route cannot load an iframe');
await value(`localStorage.setItem('dehayuk.simpan','{}');localStorage.setItem('dehayuk.recent','"bad"');sessionStorage.setItem('dehayuk.jejak','{}');sessionStorage.setItem('dehayuk.pos','"bad"')`);
await b.navigate(base+'/#permainanku');
ok(await value(`!document.getElementById('mineEmpty').hidden`),'Malformed saved data degrades safely');
await b.navigate(base+'/#%E0%A4%A');
ok(await value(`!document.getElementById('vHome').hidden`),'Malformed hash cannot crash routing');
await b.navigate(base+'/#cari');await value(`document.getElementById('topQ').value='taman';document.getElementById('topQ').dispatchEvent(new Event('input',{bubbles:true}))`);await wait(100);
ok(await value(`document.querySelector('#results a[data-slug="taman-carita"]')!==null`),'Search finds Taman Carita');
// Fault-inject an unavailable child document before the portal creates its frame.
await b.c('Page.addScriptToEvaluateOnNewDocument',{source:`{const d=Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype,'src');Object.defineProperty(HTMLIFrameElement.prototype,'src',{configurable:true,get:d.get,set(v){d.set.call(this,String(v).includes('/ludo/')?'about:blank':v)}})}`});
await b.navigate(base+'/?portal-failure=1#main/ludo');await wait(500);
ok(await value(`document.querySelector('#stage [data-retry-frame]')!==null`),'Unavailable game document shows recovery, not an empty canvas');
await b.c('Page.addScriptToEvaluateOnNewDocument',{source:`{window.testOfflineCalls=0;caches.open=async()=>({match:async()=>null,add:async()=>{window.testOfflineCalls++;throw Error('test quota failure')}})}`});
await b.navigate(base+'/?portal-offline-failure=1#offline');
await value(`document.getElementById('offSave').click();document.getElementById('offSave').click()`);await wait(1200);
ok(await value(`window.testOfflineCalls>15 && !document.getElementById('offSave').disabled`),'Offline download failure releases the retry button');
ok(await value(`document.getElementById('toast').textContent.includes('Sebagian berkas belum tersimpan')`),'Partial offline download never claims complete success');
ok(b.errors.length===0,'No unhandled JavaScript exceptions');
fs.writeFileSync(path.resolve(__dirname,'../../portal-artifacts/flow-results.json'),JSON.stringify({passed,errors:b.errors},null,2));console.log(JSON.stringify({passed:passed.length,checks:passed},null,2));
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
