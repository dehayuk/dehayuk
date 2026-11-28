/* Real nested Settings -> Report flow; opens forms but never submits data. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),out=path.resolve(root,'../board-artifacts'),base=process.env.DEHAYUK_BOARD_BASE||'http://127.0.0.1:4345';
let checks=0;const ok=(v,m)=>{assert(v,m);checks++;console.log('PASS '+m);};
async function key(b,key,code,n){await b.c('Input.dispatchKeyEvent',{type:'keyDown',key,code,windowsVirtualKeyCode:n});await b.c('Input.dispatchKeyEvent',{type:'keyUp',key,code,windowsVirtualKeyCode:n});}
(async()=>{
 const{browser,wait}=await import('./uji-canvas-experience-cdp.mjs');const errors=[];
 for(const[slug,selector]of[['ludo','#settings'],['catur','#bSetelan'],['congklak','#bSetelan'],['mahjong-nusantara','.settings']]){
  const b=await browser(base+'/'+slug+'/',390,844);
  try{
   await b.c('Emulation.setFocusEmulationEnabled',{enabled:true});
   ok(await b.evaluate('window.DehayukExperience?.version===2'),slug+' loads v2 adapter');
   await b.evaluate(`document.querySelector(${JSON.stringify(selector)}).focus();document.querySelector(${JSON.stringify(selector)}).click()`);await wait(300);
   ok(await b.evaluate('!!document.activeElement.closest(".dk-overlay")'),slug+' settings receives focus');
   for(let i=0;i<10;i++)await key(b,'Tab','Tab',9);
   ok(await b.evaluate('!!document.activeElement.closest(".dk-overlay")'),slug+' settings contains Tab focus');
   await b.evaluate('document.querySelector("[data-lapor]").focus();document.querySelector("[data-lapor]").click()');
   for(let i=0;i<50;i++){if(await b.evaluate('!!document.querySelector(".dkl:not([hidden])")'))break;await wait(80);}await wait(100);
   ok(await b.evaluate('!!document.querySelector(".dkl:not([hidden])")&&!document.querySelector(".dkl").closest("[inert]")'),slug+' report form is usable above settings');
   await b.evaluate('document.querySelector(".dkl textarea").focus()');
   ok(await b.evaluate('!!document.activeElement.closest(".dkl")'),slug+' report textarea receives focus');
   for(let i=0;i<12;i++)await key(b,'Tab','Tab',9);
   ok(await b.evaluate('!!document.activeElement.closest(".dkl")'),slug+' report contains Tab focus');
   await key(b,'Escape','Escape',27);await wait(100);
   ok(await b.evaluate('document.querySelector(".dkl").hidden&&!!document.activeElement.closest(".dk-overlay")'),slug+' closing report restores settings');
   await key(b,'Escape','Escape',27);await wait(100);
   ok(await b.evaluate(`!document.querySelector('.dk-overlay:not([hidden])')&&document.activeElement===document.querySelector(${JSON.stringify(selector)})`),slug+' closing settings restores launcher focus');
   errors.push(...b.errors);
  }finally{await b.close();}
 }
 ok(!errors.length,'No modal JavaScript errors');fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'modals-report.json'),JSON.stringify({checks,errors},null,2));console.log('TOTAL PASS '+checks);
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
