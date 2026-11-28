/* Private browser scenes: actual gestures for gameplay, forced lifecycle only for result-panel inspection. */
const fs=require('node:fs'),path=require('node:path'),out=path.resolve(__dirname,'../../canvas-scenes');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const{browser,wait}=await import('./uji-canvas-experience-cdp.mjs');const report=[];
 for(const slug of ['balok-jatuh','blok-ledak','bola-pantul','iris-buah','jajan-manis','jatuh-buah','oyen-nyebrang','susun-kata','tumpuk-lapis'].filter(s=>!process.argv[2]||process.argv.slice(2).includes(s))){
  const b=await browser('http://127.0.0.1:4345/'+slug+'/'+(slug==='iris-buah'?'?uji=ui':'?uji-ui=1'),393,852);
  try{
   await b.c('Emulation.setFocusEmulationEnabled',{enabled:true});
   if(slug==='iris-buah')await b.evaluate('document.getElementById("relax").click()');
   await b.evaluate("document.getElementById('uji')?.remove();document.querySelector('#bMain,#start').click()");await wait(1500);
   if(slug==='balok-jatuh')for(let i=0;i<3;i++){await b.c('Input.dispatchKeyEvent',{type:'keyDown',key:' ',code:'Space',windowsVirtualKeyCode:32});await b.c('Input.dispatchKeyEvent',{type:'keyUp',key:' ',code:'Space',windowsVirtualKeyCode:32});await wait(250);}
   if(slug==='blok-ledak')await b.evaluate("cv.focus();cv.dispatchEvent(new KeyboardEvent('keydown',{key:'1',bubbles:true}));cv.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))");
   if(slug==='iris-buah'){
    let fruit;for(let i=0;i<60;i++){fruit=await b.evaluate("(()=>{const o=IrisUji.getGame()?.objects.find(o=>!o.cut&&o.type!==6&&o.y>.25&&o.y<.85);return o?{x:o.x*innerWidth,y:o.y*innerHeight,r:o.r*innerHeight}:null})()");if(fruit)break;await wait(100);}
    if(!fruit)throw Error('No natural fruit spawn for gesture test');
    const before=await b.c('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(out,slug+'-natural-spawn.png'),Buffer.from(before.data,'base64'));
    // Re-read after screenshot encoding: moving fruit cannot be hit using a stale coordinate.
    for(let attempt=0;attempt<12;attempt++){
     fruit=await b.evaluate("(()=>{const c=document.getElementById('scene').getBoundingClientRect(),o=IrisUji.getGame()?.objects.find(o=>!o.cut&&o.type!==6&&o.y>.25&&o.y<.85);return o?{x:c.left+o.x*c.width,y:c.top+o.y*c.height,r:o.r*c.height}:null})()");
     if(!fruit){await wait(120);continue;}
     const x1=Math.max(2,fruit.x-fruit.r*1.4),x2=Math.min(391,fruit.x+fruit.r*1.4);
     await b.c('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x1,y:fruit.y,id:1}]});
     await b.c('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x2,y:fruit.y,id:1}]});
     await b.c('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
     if(await b.evaluate('IrisUji.getGame().sliced>0'))break;
     await wait(60);
    }
    require('node:assert/strict')(await b.evaluate('IrisUji.getGame().score>0&&IrisUji.getGame().sliced>0'),'A real touch swipe must cut a naturally spawned fruit');
   }
   const shot=await b.c('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(out,slug+'-action.png'),Buffer.from(shot.data,'base64'));
   const action=await b.evaluate("typeof IrisUji!=='undefined'?{score:IrisUji.getGame()?.score,pieces:IrisUji.getPieces().length}:null");
   if(slug==='balok-jatuh')await b.evaluate("document.getElementById('pause').click();document.getElementById('finish').click()");
   else if(slug==='iris-buah')await b.evaluate('IrisUji.finish()');
   else await b.evaluate('endGame(false)');await wait(800);
   const result=await b.c('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(out,slug+'-result.png'),Buffer.from(result.data,'base64'));
   report.push({slug,action,errors:b.errors});console.log('SCENE '+slug+' '+JSON.stringify({action,errors:b.errors}));
  }finally{await b.close();}
 }
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
