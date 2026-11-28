/* Versioned, opt-in UX adapter. No leaderboard, save migration, reward or rule changes. */
(() => {
  'use strict';
  const selector='.dk-overlay,.dkl,[data-dh-modal]';
  const controls='button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
  const opened=new Map(),inerted=new Map();let active=null,queued=false,moving=false;
  const visible=el=>el.isConnected&&!el.hidden&&el.getClientRects().length>0&&getComputedStyle(el).visibility!=='hidden';
  const focusable=el=>[...el.querySelectorAll(controls)].filter(e=>visible(e)&&!e.closest('[inert]'));
  const focus=el=>{if(!el)return;moving=true;try{el.focus({preventScroll:true});}finally{moving=false;}};
  function restoreInert(){for(const [el,previous]of inerted){if(el.isConnected)el.inert=previous;}inerted.clear();}
  function isolate(el){let branch=el;while(branch&&branch!==document.body){const parent=branch.parentElement;if(!parent)break;for(const sibling of parent.children){if(sibling===branch||/^(SCRIPT|STYLE|LINK|META)$/.test(sibling.tagName))continue;if(!inerted.has(sibling))inerted.set(sibling,sibling.inert);sibling.inert=true;}branch=parent;}}
  function sync(){
    queued=false;
    const candidates=[...document.querySelectorAll(selector)].filter(visible);
    const closed=[...opened.keys()].filter(el=>!candidates.includes(el));
    let returnTo=null;for(const el of closed){returnTo=opened.get(el)||returnTo;opened.delete(el);}
    for(const el of candidates){
      if(!opened.has(el))opened.set(el,document.activeElement);
      el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');
      const heading=el.querySelector('.dk-ribbon,h1,h2,h3');
      if(heading&&!el.hasAttribute('aria-label')&&!el.hasAttribute('aria-labelledby'))el.setAttribute('aria-label',heading.textContent.trim());
    }
    restoreInert();
    // Native <dialog> owns its focus and inertness; never fight the browser's top layer.
    if(document.querySelector('dialog[open]')){active=null;return;}
    const next=candidates.sort((a,b)=>(Number(getComputedStyle(a).zIndex)||0)-(Number(getComputedStyle(b).zIndex)||0)).at(-1)||null;
    const changed=active!==next;active=next;
    if(active){isolate(active);if(changed||!active.contains(document.activeElement)){const target=focusable(active)[0]||active.querySelector('.dk-panel')||active;if(!target.hasAttribute('tabindex')&&!target.matches(controls))target.tabIndex=-1;focus(target);}}
    else if(returnTo&&visible(returnTo)&&!returnTo.closest('[inert]'))focus(returnTo);
  }
  function schedule(){if(queued)return;queued=true;queueMicrotask(sync);}
  function keydown(event){
    if(event.key==='Escape'&&active&&!document.querySelector('dialog[open]')){const close=active.querySelector('[data-x],.dk-close,.dkl-x,button[aria-label="Tutup"],button[aria-label="Tutup dialog"]');if(close&&visible(close)&&!close.disabled){event.preventDefault();event.stopImmediatePropagation();close.click();return;}}
    if(event.key!=='Tab'||!active||document.querySelector('dialog[open]'))return;
    const list=focusable(active);if(!list.length){event.preventDefault();focus(active);return;}
    const index=list.indexOf(document.activeElement);if(index<0||event.shiftKey&&index===0||!event.shiftKey&&index===list.length-1){event.preventDefault();focus(event.shiftKey?list.at(-1):list[0]);}
  }
  function init(){
    document.body.classList.add('dh-experience');document.documentElement.dataset.dhExperience='2';
    // A native top-layer dialog may be a sibling of the custom modal that opened it.
    // Remove our inertness before showModal performs the browser's focus placement.
    if(window.HTMLDialogElement){const showModal=HTMLDialogElement.prototype.showModal;HTMLDialogElement.prototype.showModal=function(){restoreInert();active=null;const result=showModal.apply(this,arguments);schedule();return result;};}
    const kit=window.DehayukKit;
    if(kit?.ui?.show){const previous=kit.ui.show;kit.ui.show=function(el){if(!opened.has(el))opened.set(el,document.activeElement);const result=previous.apply(this,arguments);sync();return result;};}
    new MutationObserver(records=>{if(records.some(r=>{
      if(r.target.nodeType===1&&(r.target.matches(selector+',dialog')||r.target.closest(selector)||active&&r.target.contains(active)))return true;
      return r.type==='childList'&&[...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1&&(n.matches(selector+',dialog')||n.querySelector(selector+',dialog')));
    }))schedule();}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','open','style','class']});
    document.addEventListener('keydown',keydown,true);
    document.addEventListener('focusin',()=>{if(!moving&&active&&!active.contains(document.activeElement)&&!document.querySelector('dialog[open]'))focus(focusable(active)[0]||active);},true);
    window.addEventListener('pagehide',()=>{restoreInert();active=null;});
    window.addEventListener('pageshow',schedule);sync();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
  window.DehayukExperience={version:2,sync:schedule};
})();
// Independent, presentation-only adapter. Existing modal/input behavior above is untouched.
{const ink=document.createElement('script');ink.src='/kit/v2/lettering.js?v=jade-gold-20261128';ink.defer=true;document.head.append(ink);}
