import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {browser,wait} from './uji-canvas-experience-cdp.mjs';
const base=process.env.DEHAYUK_PREVIEW_URL||'http://127.0.0.1:4345',out=new URL('../../integration/',import.meta.url);await mkdir(out,{recursive:true});
const checks=[],errors=[],layouts=[];
function ok(value,message){assert(value,message);checks.push(message);console.log('PASS '+message);}
async function open(path,w=393,h=852){const b=await browser('about:blank',w,h);await b.c('Network.setBlockedURLs',{urls:['*://*.googleapis.com/*','*://*.firebaseio.com/*','*://*.firebasedatabase.app/*','*://wa.me/*']});await b.c('Emulation.setFocusEmulationEnabled',{enabled:true});await b.navigate(base+path);return b;}
async function shot(b,name){await writeFile(new URL(name+'.png',out),Buffer.from((await b.c('Page.captureScreenshot',{format:'png'})).data,'base64'));}
async function key(b,key,code=key,n=0){await b.c('Input.dispatchKeyEvent',{type:'keyDown',key,code,windowsVirtualKeyCode:n});await b.c('Input.dispatchKeyEvent',{type:'keyUp',key,code,windowsVirtualKeyCode:n});await wait(60);}
const b=await open('/taman-carita/');
try{
 ok(await b.evaluate('document.documentElement.dataset.dhExperience==="2"'),'Garden loads opt-in v2');
 for(const [w,h]of [[320,568],[393,852],[600,360],[1200,640]]){await b.viewport(w,h);await wait(180);const s=await b.evaluate('({overflow:document.documentElement.scrollWidth>innerWidth,clipped:[...document.querySelectorAll("#sTitle button,#sTitle a")].filter(e=>e.getClientRects().length).filter(e=>{let r=e.getBoundingClientRect();return r.left<0||r.top<0||r.right>innerWidth+1||r.bottom>innerHeight+1}).map(e=>e.id)})');ok(!s.overflow&&!s.clipped.length,'Garden title fits '+w+'x'+h+' '+JSON.stringify(s));await shot(b,'garden-title-'+w);}
 await b.viewport(393,852);await b.evaluate('document.getElementById("bMain").click()');
 ok(await b.evaluate('document.querySelectorAll(".plot").length===16&&document.querySelectorAll(".plot svg").length===16'),'Actual garden has sixteen original vector-soil tiles');
 await b.evaluate('document.querySelectorAll("[data-plot]")[0].focus();document.activeElement.click()');
 ok(await b.evaluate('document.querySelectorAll("[data-plot]")[0].getAttribute("aria-label").includes("Melati")&&document.activeElement.dataset.plot==="0"'),'Planting changes real tile and preserves focus');
 for(let i=0;i<2;i++)await b.evaluate('document.querySelectorAll("[data-plot]")[0].click()');
 ok(await b.evaluate('document.querySelectorAll("[data-plot]")[0].classList.contains("ready")'),'Watering readies the plant with explicit visual and text state');
 await b.evaluate('document.querySelectorAll("[data-plot]")[0].click()');
 ok(await b.evaluate('document.getElementById("hScore").textContent==="15"&&document.querySelectorAll("[data-plot]")[0].getAttribute("aria-label").includes("kosong")'),'Harvest awards original fifteen points and empties tile');
 await key(b,'ArrowRight','ArrowRight',39);ok(await b.evaluate('document.activeElement.dataset.plot==="1"'),'Garden keyboard arrows move roving focus');
 await key(b,'Enter','Enter',13);ok(await b.evaluate('document.querySelectorAll("[data-plot]")[1].getAttribute("aria-label").includes("Melati")'),'Garden Enter performs the real planting action');
 await b.evaluate('document.querySelectorAll("[data-crop]")[2].click();document.querySelectorAll("[data-plot]")[5].click();document.querySelectorAll("[data-plot]")[5].click();document.querySelectorAll("[data-crop]")[3].click();document.querySelectorAll("[data-plot]")[11].click();');
 for(const [w,h]of [[320,568],[393,852],[600,360],[1200,640]]){await b.viewport(w,h);await wait(150);const s=await b.evaluate('({overflow:document.documentElement.scrollWidth>innerWidth,clipped:[...document.querySelectorAll("#sPlay button")].filter(e=>e.getClientRects().length).filter(e=>{let r=e.getBoundingClientRect();return r.left<0||r.top<0||r.right>innerWidth+1||r.bottom>innerHeight+1}).map(e=>e.id||e.dataset.plot),tile:document.querySelector(".plot").getBoundingClientRect().width})');layouts.push({w,h,...s});ok(!s.overflow&&!s.clipped.length,'Garden actual play fits '+w+'x'+h+' '+JSON.stringify(s));await shot(b,'garden-play-'+w);}
 await b.viewport(393,852);await b.evaluate('document.getElementById("bPause").click()');await wait(50);
 ok(await b.evaluate('!document.getElementById("ovPause").hidden&&document.getElementById("sPlay").inert&&document.activeElement.id==="pResume"'),'Garden pause isolates board and focuses Resume');
 const time=await b.evaluate('document.getElementById("hTime").textContent');await wait(1100);ok(await b.evaluate('document.getElementById("hTime").textContent')===time,'Garden pause freezes timer');
 await b.evaluate('document.getElementById("pSet").click()');await wait(350);ok(await b.evaluate('!document.querySelector(".dk-overlay:not([hidden])").inert'),'Nested settings stay interactive above garden pause');
 await b.evaluate('document.querySelector("[data-lapor]").click()');await wait(500);
 ok(await b.evaluate('!!document.querySelector(".dkl:not([hidden])")&&!document.querySelector(".dkl").inert&&document.activeElement.closest(".dkl")!==null'),'Report modal is usable above settings');
 await b.evaluate('document.querySelector(".dkl textarea").focus()');await key(b,'Tab','Tab',9);ok(await b.evaluate('document.activeElement.closest(".dkl")!==null'),'Report keyboard focus remains inside report');
 await key(b,'Escape','Escape',27);ok(await b.evaluate('document.querySelector(".dkl").hidden&&!document.querySelector(".dk-overlay:not([hidden])").inert'),'Closing report restores settings');
 await key(b,'Escape','Escape',27);ok(await b.evaluate('!document.getElementById("ovPause").hidden&&!document.getElementById("ovPause").inert'),'Closing settings restores pause');
 await b.evaluate('document.getElementById("pResume").click();document.getElementById("bPlayHelp").click()');await wait(80);ok(await b.evaluate('document.getElementById("gardenHelp").open&&document.activeElement.closest("#gardenHelp")!==null'),'Native help opens without fighting custom pause focus');
 await key(b,'Escape','Escape',27);ok(await b.evaluate('!document.getElementById("gardenHelp").open&&!document.getElementById("ovPause").inert'),'Native help closes to an actionable paused game');
 await b.evaluate('document.getElementById("pMenu").click();document.getElementById("bDaily").click()');ok(await b.evaluate('document.getElementById("gardenHint").textContent.includes("Harian resmi")'),'Garden first daily attempt clearly official');
 await b.evaluate('document.getElementById("bPause").click();document.getElementById("pMenu").click();document.getElementById("bDaily").click()');ok(await b.evaluate('document.getElementById("gardenHint").textContent.includes("Latihan harian")'),'Garden repeat daily clearly practice');
 errors.push(...b.errors);
}finally{await b.close();}
for(const slug of ['ludo','catur','congklak','tumpuk-lapis']){const x=await open('/'+slug+'/');try{await wait(300);const selector=slug==='tumpuk-lapis'?'#lpOnline':'#bOnline';ok(await x.evaluate(`document.querySelector(${JSON.stringify(selector)})?.dataset.dhService==='unavailable'`),slug+' honestly labels unavailable online server');await x.evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);await wait(100);ok(await x.evaluate('document.querySelector("#dh-online-unavailable").open&&!document.querySelector("#dh-online-unavailable").inert'),slug+' explains unavailable service without a fake lobby');await key(x,'Escape','Escape',27);ok(await x.evaluate('!document.querySelector("#dh-online-unavailable").open'),slug+' service dialog can be dismissed');if(slug==='ludo'){await x.evaluate('document.getElementById("bMain").click()');await wait(200);console.log('LUDO ROLL '+JSON.stringify(await x.evaluate('(()=>{const e=document.getElementById("roll"),l=document.getElementById("rollLabel");return{label:l.textContent,color:getComputedStyle(l).color,background:getComputedStyle(e).background,disabled:e.disabled}})()')));await shot(x,'ludo-play-latest');}errors.push(...x.errors);}finally{await x.close();}}
ok(!errors.length,'No uncaught JavaScript exceptions in integrated tests');
await writeFile(new URL('report.json',out),JSON.stringify({checks,layouts,errors},null,2));console.log('TOTAL '+checks.length+' PASS');
