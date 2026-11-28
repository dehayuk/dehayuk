/* Deterministic social composition and honest PWA screenshots of the actual UI. */
const fs=require('node:fs'),path=require('node:path'),{browser}=require('./uji-portal-experience-cdp.cjs');
(async()=>{
 const root=path.resolve(__dirname,'..'),b=await browser('http://127.0.0.1:4345/',1280,720);
 try{
  await b.evaluate('document.fonts.ready');
  const png=await b.evaluate(`(async()=>{let i=new Image();i.src='/ikon/ikon-512-coffee-20261128.png';await i.decode();let c=document.createElement('canvas');c.width=1200;c.height=630;let x=c.getContext('2d');x.fillStyle='#080a0c';x.fillRect(0,0,1200,630);x.drawImage(i,46,55,520,520);x.fillStyle='#edce83';x.font='800 72px "Baloo 2",sans-serif';x.fillText('Dehayuk',620,206);x.fillStyle='#faf6e9';x.font='800 48px "Baloo 2",sans-serif';x.fillText('Pilih game.',620,294);x.fillText('Langsung main.',620,352);x.fillStyle='#bec8c4';x.font='700 25px Nunito,sans-serif';x.fillText('Game ringan buatan Indonesia',620,420);x.strokeStyle='#bc9551';x.lineWidth=2;x.beginPath();x.moveTo(620,454);x.lineTo(1120,454);x.stroke();x.fillStyle='#a2e8cb';x.font='800 25px Nunito,sans-serif';x.fillText('dehayuk.online',620,502);return c.toDataURL('image/png').split(',')[1];})()`);
  const bytes=Buffer.from(png,'base64');for(const file of ['og.png','og-coffee-20261128.png'])fs.writeFileSync(path.join(root,file),bytes);
  for(const[name,w,h]of [['wide',1280,720],['mobile',390,844]]){
   await b.viewport(w,h);await b.navigate('http://127.0.0.1:4345/');await b.evaluate('document.fonts.ready');
   const screenshot=Buffer.from((await b.c('Page.captureScreenshot',{format:'png',captureBeyondViewport:false})).data,'base64');
   for(const suffix of ['', '-coffee-20261128'])fs.writeFileSync(path.join(root,'pwa','tampilan-'+name+suffix+'.png'),screenshot);
  }
  console.log('Created owner-branded social image and two current PWA previews.');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
