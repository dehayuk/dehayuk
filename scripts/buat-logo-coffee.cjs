/* Deterministic icon export, not an AI redraw. Preserve the owner's exact PNG.
   Requires the isolated local preview/CDP helper. No game files or saves touched. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {browser}=require('./uji-portal-experience-cdp.cjs');
(async()=>{
 const root=path.resolve(__dirname,'..'),source=process.argv[2];
 if(!source||!path.isAbsolute(source))throw Error('An absolute owner PNG path is required');
 const raw=fs.readFileSync(source),master='ikon/dehayuk-coffee-owner-20261128.png';
 const b=await browser('http://127.0.0.1:4345/');
 try{
  const exports=await b.evaluate(`(async()=>{
   const image=new Image();image.src=${JSON.stringify('data:image/png;base64,'+raw.toString('base64'))};await image.decode();
   const original=document.createElement('canvas');original.width=image.width;original.height=image.height;
   original.getContext('2d').drawImage(image,0,0);const pixels=original.getContext('2d').getImageData(0,0,image.width,image.height).data;
   let radius=0;for(let y=0;y<image.height;y++)for(let x=0;x<image.width;x++)if(pixels[(y*image.width+x)*4+3]>0)radius=Math.max(radius,Math.hypot(x+.5-image.width/2,y+.5-image.height/2));
   const result=[];for(const [name,size,mode] of [['favicon-32',32,'any'],['apple-touch-icon',180,'apple'],['ikon-192',192,'any'],['ikon-512',512,'any'],['ikon-maskable-192',192,'maskable'],['ikon-maskable-512',512,'maskable']]){
    const c=document.createElement('canvas');c.width=c.height=size;const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    if(mode!=='any'){ctx.fillStyle='#080a0c';ctx.fillRect(0,0,size,size);}
    // Keep every non-transparent pixel inside the maskable 80%-diameter safe circle.
    const ratio=mode==='maskable'?Math.min(.78,.39*image.width/radius):mode==='apple'?.9:1;
    const side=size*ratio;ctx.drawImage(image,(size-side)/2,(size-side)/2,side,side);
    result.push({name,size,mode,ratio,png:c.toDataURL('image/png').split(',')[1]});
   }return {dimensions:[image.width,image.height],radius,result};
  })()`);
  fs.copyFileSync(source,path.join(root,master));
  const files=[];
  for(const item of exports.result){const bytes=Buffer.from(item.png,'base64');for(const suffix of ['', '-coffee-20261128'])fs.writeFileSync(path.join(root,'ikon',item.name+suffix+'.png'),bytes);files.push({name:item.name,size:item.size,mode:item.mode,ratio:item.ratio,sha256:crypto.createHash('sha256').update(bytes).digest('hex')});}
  const record={revision:'coffee-20261128',source:master,sourceSha256:crypto.createHash('sha256').update(raw).digest('hex'),sourceDimensions:exports.dimensions,background:'#080a0c',method:'Exact owner image, Canvas high-quality resampling; transparency retained for any icons; all source pixels inside maskable 80% safe circle.',files};
  fs.writeFileSync(path.join(root,'ikon/coffee-20261128.json'),JSON.stringify(record,null,2)+'\n');
  console.log(JSON.stringify({source:master,dimensions:exports.dimensions,files},null,2));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
