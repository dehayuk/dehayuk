/* Isolated service-worker tests: no real caches, player storage, or network writes. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const origin='https://dehayuk.example',listeners={},stores=new Map(),navigations=[];let checks=0;
const key=r=>new URL(typeof r==='string'?r:r.url,origin).href;
const cache=name=>{if(!stores.has(name))stores.set(name,new Map());const data=stores.get(name);return{keys:async()=>[...data.keys()].map(url=>({url})),match:async(r,options={})=>{const u=key(r);for(const[k,v]of data)if(k===u||options.ignoreSearch&&k.split('?')[0]===u.split('?')[0])return v.clone();},put:async(r,v)=>data.set(key(r),v.clone()),delete:async r=>data.delete(key(r)),add:async r=>data.set(key(r),new Response('asset'))};};
const caches={open:async n=>cache(n),keys:async()=>[...stores.keys()],delete:async n=>stores.delete(n)};
const self={location:{origin},registration:{navigationPreload:{enable:async()=>{}}},clients:{claim:async()=>{},matchAll:async()=>[{url:origin+'/ular-tangga/',navigate:async u=>navigations.push(u),postMessage:()=>{}}]},addEventListener:(n,f)=>listeners[n]=f,skipWaiting:()=>{}};
const context={self,caches,URL,Response,Promise,fetch:async()=>new Response('fresh')};vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../sw.js'),'utf8'),context);
const ok=(v,m)=>{assert(v,m);checks++;console.log('PASS '+m);};
(async()=>{
 const old=cache('dehayuk-v4');await old.put('/ludo/',new Response('saved game'));await old.put('/ular-tangga/',new Response('retired'));await old.put('/kartu/warung-rasa.webp',new Response('retired card'));
 let pending;listeners.install({waitUntil:p=>pending=p});await pending;listeners.activate({waitUntil:p=>pending=p});await pending;
 const version=fs.readFileSync(require('node:path').join(__dirname,'../sw.js'),'utf8').match(/const VERSI = "([^"]+)"/)[1];
 ok(!stores.has('dehayuk-v4')&&stores.has(version),'Worker upgrades cache to current release');
 ok((await(await cache(version).match('/ludo/')).text())==='saved game','Upgrade preserves previously saved playable game');
 ok(!await cache(version).match('/ular-tangga/')&&!await cache(version).match('/kartu/warung-rasa.webp'),'Upgrade purges withdrawn games and cards');
 ok(navigations.includes('/game-tidak-tersedia.html'),'An already-open withdrawn game is redirected');
 for(const slug of ['nusa-properti','ular-tangga','warung-rasa']){let response;listeners.fetch({request:{method:'GET',url:origin+'/'+slug+'/',mode:'navigate'},respondWith:p=>response=p});ok((await response).status===410,slug+' remains blocked while offline');}
 let intercepted=false;listeners.fetch({request:{method:'GET',url:origin+'/.netlify/functions/ludo-online'},respondWith:()=>intercepted=true});ok(!intercepted,'Online endpoint never receives a stale cached HTML response');
 for(const url of ['/kit/v2/experience.css?v=20261128-1','/kit/v2/experience.js?v=20261128-1','/portal-experience.css?v=20261128-1','/taman-carita/dehayuk-bridge.js?v=20261128-1','/oyen-nyebrang/gambar.js?v=experience-20261128','/ikon/ikon-192-20261128.png','/ikon/favicon-32-20261128.png'])ok(!!await cache(version).match(url),'New offline dependency is precached: '+url);
 ok(!!await cache(version).match('/portal-theme.css?v=coffee-20261128'),'Black/gold theme is available offline');
 for(const url of ['/kit/v2/lettering.css?v=jade-gold-20261128','/kit/v2/lettering.js?v=jade-gold-20261128'])ok(!!await cache(version).match(url),'Jade/gold lettering is available offline: '+url);
 for(const url of ['/kit/v2/brand.css?v=coffee-20261128','/kit/v2/brand.js?v=coffee-20261128',...['ikon-192','ikon-512','ikon-maskable-192','ikon-maskable-512','favicon-32','apple-touch-icon'].map(n=>'/ikon/'+n+'-coffee-20261128.png')])ok(!!await cache(version).match(url),'New coffee identity is available offline: '+url);
 console.log('TOTAL '+checks+' PASS');
})().catch(e=>{console.error(e);process.exitCode=1;});
