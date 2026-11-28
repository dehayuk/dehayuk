/* Presentation-only boot lifecycle. No storage, input interception or engine hooks. */
(()=>{
 'use strict';
 const boot=document.getElementById('dhGameBoot');if(!boot)return;
 let timer;
 const ready=()=>{clearTimeout(timer);boot.remove();};
 if(document.readyState==='complete'){ready();return;}else window.addEventListener('load',ready,{once:true});
 window.addEventListener('pagehide',()=>clearTimeout(timer),{once:true});
 window.addEventListener('pageshow',event=>{if(event.persisted)ready();});
 // No fabricated percentage or enforced wait. If assets are slow, expose an exit.
 timer=setTimeout(()=>{if(!boot.isConnected)return;boot.dataset.slow='true';boot.querySelector('p').textContent='Pemuatan belum selesai. Periksa sambungan internet Anda.';},15000);
})();
