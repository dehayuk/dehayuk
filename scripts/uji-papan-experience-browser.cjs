/* Isolated CDP contexts; never connects to or changes a user's saved game. */
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..'), out = path.resolve(root, '../board-artifacts');
const base = process.env.DEHAYUK_BOARD_BASE || 'http://127.0.0.1:4345';
const phase = process.argv.includes('--before') ? 'before' : 'after';
async function until(b, test, timeout = 10000) { const end = Date.now()+timeout; while(Date.now()<end){if(await b.evaluate(test))return;await new Promise(r=>setTimeout(r,80));}throw Error('Timed out: '+test); }
async function shot(b, name){const {data}=await b.c('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});fs.writeFileSync(path.join(out, phase+'-'+name+'.png'),Buffer.from(data,'base64'));}
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const {browser,wait}=await import('./uji-canvas-experience-cdp.mjs');
 const results=[];
 for(const slug of ['ludo','catur','congklak','mahjong-nusantara'])for(const [width,height] of [[390,844],[1200,640]]){
  const b=await browser(base+'/'+slug+'/',width,height);
  try{
   await b.evaluate('document.fonts.ready');
   await b.evaluate('document.getElementById("bMain").click()');
   await wait(700);
   await shot(b,slug+'-'+width);
   results.push({slug,width,height,errors:b.errors,body:await b.evaluate('document.body.innerText.slice(-800)')});
  }finally{await b.close();}
 }
 fs.writeFileSync(path.join(out,phase+'-report.json'),JSON.stringify(results,null,2));
 assert(results.every(r=>!r.errors.length),'Uncaught browser exception');
 console.log(JSON.stringify(results.map(r=>({slug:r.slug,width:r.width,errors:r.errors})),null,2));
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
