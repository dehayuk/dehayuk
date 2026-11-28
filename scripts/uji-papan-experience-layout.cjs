const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),out=path.resolve(root,'../board-artifacts'),base=process.env.DEHAYUK_BOARD_BASE||'http://127.0.0.1:4345';
(async()=>{
 const{browser,wait}=await import('./uji-canvas-experience-cdp.mjs');const report=[];fs.mkdirSync(out,{recursive:true});
 for(const slug of ['ludo','catur','congklak','mahjong-nusantara']){
  const b=await browser(base+'/'+slug+'/',390,844);
  try{
   await b.c('Emulation.setFocusEmulationEnabled',{enabled:true});await b.c('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
   if(slug==='ludo'){await b.navigate(base+'/ludo/?uji=ui');await b.evaluate('document.getElementById("uji").remove();LudoUji.setState(LudoMesin.roll(LudoMesin.create(4,false,7),6))');}
   else if(slug==='mahjong-nusantara'){await b.evaluate('DehayukKit.store("mahjong-nusantara").set("slots.level",20)');await b.navigate(base+'/'+slug+'/');await b.evaluate('document.getElementById("bMain").click()');}
   else await b.evaluate('document.getElementById("bMain").click()');
   await wait(600);
   for(const[width,height]of[[320,568],[360,640],[390,844],[600,360],[1200,640]]){
    await b.viewport(width,height);await wait(250);
    const selectors={ludo:'#roll,#choices .choice,#players .player,.board-frame',catur:'#bw,#acts,#hud #bPause',congklak:'#hud #bPause,#boardControls','mahjong-nusantara':'.tile:not(.blocked),#trayPanel,footer button'};
    const issues=await b.evaluate(`(()=>{const issues=[];for(const e of document.querySelectorAll(${JSON.stringify(selectors[slug])})){const s=getComputedStyle(e),r=e.getBoundingClientRect();if(s.display==='none'||!r.width||!r.height)continue;if(r.left<-.75||r.top<-.75||r.right>innerWidth+.75||r.bottom>innerHeight+.75)issues.push({id:e.id||e.className,rect:r.toJSON()});}return issues;})()`);
    const row={slug,width,height,issues,errors:[...b.errors]};report.push(row);console.log(JSON.stringify(row));
    const{data}=await b.c('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});fs.writeFileSync(path.join(out,`layout-${slug}-${width}.png`),Buffer.from(data,'base64'));
   }
  }finally{await b.close();}
 }
 fs.writeFileSync(path.join(out,'layout-report.json'),JSON.stringify(report,null,2));assert(report.every(r=>!r.issues.length&&!r.errors.length),'Some controls overflow or scripts throw; inspect layout-report.json');console.log('LAYOUT PASS '+report.length);
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
