/* Deterministic derivatives of the owner's approved Jajan Manis artwork.
 * Requires an isolated Chrome debug browser. The 16:10 cover/card preserve the
 * complete composition; the social crop only trims a narrow vertical margin.
 */
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {browser} from './uji-canvas-experience-cdp.mjs';

const root=new URL('../',import.meta.url);
const revision='pasar-premium-20261129';
const input=await readFile(new URL('jajan-manis/artwork/jajan-manis-pasar-master-20261129.png',root));
const b=await browser('about:blank',480,300);
try{
  const result=await b.evaluate(`(async()=>{
    const image=new Image();image.src=${JSON.stringify('data:image/png;base64,'+input.toString('base64'))};await image.decode();
    function encode(w,h,mime,limit,mode='fit'){
      const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');
      g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.fillStyle='#080a0c';g.fillRect(0,0,w,h);
      if(mode==='crop'){
        const sh=image.width*h/w,sy=(image.height-sh)/2;
        g.drawImage(image,0,sy,image.width,sh,0,0,w,h);
      }else{
        const scale=Math.min(w/image.width,h/image.height),dw=image.width*scale,dh=image.height*scale;
        g.drawImage(image,(w-dw)/2,(h-dh)/2,dw,dh);
      }
      for(let q=.92;q>=.5;q-=.02){
        const data=c.toDataURL(mime,q),base64=data.split(',')[1];
        if(atob(base64).length<=limit)return{base64,quality:Number(q.toFixed(2)),width:w,height:h};
      }
      throw Error('Asset cannot meet byte budget');
    }
    return{source:{width:image.width,height:image.height},cover:encode(1280,800,'image/jpeg',240*1024),card:encode(480,300,'image/webp',48*1024),share:encode(1200,630,'image/jpeg',220*1024,'crop')};
  })()`);
  const targets={cover:[`jajan-manis/sampul-${revision}.jpg`,'jajan-manis/sampul.jpg'],card:[`kartu/jajan-manis-${revision}.webp`,'kartu/jajan-manis.webp'],share:[`jajan-manis/bagikan-${revision}.jpg`,'jajan-manis/bagikan-20261022.jpg']};
  for(const [key,files]of Object.entries(targets)){
    const bytes=Buffer.from(result[key].base64,'base64');
    for(const file of files)await writeFile(new URL(file,root),bytes);
    result[key].bytes=bytes.length;delete result[key].base64;
  }
  const p=new URL('kartu/sidik.json',root),fingerprints=JSON.parse(await readFile(p,'utf8'));
  fingerprints['jajan-manis']=createHash('sha1').update(await readFile(new URL('jajan-manis/sampul.jpg',root))).digest('hex');
  await writeFile(p,JSON.stringify(fingerprints,null,2)+'\n');
  await writeFile(new URL('jajan-manis/artwork/pasar-premium-20261129.json',root),JSON.stringify({revision,source:'jajan-manis-pasar-master-20261129.png',sourceSha256:createHash('sha256').update(input).digest('hex'),...result},null,2)+'\n');
  console.log(JSON.stringify({revision,...result},null,2));
}finally{await b.close();}
