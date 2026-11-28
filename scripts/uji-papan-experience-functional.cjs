const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),out=path.resolve(root,'../board-artifacts'),base=process.env.DEHAYUK_BOARD_BASE||'http://127.0.0.1:4345';
let checks=0;const ok=(v,m)=>{assert(v,m);checks++;console.log('PASS '+m);};
async function until(b,t,ms=10000){const end=Date.now()+ms;while(Date.now()<end){if(await b.evaluate(t))return;await new Promise(r=>setTimeout(r,60));}throw Error('Timed out: '+t);}
async function key(b,key,code,n){await b.c('Input.dispatchKeyEvent',{type:'keyDown',key,code,windowsVirtualKeyCode:n});await b.c('Input.dispatchKeyEvent',{type:'keyUp',key,code,windowsVirtualKeyCode:n});}
async function shot(b,name){const{data}=await b.c('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data,'base64'));}
(async()=>{
 const {browser,wait}=await import('./uji-canvas-experience-cdp.mjs');
 const open=async url=>{const b=await browser(url,390,844);await b.c('Emulation.setFocusEmulationEnabled',{enabled:true});return b;};
 fs.mkdirSync(out,{recursive:true});const errors=[];
 let b=await open(base+'/ludo/?uji=ui');
 try{
  await b.c('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});await b.navigate(base+'/ludo/?uji=ui');
  await b.evaluate('document.getElementById("uji").remove();document.getElementById("localMode").click();document.getElementById("bMain").click()');
  ok(await b.evaluate('document.querySelectorAll("#board .safe-square").length===4&&document.querySelector("#board .safe-square path").getAttribute("fill")==="#ffdc65"'),'Ludo safe-square emblems are bold, opaque and contrast-filled');
  await b.evaluate('document.getElementById("roll").click()');await wait(70);
  ok(await b.evaluate('!document.querySelector("#die.rolling")&&document.getElementById("diceThrow").hidden'),'System reduced motion suppresses thrown dice animation');
  await b.evaluate('LudoUji.setState(LudoMesin.roll(LudoMesin.create(2,true,77),6))');
  const state=await b.evaluate('JSON.stringify(LudoUji.getState())');await b.evaluate('document.getElementById("pause").click()');await wait(450);
  ok(await b.evaluate('document.getElementById("modal").open&&JSON.stringify(LudoUji.getState())')===state,'Ludo pause keeps exact state');
  await b.evaluate('document.getElementById("resume").click()');await wait(80);await b.evaluate('document.querySelector(".choice").focus()');
  ok(await b.evaluate('document.querySelectorAll("#route .route-line").length===1'),'Ludo keyboard selection previews legal route');
  errors.push(...b.errors);
 }finally{await b.close();}
 b=await open(base+'/catur/');
 try{
  await b.evaluate('document.getElementById("bMain").click()');await until(b,'document.querySelectorAll(".key-square").length===64&&phase==="input"');
  ok(await b.evaluate(`document.querySelectorAll('.key-square[tabindex="0"]').length===1`),'Chess board has one keyboard entry and64 semantic squares');
  await b.evaluate(`document.querySelector('[data-square="12"]').focus()`);await key(b,'Enter','Enter',13);
  ok(await b.evaluate(`document.querySelector('[data-square="12"]').getAttribute('aria-selected')==='true'`),'Keyboard selects white e2 pawn');
  await shot(b,'after-catur-keyboard');
  await key(b,'ArrowUp','ArrowUp',38);await key(b,'ArrowUp','ArrowUp',38);await key(b,'Enter','Enter',13);await wait(100);
  ok(await b.evaluate('G.info.papan[28]==="P"&&G.k.langkah[0]==="e2e4"'),'Keyboard e2-e4 commits through unchanged chess engine');
  await b.evaluate('startGame("duo",{k:CT.baru("7k/P7/8/8/8/8/8/7K w - - 0 1")})');await until(b,'phase==="input"');
  await b.evaluate('focusSquare(48)');await key(b,'Enter','Enter',13);await key(b,'ArrowUp','ArrowUp',38);await key(b,'Enter','Enter',13);await wait(50);
  ok(await b.evaluate('document.querySelectorAll("#promo button").length===4&&new Set([...document.querySelectorAll("#promo button")].map(e=>e.getAttribute("aria-label"))).size===4'),'Promotion choices each have distinct accessible names');
  ok(await b.evaluate('document.activeElement.closest("#promo")!==null'),'Promotion receives keyboard focus');
  await shot(b,'after-catur-promotion');
  await key(b,'Tab','Tab',9);ok(await b.evaluate('document.activeElement.closest("#promo")!==null'),'Promotion contains Tab focus');
  await key(b,'Escape','Escape',27);ok(await b.evaluate('!document.getElementById("promo")&&document.activeElement.dataset.square==="48"'),'Cancel promotion restores original board focus');
  errors.push(...b.errors);
 }finally{await b.close();}
 b=await open(base+'/congklak/');
 try{
  await b.evaluate('document.getElementById("bMain").click()');await until(b,'!document.getElementById("boardControls").hidden');
  await b.evaluate('document.getElementById("boardControls").click()');await wait(80);
  ok(await b.evaluate('!document.getElementById("pitPanel").hidden&&document.querySelectorAll("#pitButtons button").length===7'),'Congklak exposes seven optional accessible pit controls');
  ok(await b.evaluate('[...document.querySelectorAll("#pitButtons button")].every(b=>/Lubang [1-7], 7 biji/.test(b.getAttribute("aria-label")))'),'Congklak controls announce real seed counts');
  await shot(b,'after-congklak-controls');
  await b.evaluate('document.querySelector("#pitButtons button:not(:disabled)").click()');await wait(80);
  ok(await b.evaluate('document.querySelectorAll("#pitButtons button:disabled").length===7'),'Congklak locks repeated input during sowing');
  await b.evaluate('document.getElementById("bPause").click()');const before=await b.evaluate('document.getElementById("pitSummary").textContent');
  await key(b,'2','Digit2',50);await wait(80);
  ok(await b.evaluate('!document.getElementById("sPause").hidden&&document.getElementById("pitSummary").textContent')===before,'Congklak shortcut cannot move behind pause');
  errors.push(...b.errors);
 }finally{await b.close();}
 b=await open(base+'/mahjong-nusantara/');
 try{
  await b.evaluate(`document.getElementById('modeClassic').click();document.getElementById('bMain').click();document.querySelector('.tile[aria-disabled="false"]').focus();document.activeElement.click()`);
  ok(await b.evaluate(`document.activeElement.matches('.tile[aria-pressed="true"]')`),'Mahjong classic preserves focus after selecting tile');
  ok(await b.evaluate(`document.querySelectorAll('.tile[tabindex="0"]').length===1`),'Mahjong has one roving board entry');
  await b.evaluate('document.getElementById("back").click();document.getElementById("daily").click()');
  ok(await b.evaluate('document.getElementById("region").textContent.includes("Harian resmi")'),'First Mahjong daily is labelled official');
  await b.evaluate('document.getElementById("back").click();document.getElementById("daily").click()');
  ok(await b.evaluate('document.getElementById("region").textContent.includes("Latihan harian")'),'Repeated Mahjong daily is training, not another official attempt');
  await b.evaluate('document.getElementById("back").click();document.getElementById("modeSlots").click();document.getElementById("bMain").click()');
  const save=await b.evaluate('JSON.parse(localStorage.getItem("dehayuk.mahjong-nusantara.slots.run"))'),E=require(root+'/mahjong-nusantara/mesin.js');
  for(const id of E.solveSlots(save.board,save.tray)){await b.evaluate(`document.querySelector('[data-id="${id}"]').click()`);await wait(240);}
  await until(b,'document.getElementById("modal").open');await b.evaluate('document.getElementById("dialogClose").click()');
  ok(await b.evaluate('!document.getElementById("home").hidden&&!document.getElementById("modal").open'),'Closing Mahjong win returns to usable menu instead of inert empty board');
  errors.push(...b.errors);
 }finally{await b.close();}
 ok(!errors.length,'No uncaught JavaScript errors: '+errors.join(', '));
 fs.writeFileSync(path.join(out,'functional-report.json'),JSON.stringify({checks,errors},null,2));console.log('TOTAL PASS '+checks);
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
