/* Original SVG gameplay art. Identical crops on every platform, no emoji dependency. */
(() => {
  'use strict';
  function crop(kind,progress=1,key='crop'){
    const id='tc-'+String(key).replace(/[^a-z0-9-]/gi,'');
    const defs=`<defs><linearGradient id="${id}-leaf" x2=".8" y2="1"><stop stop-color="#94d86c"/><stop offset=".5" stop-color="#38814a"/><stop offset="1" stop-color="#175738"/></linearGradient><linearGradient id="${id}-fruit" x2=".7" y2="1"><stop stop-color="#ffe594"/><stop offset=".45" stop-color="#ffbb40"/><stop offset="1" stop-color="#e58025"/></linearGradient><radialGradient id="${id}-white" cx=".35" cy=".3"><stop stop-color="#fffef3"/><stop offset="1" stop-color="#d8e8ce"/></radialGradient></defs>`;
    const leaf=`url(#${id}-leaf)`,fruit=`url(#${id}-fruit)`,white=`url(#${id}-white)`;
    const base='<ellipse cx="50" cy="87" rx="31" ry="7" fill="#153d2a" opacity=".22"/>';
    let art='';
    if(progress<.5){art=`<path d="M50 85V53" stroke="#31643d" stroke-width="5" stroke-linecap="round"/><path d="M49 68Q20 69 22 44Q48 43 49 68M51 59Q75 60 78 35Q53 34 51 59" fill="${leaf}" stroke="#275c3b" stroke-width="2"/><path d="m28 51 15 12m29-20L57 55" stroke="#c8eb9c" stroke-width="2"/>`;}
    else if(kind==='melati'){
      const petals=Array.from({length:6},(_,i)=>`<ellipse cx="50" cy="27" rx="10" ry="18" transform="rotate(${i*60} 50 42)" fill="${white}" stroke="#99b596" stroke-width="1.4"/>`).join('');
      art=`<path d="M50 87V45" stroke="#306c3e" stroke-width="6"/><path d="M48 76Q19 80 22 54Q42 53 48 76M52 69Q79 72 81 48Q60 48 52 69" fill="${leaf}" stroke="#2c653d" stroke-width="2"/>${petals}<circle cx="50" cy="42" r="9" fill="#e9b94e" stroke="#c89632" stroke-width="2"/><circle cx="47" cy="39" r="3" fill="#fff0a6"/>`;
    }else if(kind==='padi'){
      art=`<path d="M48 88Q43 55 55 20M51 87Q60 63 70 43M46 88Q35 62 24 48" fill="none" stroke="#8b832d" stroke-width="4" stroke-linecap="round"/><path d="M47 86Q17 64 26 54Q44 61 47 86M50 84Q81 60 78 51Q58 57 50 84" fill="${leaf}" stroke="#2d6335" stroke-width="1.7"/>`+Array.from({length:8},(_,i)=>`<ellipse cx="${54-Math.sin(i*.3)*9}" cy="${20+i*5}" rx="4.5" ry="7" transform="rotate(${i%2?45:-32} ${54-Math.sin(i*.3)*9} ${20+i*5})" fill="${fruit}" stroke="#a4782c" stroke-width="1"/>`).join('');
    }else if(kind==='mangga'){
      art=`<path d="M50 88V49m0 13-17-16m17 9 17-15" stroke="#805335" stroke-width="7" stroke-linecap="round"/><path d="M18 46Q5 27 29 20Q41 5 57 17Q82 10 88 30Q100 52 75 58Q53 68 36 57Q20 64 18 46" fill="${leaf}" stroke="#28663e" stroke-width="2.5"/><path d="M56 23Q79 16 81 37Q80 58 64 60Q48 55 49 42Q49 30 56 23" fill="${fruit}" stroke="#af7026" stroke-width="2"/><path d="M57 30Q53 42 57 48" fill="none" stroke="#fff1b1" stroke-width="3" stroke-linecap="round"/><path d="M64 23Q73 8 84 17Q75 26 64 23" fill="#266a3c"/>`;
    }else{
      const spikes=Array.from({length:18},(_,i)=>{const a=i*Math.PI/9,x=50+Math.cos(a)*28,y=50+Math.sin(a)*33;return `${x.toFixed(1)},${y.toFixed(1)} ${(50+Math.cos(a+.08)*34).toFixed(1)},${(50+Math.sin(a+.08)*39).toFixed(1)}`;}).join(' ');
      art=`<path d="M50 18q-3-15 8-15" stroke="#6e6033" stroke-width="5" fill="none" stroke-linecap="round"/><polygon points="${spikes}" fill="#71973a" stroke="#3c642c" stroke-width="2"/><ellipse cx="48" cy="49" rx="22" ry="29" fill="#9fbd52"/><path d="M49 22Q39 47 49 78" fill="none" stroke="#dae784" stroke-width="2.5"/>`+Array.from({length:14},(_,i)=>`<path d="m${32+(i%3)*13} ${30+Math.floor(i/3)*10} 3-4 3 6z" fill="#527f32"/>`).join('');
    }
    const scale=Math.max(.55,Math.min(1,.4+progress*.6));
    return `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">${defs}${base}<g transform="translate(${50*(1-scale)} ${88*(1-scale)}) scale(${scale})">${art}</g></svg>`;
  }
  function soil(){return '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false"><path d="M15 35q35-9 70 0M12 51q38-9 76 0M16 67q34-9 68 0" stroke="#50351f" stroke-width="4" fill="none" opacity=".35"/><path d="M50 39v21m-10-10h20" stroke="#e6c58a" stroke-width="3" stroke-linecap="round" opacity=".65"/><circle cx="24" cy="78" r="2" fill="#bc8c59"/><circle cx="80" cy="24" r="2" fill="#bc8c59"/></svg>';}
  window.DehayukGardenArt={crop,soil};
})();
