/* Test-only CDP adapter. Each call owns a disposable browser context, never the browser. */
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function browser(url,width=1440,height=1000){
 const port=Number(process.env.DEHAYUK_CDP_PORT||9224);
 const info=await fetch('http://127.0.0.1:'+port+'/json/version').then(r=>r.json());
 const ws=new WebSocket(info.webSocketDebuggerUrl),pending=new Map(),errors=[],requests=[];let serial=0,session;
 const call=(method,params={},sessionId)=>new Promise((resolve,reject)=>{const id=++serial,timer=setTimeout(()=>{pending.delete(id);reject(Error(method+' timed out'));},20000);pending.set(id,{resolve:value=>{clearTimeout(timer);resolve(value)},reject:error=>{clearTimeout(timer);reject(error)}});ws.send(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})}))});
 ws.onmessage=({data})=>{const m=JSON.parse(data);if(pending.has(m.id)){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text);else if(m.method==='Network.requestWillBeSent')requests.push({method:m.params.request.method,url:m.params.request.url})};
 await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject});
 const {browserContextId}=await call('Target.createBrowserContext');const {targetId}=await call('Target.createTarget',{url:'about:blank',browserContextId,background:true});({sessionId:session}=await call('Target.attachToTarget',{targetId,flatten:true}));
 const c=(method,params={})=>call(method,params,session);
 const evaluate=async expression=>{const result=await c('Runtime.evaluate',{expression:`(()=>eval(${JSON.stringify(expression)}))()`,returnByValue:true,awaitPromise:true});if(result.exceptionDetails)throw Error(JSON.stringify(result.exceptionDetails));return result.result.value};
 for(const domain of ['Page','Runtime','Network'])await c(domain+'.enable');
 // Disposable background targets still need independent keyboard focus for
 // native dialog Escape/Tab tests; never focus the owner's actual browser tab.
 await c('Emulation.setFocusEmulationEnabled',{enabled:true});
 await c('Network.setBypassServiceWorker',{bypass:true});await c('Network.setCacheDisabled',{cacheDisabled:true});
 await c('Network.setBlockedURLs',{urls:['*://*/.netlify/*','*://*/api/*','*://*.googleapis.com/*','*://*.firebaseio.com/*','*://*.firebasedatabase.app/*']});
 const viewport=async(w,h=900)=>{await c('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:w<768});await c('Emulation.setTouchEmulationEnabled',{enabled:w<768,maxTouchPoints:1})};
 async function navigate(href){await c('Page.navigate',{url:href});for(let n=0;n<120;n++){await wait(100);try{if(await evaluate('document.readyState==="complete"'))break}catch{}}await wait(500)}
 await viewport(width,height);await navigate(url);
 return{c,evaluate,errors,requests,navigate,viewport,close:async()=>{await call('Target.disposeBrowserContext',{browserContextId}).catch(()=>{});ws.close()}};
}
module.exports={browser,wait};
