/* Node >=22, an existing debug browser, and an existing local preview. No browser-global close. */
export const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
export async function browser(url='about:blank',width=393,height=852){
 const info=await fetch(process.env.CANVAS_DEBUG_URL||'http://127.0.0.1:'+(process.env.DEHAYUK_CDP_PORT||9224)+'/json/version').then(r=>r.json()),ws=new WebSocket(info.webSocketDebuggerUrl),pending=new Map(),errors=[];let serial=0,session;
 const call=(method,params={},sessionId)=>new Promise((resolve,reject)=>{const id=++serial,timer=setTimeout(()=>{pending.delete(id);reject(Error(method+' timed out'));},20000);pending.set(id,{resolve:value=>{clearTimeout(timer);resolve(value);},reject:error=>{clearTimeout(timer);reject(error);}});ws.send(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})}));});
 ws.onmessage=({data})=>{const m=JSON.parse(data);if(pending.has(m.id)){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);};
 await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});
 const {browserContextId}=await call('Target.createBrowserContext');const {targetId}=await call('Target.createTarget',{url:'about:blank',browserContextId,background:true});({sessionId:session}=await call('Target.attachToTarget',{targetId,flatten:true}));
 const c=(method,params={})=>call(method,params,session);
 const evaluate=async expression=>{const result=await c('Runtime.evaluate',{expression:`(()=>eval(${JSON.stringify(expression)}))()`,returnByValue:true,awaitPromise:true});if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description||JSON.stringify(result.exceptionDetails));return result.result.value;};
 for(const domain of ['Page','Runtime','Network'])await c(domain+'.enable');await c('Network.setBypassServiceWorker',{bypass:true});await c('Network.setCacheDisabled',{cacheDisabled:true});
 await c('Network.setBlockedURLs',{urls:['*://dehayuk.online/*','*://wa.me/*','*/.netlify/*','*://*.googleapis.com/*','*://*.firebaseio.com/*','*://*.firebasedatabase.app/*']});
 const viewport=async(w,h=852,dpr=1)=>{await c('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:dpr,mobile:w<768});await c('Emulation.setTouchEmulationEnabled',{enabled:w<768,maxTouchPoints:2});};
 async function navigate(href){if(href!=='about:blank'&&!/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//.test(href))throw Error('Only local preview is allowed');await c('Page.navigate',{url:href});for(let n=0;n<100;n++){await wait(100);try{if(await evaluate('document.readyState===\"complete\"'))break;}catch{}}await wait(300);}
 await viewport(width,height);if(url!=='about:blank')await navigate(url);
 return{c,evaluate,errors,navigate,viewport,close:async()=>{await call('Target.disposeBrowserContext',{browserContextId}).catch(()=>{});ws.close();}};
}
