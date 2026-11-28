/* Exact owner identity, real boot lifecycle and layout regression. Local preview only. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process'),{browser,wait}=require('./uji-portal-experience-cdp.cjs');
(async()=>{
 const root=path.resolve(__dirname,'..'),base=process.env.DEHAYUK_PREVIEW_URL||'http://127.0.0.1:4345',out=path.resolve(root,'../coffee-artifacts');
 assert(/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(base));fs.mkdirSync(out,{recursive:true});
 const ctx={window:{}};vm.runInNewContext(fs.readFileSync(path.join(root,'katalog.js'),'utf8'),ctx);
 const report={checks:[],views:[],errors:[]},ok=(v,m)=>{assert(v,m);report.checks.push(m)};
 // Verify game implementation JS (including all imported 3D rules/render modules) and covers byte-for-byte.
 const protectedFiles=execFileSync('git',['ls-tree','-r','--name-only','fb3fbd0'],{cwd:root}).toString().trim().split('\n').filter(p=>ctx.window.DEHAYUK.game.some(g=>p.startsWith(g.slug+'/'))&&(/\.(?:js|mjs|wasm|glb|webp|jpg)$/.test(p)));
 // One Git content comparison avoids launching thousands of git-show processes on Windows.
 const changed=new Set(execFileSync('git',['-c','core.safecrlf=false','diff','--name-only','fb3fbd0'],{cwd:root,stdio:['ignore','pipe','pipe']}).toString().trim().split('\n'));
 for(const p of protectedFiles)ok(!changed.has(p),'Protected engine/artwork unchanged: '+p);
 for(const g of ctx.window.DEHAYUK.game){const html=fs.readFileSync(path.join(root,g.slug,'index.html'),'utf8');ok(html.includes('/ikon/favicon-32-coffee-20261128.png')&&html.includes('dh-brand-home')&&html.includes('/kit/v2/brand.css?v=coffee-20261128'),g.slug+': consistent brand and browser icon');}
 const capture=async(b,name)=>fs.writeFileSync(path.join(out,name+'.png'),Buffer.from((await b.c('Page.captureScreenshot',{format:'png'})).data,'base64'));
 // Local failure proxy provides a real HTTP503, independent of Chromium's
 // per-target Network blocking semantics for child frames. Never public traffic.
 const http=require('node:http');let failGame=false,failBrand=false;
 const proxy=http.createServer((req,res)=>{
  if(failGame&&req.url.startsWith('/ludo/')||failBrand&&req.url.startsWith('/kit/v2/brand.js')){res.writeHead(503,{'Content-Type':'text/html'});res.end('<!doctype html><title>Test unavailable</title><body>Temporary test failure</body>');return;}
  http.get(base+req.url,up=>{res.writeHead(up.statusCode,up.headers);up.pipe(res);}).on('error',()=>{res.writeHead(502);res.end();});
 });
 await new Promise(resolve=>proxy.listen(0,'127.0.0.1',resolve));const failureBase='http://127.0.0.1:'+proxy.address().port;
 const b=await browser(base,393,852);
 try{
  await b.evaluate('document.fonts.ready');await capture(b,'home-mobile');
  ok(await b.evaluate(`getComputedStyle(document.body).backgroundColor==='rgb(8, 10, 12)'&&getComputedStyle(document.body).backgroundImage==='none'`),'Portal has a neutral black background, no emerald background image');
  await b.viewport(1440,1000);await capture(b,'home-desktop');await b.viewport(393,852);
  // Slow iframe request, not an artificial minimum loader duration.
  await b.c('Network.emulateNetworkConditions',{offline:false,latency:2000,downloadThroughput:1024*1024,uploadThroughput:1024*1024});
  await b.evaluate(`location.hash='main/ludo'`);await wait(150);
  ok(await b.evaluate(`!!document.querySelector('.player-loading .dh-loading-mark img[src*="coffee-"]')&&document.getElementById('stage').getAttribute('aria-busy')==='true'`),'Real pending iframe shows the owner badge and busy state');
  // Let only the badge decode; the document remains network-delayed.
  await b.evaluate(`document.querySelector('.player-loading img').decode().catch(()=>{})`);await capture(b,'loader-portal');
  await b.c('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
  for(let i=0;i<100;i++){if(await b.evaluate(`!document.querySelector('.player-loading')`))break;await wait(100);}
  ok(await b.evaluate(`!document.querySelector('.player-loading')&&!document.getElementById('stage').hasAttribute('aria-busy')`),'Loader disappears after the actual iframe load');
  // Cancellation must not leave a logo above another route.
  await b.evaluate(`location.hash='main/iris-buah'`);await b.evaluate(`location.hash='semua'`);await wait(200);
  ok(await b.evaluate(`!document.querySelector('.player-loading')&&!document.querySelector('#stage iframe')`),'Rapid route exit removes the previous loader and iframe');
  // Force a real document failure and check the existing recovery UI.
  await b.navigate(failureBase+'/');failGame=true;await b.evaluate(`location.hash='main/ludo'`);
  // Chromium does not always dispatch iframe error; the existing 15s timeout is the fallback.
  for(let i=0;i<180;i++){if(await b.evaluate(`!!document.querySelector('[data-retry-frame]')`))break;await wait(100);}
  report.failedFrame=await b.evaluate(`(()=>{let f=document.querySelector('#stage iframe'),s={hash:location.hash,loader:document.querySelector('.player-loading')?.textContent,src:f?.src,busy:document.getElementById('stage').getAttribute('aria-busy')};try{s.url=f?.contentDocument?.URL;s.markup=f?.contentDocument?.body?.innerHTML.slice(0,500);s.menu=!!f?.contentDocument?.querySelector('[data-dh-menu]');}catch(e){s.error=e.message}return s})()`);
  ok(await b.evaluate(`!!document.querySelector('[data-retry-frame]')&&document.querySelector('.player-loading').textContent.includes('Coba lagi')`),'Failed iframe exposes retry and direct-open recovery');
  failGame=false;
  const retryClick=b.evaluate(`document.querySelector('[data-retry-frame]').click()`);await wait(100);
  await b.c('Page.handleJavaScriptDialog',{accept:true});await retryClick;await wait(1500);
  ok(await b.evaluate(`!document.querySelector('.player-loading')&&!!document.querySelector('#stage iframe').contentDocument.querySelector('[data-dh-menu]')`),'Retry restores a real game without a permanent branded overlay');
  // Inspect standalone boot while its script response is paused by the network.
  await b.c('Network.emulateNetworkConditions',{offline:false,latency:1000,downloadThroughput:1024*1024,uploadThroughput:1024*1024});
  await b.c('Page.navigate',{url:base+'/ludo/'});
  for(let i=0;i<60;i++){if(await b.evaluate(`!!document.getElementById('dhGameBoot')`))break;await wait(100);}
  ok(await b.evaluate(`!!document.querySelector('#dhGameBoot .dh-loading-mark img')`),'Standalone game has the same owner-branded boot');
  await b.c('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
  for(let i=0;i<100;i++){if(await b.evaluate(`document.readyState==='complete'&&!document.getElementById('dhGameBoot')`))break;await wait(100);}
  ok(await b.evaluate(`!document.getElementById('dhGameBoot')`),'Standalone boot removes itself on actual window load');
  for(const g of ctx.window.DEHAYUK.game){
   await b.navigate(base+'/'+g.slug+'/');
   for(const[w,h]of [[320,568],[393,852],[600,360],[1440,1000]]){
    // Game resize handlers debounce 120ms and may rebuild large canvas sprites.
    await b.viewport(w,h);await wait(500);
    const view=await b.evaluate(`(()=>{let links=[...document.querySelectorAll('.dh-brand-home')].filter(e=>e.getClientRects().length&&getComputedStyle(e).display!=='none');return {overflow:document.documentElement.scrollWidth>innerWidth,links:links.map(e=>{let r=e.getBoundingClientRect(),im=e.querySelector('img');return {width:r.width,height:r.height,image:im.complete&&im.naturalWidth>0,label:e.getAttribute('aria-label'),src:im.getAttribute('src')}}),boot:!!document.getElementById('dhGameBoot')};})()`);
    ok(!view.overflow&&!view.boot,g.slug+' '+w+': no overflow or stale boot overlay');
    ok(view.links.length>0&&view.links.every(e=>e.image&&e.src.includes('coffee-20261128')&&e.width>=43.5&&e.height>=43.5&&e.label==='Kembali ke beranda Dehayuk'),g.slug+' '+w+': visible, named, loaded and touch-sized brand home');
    report.views.push({slug:g.slug,w,h,...view});if(w===393)await capture(b,g.slug+'-mobile');
   }
   console.log('PASS brand layouts: '+g.slug);
  }
  failBrand=true;await b.navigate(failureBase+'/ludo/');
  ok(await b.evaluate(`document.readyState==='complete'&&!document.getElementById('dhGameBoot')&&!!document.querySelector('[data-dh-menu]')`),'A failed brand script cannot trap the player behind a permanent boot overlay');failBrand=false;
  // Reduced motion must stop the ring, never rotate or deform the image itself.
  await b.navigate(base+'/');
  await b.evaluate(`{let e=document.createElement('div');e.className='player-loading';e.innerHTML='<span class="dh-loading-mark"><img src="/ikon/ikon-512-coffee-20261128.png" width="512" height="512" alt=""></span><b>Pratinjau loading</b>';document.getElementById('stage').append(e);}`);
  await b.c('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  ok(await b.evaluate(`getComputedStyle(document.querySelector('.dh-loading-mark'),'::before').animationName==='none'&&getComputedStyle(document.querySelector('.dh-loading-mark img')).animationName==='none'`),'Reduced motion stops the ring, and the logo itself never rotates');
  report.errors=b.errors;ok(!b.errors.length,'No unhandled JavaScript exceptions');
 }finally{await b.close();proxy.closeAllConnections();await new Promise(resolve=>proxy.close(resolve));fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));}
 console.log(JSON.stringify({checks:report.checks.length,protectedFiles:protectedFiles.length,views:report.views.length,errors:report.errors,artifacts:out}));
})().catch(e=>{console.error(e);process.exitCode=1});
