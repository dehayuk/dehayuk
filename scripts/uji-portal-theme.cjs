/* Local preview only, isolated browser storage. Screenshots + targeted theme
   regression checks, not a claim of a comprehensive accessibility audit. */
(async()=>{
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {browser,wait}=require('./uji-portal-experience-cdp.cjs');
const base=process.env.DEHAYUK_PREVIEW_URL||'http://127.0.0.1:4345';
assert(/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(base),'Local preview required');
const out=path.resolve(__dirname,'../../theme-artifacts');fs.mkdirSync(out,{recursive:true});
const report={checks:[],views:[],contrast:[]};
const ok=(condition,message)=>{assert(condition,message);report.checks.push(message)};
const luminance=hex=>{const rgb=hex.match(/[\da-f]{2}/gi).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722};
for(const[name,fg,bg]of [
 ['body','#faf6e9','#041b1c'],['secondary on raised panel','#b6d0c7','#123e3e'],
 ['secondary on category lightest stop','#b6d0c7','#17594f'],
 ['gold on raised panel','#edce83','#123e3e'],['gold on selected control','#fff0bb','#254c3f'],
 ...['#fff0bb','#edce83','#d5aa55'].map(bg=>['primary gold gradient stop','#06483d',bg])
]){const a=luminance(fg),b=luminance(bg),ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);ok(ratio>=4.5,name+' meets 4.5:1 text contrast');report.contrast.push({name,fg,bg,ratio:+ratio.toFixed(2)})}
for(const[width,height]of [[1440,1000],[393,852],[320,640],[768,1024]]){
 const b=await browser(base,width,height);
 const capture=async(name,full=false)=>fs.writeFileSync(path.join(out,width+'-'+name+'.png'),Buffer.from((await b.c('Page.captureScreenshot',{format:'png',captureBeyondViewport:full})).data,'base64'));
 try{
  await b.c('Page.addScriptToEvaluateOnNewDocument',{source:`localStorage.setItem('dehayuk.recent',JSON.stringify(['taman-carita','susun-kata','blok-ledak']));localStorage.setItem('dehayuk.simpan',JSON.stringify(['taman-carita','ludo']));`});
  await b.navigate(base+'/');
  // Exercise offscreen lazy images before checking the selected source.
  await b.evaluate(`document.querySelector('.recent').scrollIntoView({block:'center',behavior:'instant'})`);await wait(350);
  const home=await b.evaluate(`(()=>{const e=document.querySelector('.recent[data-slug="taman-carita"] img'),i=document.getElementById('pwaInstallTop'),r=i.getBoundingClientRect(),s=getComputedStyle(i);return {cover:e.currentSrc,loaded:e.complete&&e.naturalWidth>0,aspect:e.parentElement.getBoundingClientRect().width/e.parentElement.getBoundingClientRect().height,install:{name:i.getAttribute('aria-label'),text:i.textContent.trim(),width:r.width,height:r.height,color:s.color,background:s.backgroundImage},gold:getComputedStyle(document.documentElement).getPropertyValue('--accent').trim(),bg:getComputedStyle(document.documentElement).getPropertyValue('--bg').trim(),recent:JSON.parse(localStorage.getItem('dehayuk.recent'))};})()`);
  ok(home.loaded&&home.cover.includes('taman-carita-cerita-adventure-20261128.webp'),'Latest Taman cover is loaded in recent games at '+width);
  ok(Math.abs(home.aspect-1.6)<.03,'Recent cover preserves the complete 16:10 composition at '+width);
  ok(home.install.name==='Pasang aplikasi Dehayuk'&&!home.install.text,'Install is icon-only and has an accessible name at '+width);
  ok(home.install.width===44&&home.install.height===44,'Install has a compact 44px touch target at '+width);
  ok(home.install.color==='rgb(6, 72, 61)'&&home.install.background.includes('rgb(237, 206, 131)'),'Actual primary control uses tested jade ink on the unchanged gold material at '+width);
  ok(home.gold==='#edce83'&&home.bg==='#041b1c','Emerald/champagne tokens are active at '+width);
  ok(home.recent.join(',')==='taman-carita,susun-kata,blok-ledak','Existing recent-game storage format is preserved at '+width);
  await capture('recent');await b.evaluate(`scrollTo({top:0,behavior:'instant'})`);await wait(100);await capture('home',true);
  // Existing fallback install sheet must still work when a native prompt is absent.
  await b.evaluate(`document.getElementById('pwaInstallTop').focus();document.getElementById('pwaInstallTop').click()`);await wait(150);
  ok(await b.evaluate(`document.getElementById('pwaInstall').open&&document.activeElement.closest('#pwaInstall')!==null`),'Install sheet opens with contained focus at '+width);
  ok(await b.evaluate(`getComputedStyle(document.querySelector('.pwa-dialog')).backgroundImage.includes('rgb(28, 98, 87)')`),'Install dialog shares the emerald theme at '+width);
  ok(await b.evaluate(`(()=>{let r=document.getElementById('pwaInstall').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight})()`),'Install dialog fits the viewport at '+width);
  await capture('install');
  await b.c('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
  await b.c('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await wait(100);
  ok(await b.evaluate(`!document.getElementById('pwaInstall').open&&document.activeElement.id==='pwaInstallTop'`),'Escape restores install-trigger focus at '+width);
  for(const route of ['','#semua','#kategori','#k-santai','#permainanku','#cari','#offline','#main/ludo']){
   await b.navigate(base+'/'+route);await wait(120);
   const result=await b.evaluate(`({route:location.hash,overflow:document.documentElement.scrollWidth>innerWidth,bodyColor:getComputedStyle(document.body).color,bg:getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()})`);
   ok(!result.overflow&&result.bg==='#041b1c'&&result.bodyColor==='rgb(250, 246, 233)','Themed route without overflow at '+width+' '+(route||'home'));
   report.views.push({width,height,...result});
   if(['#kategori','#permainanku','#offline','#main/ludo'].includes(route))await capture(route.slice(1).replace('/','-'));
  }
  await b.evaluate(`document.getElementById('pHelp').click()`);await wait(100);await capture('help');
  ok(await b.evaluate(`getComputedStyle(document.querySelector('.player-help-head')).backgroundColor==='rgb(11, 48, 49)'`),'Player help uses emerald rather than old navy at '+width);
  await b.evaluate(`document.getElementById('playerHelp').close()`);
  ok(b.errors.length===0,'No unhandled JavaScript exception at '+width);
 }finally{await b.close()}
}
// Preserve the existing standalone hiding rule, reduced motion, and high-contrast outline.
const b=await browser(base,393,852);
try{
 await b.evaluate(`document.documentElement.classList.add('pwa-standalone')`);
 ok(await b.evaluate(`getComputedStyle(document.getElementById('pwaInstallTop')).display==='none'`),'Standalone app still hides redundant install button');
 await b.c('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
 ok(await b.evaluate(`getComputedStyle(document.querySelector('.thumb')).transitionDuration==='0s'`),'Reduced-motion preference is respected');
 await b.evaluate(`document.documentElement.classList.remove('pwa-standalone');document.getElementById('pwaInstallTop').focus()`);
 await b.c('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
 await b.c('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
 await b.evaluate(`document.getElementById('pwaInstallTop').focus()`);
 ok(await b.evaluate(`getComputedStyle(document.getElementById('pwaInstallTop')).outlineStyle!=='none'`),'Icon-only install retains visible keyboard focus');
}finally{await b.close()}
fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify({checks:report.checks.length,views:report.views.length,contrast:report.contrast,artifacts:out},null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
