const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {browser,wait}=require('./uji-portal-experience-cdp.cjs');
(async()=>{
 const out=path.resolve(__dirname,'../../coffee-artifacts'),pending=new Set();fs.mkdirSync(out,{recursive:true});
 const server=http.createServer((req,res)=>{
  const send=()=>http.get('http://127.0.0.1:4345'+req.url,up=>{res.writeHead(up.statusCode,up.headers);up.pipe(res);}).on('error',()=>res.end());
  if(req.url.startsWith('/taman-carita/app/js/main.js')){let timer=setTimeout(()=>{pending.delete(timer);if(!res.destroyed)send();},15000);pending.add(timer);}else send();
 });await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const b=await browser('about:blank',393,852),views=[];let checks=0;
 function ok(v,m){assert(v,m);checks++;}
 try{
  await b.c('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
  await b.c('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/taman-carita/'});
  for(let i=0;i<100;i++){if(await b.evaluate(`!!document.querySelector('#boot .dh-loading-mark img')?.complete&&getComputedStyle(document.getElementById('boot')).backgroundColor==='rgb(8, 10, 12)'`))break;await wait(50);}
  ok(await b.evaluate(`!document.getElementById('dhGameBoot')&&!!document.getElementById('boot-text')&&!!document.getElementById('boot-prog')&&!!document.getElementById('boot-pct')`),'Native progress/status IDs preserved; no second boot overlay');
  await b.evaluate(`document.querySelector('#boot .dh-loading-mark img').decode()`);await b.evaluate('document.fonts.ready');
  for(const[w,h]of [[393,852],[320,568],[600,360],[1440,1000]]){
   await b.viewport(w,h);const view=await b.evaluate(`(()=>{let card=document.querySelector('#boot .boot-card'),r=card.getBoundingClientRect(),im=card.querySelector('.dh-loading-mark img');return{bg:getComputedStyle(document.getElementById('boot')).backgroundColor,visible:!document.getElementById('boot').hidden,logo:im.complete&&im.naturalWidth>0&&im.src.includes('coffee-20261128'),inside:r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight,ring:getComputedStyle(im.parentElement,'::before').animationName}})()`);
   console.log(JSON.stringify({w,h,...view,debug:await b.evaluate(`({body:document.body.className,reduced:matchMedia('(prefers-reduced-motion:reduce)').matches,line:document.querySelector('#boot .boot-line').className})`)}));
   views.push({w,h,...view});fs.writeFileSync(path.join(out,'taman-boot-'+w+'.png'),Buffer.from((await b.c('Page.captureScreenshot',{format:'png'})).data,'base64'));
   ok(view.visible&&view.logo&&view.inside&&view.bg==='rgb(8, 10, 12)'&&view.ring==='dh-brand-orbit','Actual 3D boot fits and uses the new black/logo/ring at '+w);
  }
  await b.c('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  ok(await b.evaluate(`getComputedStyle(document.querySelector('#boot .dh-loading-mark'),'::before').animationName==='none'`),'Native boot respects system reduced motion');
  await b.c('Emulation.setEmulatedMedia',{features:[]});await b.evaluate(`document.querySelector('#boot .boot-line').classList.add('bad')`);
  ok(await b.evaluate(`getComputedStyle(document.querySelector('#boot .dh-loading-mark'),'::before').animationName==='none'`),'Native boot stops the ring on an engine-reported failure');
  ok(!b.errors.length,'No unhandled exceptions in real boot preview');
 }finally{await b.close();for(const timer of pending)clearTimeout(timer);server.closeAllConnections();await new Promise(r=>server.close(r));}
 fs.writeFileSync(path.join(out,'taman-boot-report.json'),JSON.stringify({checks,views},null,2));console.log(JSON.stringify({checks,views:views.length}));
})().catch(e=>{console.error(e);process.exitCode=1});
