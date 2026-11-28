/* Read-only availability checks. A static HTML fallback is not an online game server. */
(() => {
  'use strict';
  const slug=location.pathname.split('/').filter(Boolean)[0];
  const endpoints={ludo:'ludo-online',catur:'catur-online',congklak:'papan-online','tumpuk-lapis':'lapis-online'};
  if(!endpoints[slug])return;
  let available=null,checking=null;
  const button=()=>document.querySelector('#bOnline,#lpOnline');
  function probe(){
    if(checking)return checking;
    checking=fetch('/.netlify/functions/'+endpoints[slug],{method:'GET',cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(8000)})
      .then(r=>{available=Boolean(r.headers.get('content-type')?.includes('application/json')&&!([404,410].includes(r.status)||r.status>=500));})
      .catch(()=>{available=false;}).finally(()=>{const b=button();if(available===false&&b){b.dataset.dhService='unavailable';b.setAttribute('aria-label','Main online belum tersedia. Buka penjelasan.');b.disabled=false;b.title='Server meja online belum tersedia di hosting ini.';b.textContent='Online belum tersedia · info';}});
    return checking;
  }
  function explain(){
    let dialog=document.getElementById('dh-online-unavailable');
    if(!dialog){dialog=document.createElement('dialog');dialog.id='dh-online-unavailable';dialog.className='dh-service-dialog';dialog.setAttribute('aria-labelledby','dh-online-title');dialog.innerHTML='<h2 id="dh-online-title">Main online belum tersedia</h2><p>Server meja online belum tersedia di hosting ini. Permainan melawan komputer dan mode satu perangkat tetap dapat dipakai. Tidak ada kamar atau antrean online yang sedang dihubungkan.</p><button type="button">Mengerti, main di perangkat ini</button>';dialog.querySelector('button').onclick=()=>dialog.close();document.body.append(dialog);}
    if(!dialog.open)dialog.showModal();
  }
  document.addEventListener('click',event=>{const b=button();if(!b||!b.contains(event.target)||available===true)return;event.preventDefault();event.stopImmediatePropagation();probe().then(()=>{if(available===true)b.click();else explain();});},true);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',probe,{once:true});else probe();
})();
