/* Isolated UX regression. Uses existing preview/Chrome; never writes a cover or sends scores. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const games=['balok-jatuh','blok-ledak','bola-pantul','iris-buah','jajan-manis','jatuh-buah','oyen-nyebrang','sortir-cairan','susun-kata','tumpuk-lapis'];
const out=path.resolve(__dirname,'../../canvas-check'),failures=[],report=[];let checks=0;
fs.mkdirSync(out,{recursive:true});
function check(value,message){checks++;assert(value,message);}
// Preference migration is tested without browser accounts or player data.
for(const [legacy,current,expected]of [['off',null,'off'],['on',null,'on'],['off','on','on'],[null,null,'on']]){
 const values=new Map(current==null?[]:[['face-motion.v1',current]]),oldScores='{"best":12345,"col":63}';const storage=new Map([['jatuhbuah.baru.v1',oldScores],['jatuhbuah.face-motion.v1',legacy]]),context={window:{DehayukKit:{store:slug=>{check(slug==='jatuh-buah','Preference uses the game namespace');return{get:(k,f)=>values.has(k)?values.get(k):f,set:(k,v)=>values.set(k,v)}}}},localStorage:{getItem:k=>storage.get(k)}};
 vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../jatuh-buah/preferensi.js'),'utf8'),context);check(context.window.JatuhFaceMotion.get()===expected,'Face-motion migration retains preference');context.window.JatuhFaceMotion.set('off');check(values.get('face-motion.v1')==='off','Preference writes only through game store');check(storage.get('jatuhbuah.baru.v1')===oldScores,'Legacy score/collection are unchanged');
}
(async()=>{
 const {browser,wait}=await import('./uji-canvas-experience-cdp.mjs');
 const snapshot=slug=>slug==='balok-jatuh'?`({state:BalokUji.state,seed:BalokUji.seed,score:BalokUji.game?.score})`:slug==='iris-buah'?`({state:IrisUji.getState(),seed:IrisUji.getGame()?.seed,score:IrisUji.getGame()?.score})`:slug==='sortir-cairan'?`SortirCairanGame.snapshot()`:`({state:mode,seed:typeof seedNow!=='undefined'?seedNow:typeof gameSeed!=='undefined'?gameSeed:0,score:typeof core!=='undefined'?(core?.score??core?.n??core?.lvl):typeof G!=='undefined'?G?.score:typeof sim!=='undefined'?sim?.max:0})`;
 async function until(b,expression){for(let n=0;n<100;n++){if(await b.evaluate(expression))return;await wait(70);}throw Error('Timed out: '+expression);}
 for(const slug of games){
  const b=await browser('about:blank',393,852);const item={slug,layouts:[],errors:[]};
  try{
   await b.c('Network.setBlockedURLs',{urls:['*://dehayuk.online/*','*://wa.me/*','*/.netlify/*','*://*.googleapis.com/*','*://*.firebaseio.com/*','*://*.firebasedatabase.app/*']});
   const suffix=slug==='iris-buah'?'?uji=ui':'?uji-ui=1';await b.navigate('http://127.0.0.1:4345/'+slug+'/'+suffix);
   await b.evaluate("document.getElementById('uji')?.remove();document.querySelector('#bMain,#start')?.click()");
   await until(b,`(${snapshot(slug)}).state==='play'||(${snapshot(slug)}).state==='playing'||(${snapshot(slug)}).mode==='play'`);
   await wait(450);
   const before=await b.evaluate(snapshot(slug));
   await b.evaluate("document.getElementById('rAgain').click()");
   const hidden=await b.evaluate(snapshot(slug));check(hidden.state===before.state&&hidden.seed===before.seed,slug+': hidden replay must not restart active run');
   // Right-click must not select, launch, drop or hop.
   const right=await b.evaluate(`(()=>{const c=document.querySelector('#cv,#board,#scene');const before=${snapshot(slug)};if(c){c.dispatchEvent(new PointerEvent('pointerdown',{button:2,pointerType:'mouse',pointerId:989,isPrimary:true,bubbles:true,clientX:innerWidth*.5,clientY:innerHeight*.8}));c.dispatchEvent(new PointerEvent('pointerup',{button:2,pointerType:'mouse',pointerId:989,isPrimary:true,bubbles:true,clientX:innerWidth*.5,clientY:innerHeight*.8}));}return {before,after:${snapshot(slug)}};})()`);
   check(right.before.score===right.after.score&&right.before.seed===right.after.seed,slug+': secondary mouse button ignored');
   if(slug==='blok-ledak'){
    await b.evaluate("cv.focus();cv.dispatchEvent(new KeyboardEvent('keydown',{key:'1',bubbles:true}));");check(await b.evaluate("dragK===0&&dragPid===-2"),'Blok: keyboard selects tray');
    check(await b.evaluate("gOk===1||gOk===2"),'Blok: keyboard draws validated placement preview');
    await b.evaluate("cv.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));");check(await b.evaluate('dragK===-1&&mode===\"play\"'),'Blok: Escape cancels selection without pausing');
    const placement=await b.evaluate("(()=>{cv.dispatchEvent(new KeyboardEvent('keydown',{key:'1',bubbles:true}));const before=core.score;cv.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));cv.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));return core.score>before&&dragK===-1;})()");check(placement,'Blok: keyboard places through the original validated scoring path');
    const lost=await b.evaluate("(()=>{cv.dispatchEvent(new PointerEvent('pointerdown',{button:0,pointerType:'touch',pointerId:71,isPrimary:true,clientX:colX+colW*.5,clientY:trayY}));const acquired=dragPid===71;cv.dispatchEvent(new PointerEvent('lostpointercapture',{pointerId:71}));return acquired&&dragPid===-1&&dragK===-1;})()");check(lost,'Blok: losing capture cancels a real tray selection');
   }
   if(slug==='jatuh-buah'){
    await b.evaluate("cv.dispatchEvent(new PointerEvent('pointerdown',{button:0,pointerType:'touch',pointerId:88,isPrimary:true,bubbles:true,clientX:innerWidth*.5,clientY:innerHeight*.4}));");check(await b.evaluate('aiming&&aimPid===88'),'Jatuh: primary pointer starts aiming');
   }
   await b.evaluate("document.querySelector('#bPause,#pause').click()");await wait(80);
   if(slug==='jatuh-buah')check(await b.evaluate('!aiming&&aimPid===-1'),'Jatuh: pause cancels stale aim');
   const paused=await b.evaluate(snapshot(slug));check(paused.state==='pause'||paused.state==='paused'||paused.mode==='pause',slug+': pause is reachable');
   const pauseShot=await b.c('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(out,slug+'-pause.png'),Buffer.from(pauseShot.data,'base64'));
   await b.evaluate("document.querySelector('#pGo,#resume,#sContinue').click()");
   await until(b,`(${snapshot(slug)}).state==='play'||(${snapshot(slug)}).state==='playing'||(${snapshot(slug)}).mode==='play'`);
   if(slug==='jatuh-buah')check(await b.evaluate("(()=>{const drops=core.drops;cv.dispatchEvent(new PointerEvent('pointerup',{pointerId:88,pointerType:'touch',isPrimary:true,clientX:innerWidth*.7,clientY:innerHeight*.4}));return core.drops===drops;})()"),'Jatuh: old pointer release after resume cannot drop fruit');
   for(const [width,height]of [[320,568],[393,852],[1200,640],[640,360]]){
    await b.viewport(width,height);await wait(250);
    await b.evaluate("const resume=document.querySelector('#resume');if(resume&&!resume.hidden&&resume.getClientRects().length)resume.click()");await wait(80);
    const layout=await b.evaluate(`({width:innerWidth,height:innerHeight,overflow:document.documentElement.scrollWidth>innerWidth,controls:[...document.querySelectorAll('button,#hint')].filter(x=>x.getClientRects().length&&!x.closest('[hidden]')).map(x=>{const r=x.getBoundingClientRect();return{id:x.id||x.getAttribute('aria-label'),w:r.width,h:r.height,left:r.left,right:r.right,top:r.top,bottom:r.bottom}})})`);
    check(!layout.overflow,slug+': no page overflow '+width+'x'+height);
    const clipped=layout.controls.filter(x=>x.right>width+2||x.left<-2||x.top<-2||x.bottom>height+2);
    check(clipped.length===0,slug+': controls inside viewport '+width+'x'+height+JSON.stringify(clipped));item.layouts.push(layout);
    const shot=await b.c('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(out,slug+'-'+width+'x'+height+'.png'),Buffer.from(shot.data,'base64'));
   }
   if(slug==='balok-jatuh'){
    await b.viewport(393,852,3);await b.evaluate("dispatchEvent(new Event('resize'))");await wait(250);
    const d=await b.evaluate("(()=>{const b=document.getElementById('board'),n=document.getElementById('next');return {dpr:devicePixelRatio,board:b.width/b.getBoundingClientRect().width,next:n.width/n.getBoundingClientRect().width};})()");
    check(d.board>=2.9&&d.next>=2.9,'Balok: board and next use DPR3 backing '+JSON.stringify(d));item.dpi=d;
   }
   if(slug==='sortir-cairan'){
    await b.navigate('http://127.0.0.1:4345/sortir-cairan/');await b.evaluate("DehayukKit.store('sortir-cairan').set('active-normal',null);DehayukKit.store('sortir-cairan').set('level',255);document.getElementById('bMain').click()");
    for(const [w,h]of [[320,480],[360,640],[640,360]]){await b.viewport(w,h);await wait(250);const fit=await b.evaluate("(()=>{const box=document.getElementById('board').getBoundingClientRect(),b=[...document.querySelectorAll('.bottle')].map(n=>n.getBoundingClientRect());return{count:b.length,okay:b.every(r=>r.left>=box.left-1&&r.right<=box.right+1&&r.top>=box.top-1&&r.bottom<=box.bottom+1&&r.width>=44&&r.height>=44)};})()");check(fit.count===10&&fit.okay,'Sortir: ten-bottle level fits '+w+'x'+h+' '+JSON.stringify(fit));}
   }
   item.errors=b.errors.slice();check(!b.errors.length,slug+': no uncaught JavaScript error');
   report.push(item);console.log('PASS '+slug+' ('+checks+' cumulative assertions)');
  }catch(e){failures.push(slug+': '+e.message);item.error=e.message;report.push(item);console.error('FAIL '+slug+': '+e.message);}
  finally{await b.close();}
 }
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({checks,failures,report},null,2));console.log(JSON.stringify({checks,failures}));if(failures.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
