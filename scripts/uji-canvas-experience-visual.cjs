/* Read-only browser smoke check. Browser contexts and all storage are temporary. */
const fs = require('node:fs'), path = require('node:path');
const games = ['balok-jatuh','blok-ledak','bola-pantul','iris-buah','jajan-manis','jatuh-buah','oyen-nyebrang','sortir-cairan','susun-kata','tumpuk-lapis'];
(async()=>{
 const {browser,wait}=await import('./uji-canvas-experience-cdp.mjs');
 const out=path.resolve(__dirname,'../../canvas-shots');fs.mkdirSync(out,{recursive:true});
 const report=[];
 for(const slug of games){
  const b=await browser('http://127.0.0.1:4345/'+slug+'/?uji-ui=1',393,852);
  try{
   await b.c('Network.setBlockedURLs',{urls:['*://dehayuk.online/*','*://wa.me/*','*/.netlify/*']});
   await b.evaluate("document.querySelector('#bMain,#start')?.click()");await wait(1100);
   const metrics=await b.evaluate(`({title:document.title,buttons:[...document.querySelectorAll('button')].filter(x=>x.getClientRects().length).map(x=>({id:x.id,text:x.innerText,r:{w:x.getBoundingClientRect().width,h:x.getBoundingClientRect().height}})),canvas:[...document.querySelectorAll('canvas')].map(c=>({id:c.id,w:c.width,h:c.height,css:{w:c.getBoundingClientRect().width,h:c.getBoundingClientRect().height}})),overflow:document.documentElement.scrollWidth>innerWidth})`);
   const shot=await b.c('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(out,slug+'-mobile.png'),Buffer.from(shot.data,'base64'));
   await b.evaluate("document.querySelector('#bPause,#pause')?.click()");await wait(120);
   const pause=await b.c('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(out,slug+'-pause.png'),Buffer.from(pause.data,'base64'));
   report.push({slug,metrics,errors:b.errors});
  }finally{await b.close();}
 }
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
