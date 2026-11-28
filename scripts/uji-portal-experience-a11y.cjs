/* Focus, accessible names, and touch-target smoke checks; not a complete WCAG audit. */
(async()=>{
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {browser,wait}=require('./uji-portal-experience-cdp.cjs');
const base=process.env.DEHAYUK_PREVIEW_URL||'http://127.0.0.1:4345';
if(!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(base))throw Error('Local preview required');
const output=path.resolve(__dirname,'../../portal-artifacts'),results=[];
for(const width of [320,393,1440]){
const b=await browser(base,width,900);
try{
for(const route of ['','#semua','#kategori','#k-santai','#cari','#offline','#main/ludo']){
await b.navigate(base+'/'+route);await wait(200);
const result=await b.evaluate(`(()=>{const visible=e=>{let r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&!e.closest('[hidden]')};const controls=[...document.querySelectorAll('button,a,input')].filter(visible);return {route:location.hash,targets:controls.map(e=>{let r=e.getBoundingClientRect();return{tag:e.tagName,id:e.id,name:e.getAttribute('aria-label')||e.innerText||e.title||'',width:r.width,height:r.height}}).filter(e=>e.width<43.9||e.height<43.9),unnamed:controls.filter(e=>!e.getAttribute('aria-label')&&!e.innerText.trim()&&!e.title&&!e.getAttribute('placeholder')).map(e=>e.id),overflow:document.documentElement.scrollWidth>innerWidth}})()`);
results.push({width,...result});
assert.equal(result.unnamed.length,0,'Unnamed controls '+width+' '+route);
assert.equal(result.overflow,false,'Overflow '+width+' '+route);
}
await b.navigate(base+'/#main/ludo');await b.evaluate(`document.getElementById('pHelp').click()`);await wait(500);
fs.writeFileSync(path.join(output,'a11y-'+width+'-help.png'),Buffer.from((await b.c('Page.captureScreenshot',{format:'png'})).data,'base64'));
assert.equal(await b.evaluate(`document.activeElement.closest('#playerHelp')!==null`),true,'Focus enters modal');
await b.evaluate(`document.getElementById('playerHelp').close()`);await wait(100);
assert.equal(await b.evaluate(`document.activeElement.id`),'pHelp','Focus returns to trigger');
await b.c('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
assert.equal(await b.evaluate(`matchMedia('(prefers-reduced-motion:reduce)').matches`),true,'Reduced-motion media available');
assert.equal(b.errors.length,0,'Unhandled browser exceptions');
}finally{await b.close()}
}
fs.writeFileSync(path.join(output,'a11y-results.json'),JSON.stringify(results,null,2));console.log(JSON.stringify({views:results.length,smallTargets:results.filter(r=>r.targets.length),unnamed:0,overflow:0},null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
