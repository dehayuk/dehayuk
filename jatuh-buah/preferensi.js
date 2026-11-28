(function(){'use strict';
 const store=window.DehayukKit.store('jatuh-buah'),key='face-motion.v1';
 function get(){
  const current=store.get(key,null);if(current==='on'||current==='off')return current;
  // Read-only legacy migration: never delete or overwrite the old score/collection store.
  let legacy=null;try{legacy=localStorage.getItem('jatuhbuah.face-motion.v1');}catch(_){}
  const value=legacy==='off'?'off':'on';store.set(key,value);return value;
 }
 window.JatuhFaceMotion=Object.freeze({get,set(value){store.set(key,value==='off'?'off':'on');}});
})();
