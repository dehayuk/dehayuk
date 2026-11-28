/* Isolated CDP smoke tests: no scores, reports, or production writes. */
(async()=>{
const {browser,wait}=require('./uji-portal-experience-cdp.cjs');
const fs=require('node:fs');const path=require('node:path');
const assert=require('node:assert/strict');
const base=process.env.DEHAYUK_PREVIEW_URL||'http://127.0.0.1:4345';
if(!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(base))throw Error('Local preview required');
const dir=path.resolve(__dirname,'../../portal-artifacts');fs.mkdirSync(dir,{recursive:true});
const results=[];
for(const [width,height]of [[1440,1000],[393,852],[320,640],[844,390]]){
const b=await browser(base,width,height);
try{
for(const route of ['','#semua','#kategori','#main/ludo','#main/jatuh-buah','#main/taman-carita']){
await b.navigate(base+'/'+route);await wait(800);
const layout=await b.evaluate(`({width:innerWidth,overflow:document.documentElement.scrollWidth>innerWidth,visibleGame:!!document.querySelector('#stage iframe'),stage:(()=>{let r=document.querySelector('#stage').getBoundingClientRect();return {width:r.width,height:r.height}})(),title:document.title})`);
const shot=await b.c('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
fs.writeFileSync(path.join(dir,(process.env.PORTAL_PHASE||'after')+'-'+width+'-'+(route.replace('#','').replaceAll('/','-')||'home')+'.png'),Buffer.from(shot.data,'base64'));
results.push({route,width,height,...layout});
assert.equal(layout.overflow,false,`Horizontal overflow at ${width} ${route}`);
if(route.startsWith('#main/'))assert.equal(layout.visibleGame,true,`Player frame missing at ${width} ${route}`);
}
results.push({width,errors:b.errors});
assert.equal(b.errors.length,0,`Unhandled exceptions at ${width}`);
}finally{await b.close()}
}
fs.writeFileSync(path.join(dir,(process.env.PORTAL_PHASE||'after')+'-layout.json'),JSON.stringify(results,null,2));console.log(JSON.stringify(results,null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
