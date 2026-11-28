/* Encoding derivatives of approved artwork; composition editing is done by imagegen, not here.
 * Requires an existing local preview and isolated Chrome debug browser.
 */
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {browser} from './uji-canvas-experience-cdp.mjs';
const root=new URL('../',import.meta.url),input=await readFile(new URL('taman-carita/artwork/taman-cerita-cover-master-20261128.png',root));
const b=await browser('http://127.0.0.1:4345/',480,300);
try{
  const result=await b.evaluate(`(async()=>{
    const image=new Image();image.src=${JSON.stringify('data:image/png;base64,'+input.toString('base64'))};await image.decode();
    function encode(w,h,mime,limit,crop=false){
      const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.imageSmoothingQuality='high';
      if(crop){const sh=image.width*h/w,sy=(image.height-sh)/2;g.drawImage(image,0,sy,image.width,sh,0,0,w,h);}
      else g.drawImage(image,0,0,image.width,image.height,0,0,w,h);
      for(let q=.9;q>=.5;q-=.03){const data=c.toDataURL(mime,q),base64=data.split(',')[1];if(atob(base64).length<=limit)return{base64,quality:Number(q.toFixed(2)),width:w,height:h};}
      throw Error('Asset cannot meet its byte budget');
    }
    return{source:{width:image.width,height:image.height},cover:encode(1280,800,'image/jpeg',200*1024),card:encode(480,300,'image/webp',40*1024),share:encode(1200,630,'image/jpeg',200*1024,true)};
  })()`);
  for(const [key,file]of [['cover','taman-carita/sampul.jpg'],['card','kartu/taman-carita.webp'],['share','taman-carita/bagikan-20261022.jpg']]){
    const bytes=Buffer.from(result[key].base64,'base64');await writeFile(new URL(file,root),bytes);result[key].bytes=bytes.length;delete result[key].base64;
  }
  const p=new URL('kartu/sidik.json',root),fingerprints=JSON.parse(await readFile(p,'utf8'));
  fingerprints['taman-carita']=createHash('sha1').update(await readFile(new URL('taman-carita/sampul.jpg',root))).digest('hex');
  await writeFile(p,JSON.stringify(fingerprints,null,2)+'\n');
  console.log(JSON.stringify(result,null,2));
}finally{await b.close();}
