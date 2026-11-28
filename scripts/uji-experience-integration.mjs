import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {browser,wait} from './uji-canvas-experience-cdp.mjs';
import {runTamanBrowser} from './uji-taman-browser.mjs';
const base=process.env.DEHAYUK_PREVIEW_URL||'http://127.0.0.1:4345',out=new URL('../../integration/',import.meta.url);await mkdir(out,{recursive:true});
const checks=[],errors=[],layouts=[];
function ok(value,message){assert(value,message);checks.push(message);console.log('PASS '+message);}
async function open(path,w=393,h=852){const b=await browser('about:blank',w,h);await b.c('Network.setBlockedURLs',{urls:['*://*.googleapis.com/*','*://*.firebaseio.com/*','*://*.firebasedatabase.app/*','*://wa.me/*']});await b.c('Emulation.setFocusEmulationEnabled',{enabled:true});await b.navigate(base+path);return b;}
async function shot(b,name){await writeFile(new URL(name+'.png',out),Buffer.from((await b.c('Page.captureScreenshot',{format:'png'})).data,'base64'));}
async function key(b,key,code=key,n=0){await b.c('Input.dispatchKeyEvent',{type:'keyDown',key,code,windowsVirtualKeyCode:n});await b.c('Input.dispatchKeyEvent',{type:'keyUp',key,code,windowsVirtualKeyCode:n});await wait(60);}
// The original timed SVG garden has been replaced by Gemini's 3D solo engine.
// Use its actual slot picker, engine commands, rendering and persisted reload;
// testing the retired 16-plot UI would prove nothing about the deployed game.
const taman=await runTamanBrowser({base,output:new URL('taman-3d/',out)});
ok(taman.play.claimedViaPicker&&taman.play.pid==='p1','3D garden claims a farmer through the actual picker');
ok(taman.play.render.triangles>0&&taman.play.render.calls>0&&!taman.play.render.contextLost,'3D garden renders a real WebGL world');
ok(taman.play.plant.crop==='wheat'&&taman.play.plant.coinsAfter<taman.play.plant.coinsBefore,'3D garden plants through the real rules and pays the seed cost');
ok(taman.play.reloadPreserved&&taman.play.saveStatus==='saved','3D garden reload preserves the farm, crop and wallet');
for(const layout of taman.layouts){layouts.push(layout);ok(!layout.overflow&&layout.controls>0,'3D garden actual controls fit '+layout.width+'x'+layout.height);}
ok(!taman.errors.length,'3D garden has no browser, module or asset errors');
errors.push(...taman.errors);
for(const slug of ['ludo','catur','congklak','tumpuk-lapis']){const x=await open('/'+slug+'/');try{await wait(300);const selector=slug==='tumpuk-lapis'?'#lpOnline':'#bOnline';ok(await x.evaluate(`document.querySelector(${JSON.stringify(selector)})?.dataset.dhService==='unavailable'`),slug+' honestly labels unavailable online server');await x.evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);await wait(100);ok(await x.evaluate('document.querySelector("#dh-online-unavailable").open&&!document.querySelector("#dh-online-unavailable").inert'),slug+' explains unavailable service without a fake lobby');await key(x,'Escape','Escape',27);ok(await x.evaluate('!document.querySelector("#dh-online-unavailable").open'),slug+' service dialog can be dismissed');if(slug==='ludo'){await x.evaluate('document.getElementById("bMain").click()');await wait(200);console.log('LUDO ROLL '+JSON.stringify(await x.evaluate('(()=>{const e=document.getElementById("roll"),l=document.getElementById("rollLabel");return{label:l.textContent,color:getComputedStyle(l).color,background:getComputedStyle(e).background,disabled:e.disabled}})()')));await shot(x,'ludo-play-latest');}errors.push(...x.errors);}finally{await x.close();}}
ok(!errors.length,'No uncaught JavaScript exceptions in integrated tests');
await writeFile(new URL('report.json',out),JSON.stringify({checks,layouts,errors,taman},null,2));console.log('TOTAL '+checks.length+' PASS');
