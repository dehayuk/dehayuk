/* Ink-only regression: compare the exact same pages with this adapter blocked
   and enabled. Local preview, disposable browser storage, no external writes. */
(async()=>{
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {browser,wait}=require('./uji-portal-experience-cdp.cjs');
const base=process.env.DEHAYUK_PREVIEW_URL||'http://127.0.0.1:4345';assert(/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(base));
const out=path.resolve(__dirname,'../../lettering-artifacts');fs.mkdirSync(out,{recursive:true});
const denied=['*://*/.netlify/*','*://*/api/*','*://*.googleapis.com/*','*://*.firebaseio.com/*','*://*.firebasedatabase.app/*'];
const report={checks:[],surfaces:[],games:[]},ok=(v,m)=>{assert(v,m);report.checks.push(m)};
const source=fs.readFileSync(path.join(__dirname,'../kit/v2/lettering.js'),'utf8');
new vm.Script(source);
ok(!/localStorage|sessionStorage|fetch\(|addEventListener\(|getContext\(/.test(source),'Visual module has no storage, fetch, input-handler or canvas access');
const surface=selectors=>`[${selectors.map(s=>JSON.stringify(s)).join(',')}].map(q=>{let e=document.querySelector(q);if(!e)return[q,null];let s=getComputedStyle(e);return[q,{color:s.backgroundColor,image:s.backgroundImage,size:s.backgroundSize,position:s.backgroundPosition,width:e.offsetWidth,height:e.offsetHeight}]})`;
const portalSurfaces=['html','body','.top','.side','.nav','.search','.hero','.hero-bar','.intro-library','.chip','.install','.card .thumb','.pwa-dialog','.ginfo','.player-heading','.pbar'];
const photo=async(b,name)=>fs.writeFileSync(path.join(out,name+'.png'),Buffer.from((await b.c('Page.captureScreenshot',{format:'png'})).data,'base64'));
for(const width of [1440,393,320]){
 const b=await browser(base,width,900);
 try{
  await b.c('Network.setBlockedURLs',{urls:[...denied,'*lettering*']});await b.navigate(base+'/');
  const before=await b.evaluate(surface(portalSurfaces));
  await b.c('Network.setBlockedURLs',{urls:denied});await b.navigate(base+'/');await wait(250);
  assert.deepEqual(await b.evaluate(surface(portalSurfaces)),before);ok(true,'All portal surfaces/backgrounds unchanged at '+width);
  const result=await b.evaluate(`(()=>{let t=document.querySelector('.discovery-intro h1>span'),s=getComputedStyle(t);return{icons:document.querySelectorAll('svg.dh-metal-icon').length,rims:document.querySelectorAll('.dh-icon-rim').length,clip:s.backgroundClip,fill:s.webkitTextFillColor,stroke:s.webkitTextStrokeColor,overflow:document.documentElement.scrollWidth>innerWidth}})()`);
  ok(result.icons>8&&result.rims>5&&result.clip==='text'&&result.fill==='rgba(0, 0, 0, 0)'&&!result.overflow,'Jade/gold lettering and two-tone icons render at '+width);
  await photo(b,width+'-portal');report.surfaces.push({width,unchanged:before,result});
  for(const route of ['#kategori','#cari','#permainanku','#offline']){await b.navigate(base+'/'+route);ok(await b.evaluate(`!document.documentElement.scrollWidth||document.documentElement.scrollWidth<=innerWidth`),'No overflow '+width+' '+route)}
  await b.navigate(base+'/');await b.evaluate(`document.getElementById('pwaInstallTop').focus();document.getElementById('pwaInstallTop').click()`);await photo(b,width+'-install');
  await b.evaluate(`document.getElementById('pwaInstall').close()`);
  const first=await b.evaluate(`document.querySelectorAll('.dh-icon-rim').length`);await wait(500);
  ok(await b.evaluate(`document.querySelectorAll('.dh-icon-rim').length===${first}`),'Icon decoration is idempotent at '+width);
  await b.c('Emulation.setEmulatedMedia',{features:[{name:'forced-colors',value:'active'}]});
  ok(await b.evaluate(`getComputedStyle(document.querySelector('.discovery-intro h1>span')).webkitTextFillColor!=='rgba(0, 0, 0, 0)'`),'Forced-colors keeps lettering visible at '+width);
  ok(b.errors.length===0,'No portal JavaScript exceptions at '+width);
 }finally{await b.close()}
}
const ctx={window:{}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../katalog.js'),'utf8'),ctx);
for(const game of ctx.window.DEHAYUK.game.filter(g=>g.slug!=='taman-carita')){
 const b=await browser(base+'/'+game.slug+'/',393,852);
 try{
  const selectors=['html','body','main','#home','#sTitle','h1','[data-dh-main]','[data-dh-menu]>button','.dk-panel'];
  await b.c('Network.setBlockedURLs',{urls:[...denied,'*lettering*']});await b.navigate(base+'/'+game.slug+'/');
  const before=await b.evaluate(surface(selectors));
  await b.c('Network.setBlockedURLs',{urls:denied});await b.navigate(base+'/'+game.slug+'/');await wait(350);
  assert.deepEqual(await b.evaluate(surface(selectors)),before);ok(true,game.slug+': game and menu backgrounds unchanged');
  const result=await b.evaluate(`({title:document.querySelector('.dh-letter-title')?.textContent,ink:document.querySelectorAll('.dh-letter-ink').length,menu:document.querySelectorAll('[data-dh-menu]').length,icons:document.querySelectorAll('[data-dh-menu] svg.dh-metal-icon').length,overflow:document.documentElement.scrollWidth>innerWidth,gameMarkers:document.querySelectorAll('#board .dh-metal-icon,#pieces .dh-metal-icon,#route.dh-metal-icon').length})`);
  ok(!result.overflow&&result.gameMarkers===0,game.slug+': no overflow or board-marker recoloring');
  if(result.menu){ok(result.icons>=2,game.slug+': actual menu icons use the new ink');if(result.title)ok(result.ink>0,game.slug+': heading text uses the new ink')}
  await photo(b,'game-'+game.slug);ok(b.errors.length===0,game.slug+': no JavaScript exceptions');report.games.push({slug:game.slug,...result});
 }finally{await b.close()}
}
fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({checks:report.checks.length,games:report.games,artifacts:out},null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
