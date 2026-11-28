/* Visual adapter only: no handlers, game state, storage, input or canvas changes. */
(() => {
  'use strict';
  if(document.getElementById('dh-ink-defs'))return;
  const NS='http://www.w3.org/2000/svg';
  const sheet=document.createElementNS(NS,'svg');
  sheet.id='dh-ink-defs';sheet.classList.add('dh-ink-defs');
  sheet.setAttribute('aria-hidden','true');sheet.setAttribute('focusable','false');
  sheet.innerHTML='<defs><linearGradient id="dh-jade-ink" gradientUnits="userSpaceOnUse" x1="3" y1="2" x2="20" y2="23"><stop stop-color="#caffdf"/><stop offset=".3" stop-color="#52c9a2"/><stop offset=".55" stop-color="#116f58"/><stop offset=".76" stop-color="#9aeac9"/><stop offset="1" stop-color="#16765d"/></linearGradient><linearGradient id="dh-gold-ink" gradientUnits="userSpaceOnUse" x1="3" y1="2" x2="21" y2="22"><stop stop-color="#fff3bc"/><stop offset=".3" stop-color="#d4a54e"/><stop offset=".5" stop-color="#ffe8a6"/><stop offset=".8" stop-color="#bd8f3d"/><stop offset="1" stop-color="#ffe9a1"/></linearGradient></defs>';
  document.body.append(sheet);
  const dark=document.createElementNS(NS,'linearGradient');
  dark.id='dh-jade-dark-ink';dark.setAttribute('gradientUnits','userSpaceOnUse');
  dark.setAttribute('x1','3');dark.setAttribute('y1','2');dark.setAttribute('x2','20');dark.setAttribute('y2','23');
  dark.innerHTML='<stop stop-color="#064337"/><stop offset=".4" stop-color="#052d23"/><stop offset=".7" stop-color="#074335"/><stop offset="1" stop-color="#064337"/>';
  sheet.firstElementChild.append(dark);
  const letters=document.createElementNS(NS,'linearGradient');letters.id='dh-letter-jade';
  letters.setAttribute('x1','0');letters.setAttribute('y1','0');letters.setAttribute('x2','0');letters.setAttribute('y2','1');
  letters.innerHTML='<stop stop-color="#e4fff3"/><stop offset=".3" stop-color="#69dcb9"/><stop offset=".55" stop-color="#24a47f"/><stop offset=".75" stop-color="#b9ffe1"/><stop offset="1" stop-color="#55ceaa"/>';
  sheet.firstElementChild.append(letters);
  const portalIcons=[
    '.top svg','.side svg','.nav svg','.chip svg','.intro-library>svg',
    '.arrows svg','.cat>svg','.off-hint>svg','.pbtn svg','.pwa-points svg',
    '.fullscreen-exit svg'
  ];
  const gameIcons=[
    '.dh-experience [data-dh-menu] .dh-menu-icon svg',
    '.dh-experience .dk-panel .dk-tg svg'
  ];
  const scope=(document.documentElement.classList.contains('dh-portal-ink')?portalIcons:gameIcons).join(',');
  // Some older menus use platform-dependent Unicode glyphs rather than SVG.
  // Replace only those known visual slots, keeping the actual buttons intact.
  const menuIcons={
    daily:'<rect x="4" y="5" width="16" height="16" rx="3" fill="#176c54" stroke="#edcc83" stroke-width="1.8"/><path d="M5 10h14M8 3v4m8-4v4" fill="none" stroke="#edcc83" stroke-width="2"/><path d="M8 14h2m4 0h2m-8 3h2" stroke="#edcc83" stroke-width="1.8"/>',
    challenge:'<path d="M5 3v18M19 3v18M5 4h6l-1 6H5m14-6h-6l1 6h5" fill="#176c54" stroke="#edcc83" stroke-width="1.8"/><path d="m9 14 6 6m0-6-6 6" fill="none" stroke="#edcc83" stroke-width="2"/>',
    help:'<circle cx="12" cy="12" r="9" fill="#176c54" stroke="#edcc83" stroke-width="1.8"/><path d="M9.5 8.5a2.7 2.7 0 1 1 4.3 2.2c-1.5.8-1.8 1.3-1.8 2.8" fill="none" stroke="#edcc83" stroke-width="2"/><circle cx="12" cy="17" r="1" fill="#edcc83"/>',
    settings:'<path d="m9 3 1 2h4l1-2 3 2-.5 2.5 2 3L22 11v3l-2.5.5-2 3L18 20l-3 2-1-2h-4l-1 2-3-2 .5-2.5-2-3L2 14v-3l2.5-.5 2-3L6 5z" fill="#176c54" stroke="#edcc83" stroke-width="1.4"/><circle cx="12" cy="12.5" r="3.5" fill="none" stroke="#edcc83" stroke-width="1.8"/>',
    ranking:'<path d="M3 13h6v8H3zm6-5h6v13H9zm6 7h6v6h-6z" fill="#176c54" stroke="#edcc83" stroke-width="1.6"/><path d="m12 2 1 2 2.2.3-1.6 1.5.4 2.2-2-1-2 1 .4-2.2-1.6-1.5L11 4z" fill="#176c54" stroke="#edcc83" stroke-width="1.2"/>',
    collection:'<rect x="3" y="4" width="18" height="16" rx="3" fill="#176c54" stroke="#edcc83" stroke-width="1.8"/><path d="M8 8h2v2H8zm6 0h2v2h-2zm-6 6h2v2H8zm6 0h2v2h-2z" fill="#edcc83"/>'
  };
  function menuGlyphs(){
    for(const icon of document.querySelectorAll('.dh-experience [data-dh-menu] .dh-menu-icon')){
      if(icon.querySelector('svg'))continue;
      const drawing=menuIcons[icon.closest('[data-dh-action]')?.dataset.dhAction];
      if(drawing)icon.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+drawing+'</svg>';
    }
  }
  function decorate(svg){
    if(svg.classList.contains('dh-metal-icon'))return;
    // Preserve the source paths and silhouettes; add a non-interactive gold rim.
    for(const shape of svg.querySelectorAll('path,rect,circle,ellipse,line,polyline,polygon')){
      if(shape.closest('defs,clipPath,mask'))continue;
      const style=getComputedStyle(shape),stroke=style.stroke!=='none',filled=style.fill!=='none';
      if(stroke){
        const rim=shape.cloneNode(false);
        rim.removeAttribute('id');rim.removeAttribute('style');rim.removeAttribute('onclick');
        rim.setAttribute('aria-hidden','true');rim.setAttribute('focusable','false');
        rim.setAttribute('stroke-width',String((parseFloat(style.strokeWidth)||2)+1.15));
        rim.classList.add('dh-icon-rim');shape.before(rim);
        shape.classList.add('dh-icon-stroke');
      }
      if(filled)shape.classList.add('dh-icon-fill');
    }
    svg.classList.add('dh-metal-icon');
  }
  function titleInk(){
    const menu=document.querySelector('.dh-experience [data-dh-menu]');
    if(!menu)return;
    const home=menu.closest('section,#home,#sTitle,#sHome,#menu,.home,.title-screen,.screen')||menu.parentElement;
    for(const text of home.querySelectorAll('svg#logo text,svg.logo text,#logo svg text'))text.classList.add('dh-svg-letter-ink');
    const title=home.querySelector('h1');
    if(!title||title.classList.contains('dh-letter-title'))return;
    // Wrap text, not the heading box, so existing plaques/backgrounds are kept.
    const walker=document.createTreeWalker(title,NodeFilter.SHOW_TEXT),nodes=[];
    while(walker.nextNode())if(walker.currentNode.textContent.trim())nodes.push(walker.currentNode);
    // A neutral inline tag avoids triggering legacy `h1 span` / `.letters i`
    // rules a second time inside the game's original title elements.
    for(const text of nodes){const ink=document.createElement('dh-ink');ink.className='dh-letter-ink';text.replaceWith(ink);ink.append(text);}
    title.classList.add('dh-letter-title');
  }
  function sync(){menuGlyphs();document.querySelectorAll(scope).forEach(decorate);titleInk();}
  let queued=false;
  const observer=new MutationObserver(records=>{
    if(!records.some(r=>[...r.addedNodes].some(n=>n.nodeType===1)))return;
    if(queued)return;queued=true;queueMicrotask(()=>{queued=false;sync();});
  });
  sync();observer.observe(document.body,{childList:true,subtree:true});
})();
