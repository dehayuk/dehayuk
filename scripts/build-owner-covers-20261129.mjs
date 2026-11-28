/* Build exact derivatives from owner artwork; never redraw or add ornamental frames.
 * The Jajan Manis source is inset-cropped to remove its baked-in gold border.
 */
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {browser} from './uji-canvas-experience-cdp.mjs';

const root=new URL('../',import.meta.url);
const items=[
  {slug:'jajan-manis',revision:'pasar-clean-20261129',source:'jajan-manis/artwork/jajan-manis-pasar-master-20261129.png',insetX:65,insetY:75,fit:'stretch'},
  {slug:'susun-kata',revision:'tropical-20261129',source:'susun-kata/artwork/susun-kata-tropical-master-20261129.png',insetX:0,insetY:0,fit:'crop'},
  {slug:'iris-buah',revision:'tropical-splash-20261129',source:'iris-buah/artwork/iris-buah-tropical-master-20261129.png',insetX:32,insetY:50,fit:'stretch'}
];
const b=await browser('about:blank',480,300);
try{
 for(const item of items){
  const input=await readFile(new URL(item.source,root));
  const result=await b.evaluate(`(async()=>{
    const image=new Image();image.src=${JSON.stringify('data:image/png;base64,'+input.toString('base64'))};await image.decode();
    const insetX=${item.insetX},insetY=${item.insetY},fit=${JSON.stringify(item.fit)};
    function encode(w,h,mime,limit){
      const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.fillStyle='#080a0c';g.fillRect(0,0,w,h);
      const ax=insetX,ay=insetY,aw=image.width-insetX*2,ah=image.height-insetY*2,target=w/h,source=aw/ah;
      let sx=ax,sy=ay,sw=aw,sh=ah;
      if(fit==='crop'){if(source>target){sw=ah*target;sx=ax+(aw-sw)/2;}else{sh=aw/target;sy=ay+(ah-sh)/2;}}
      g.drawImage(image,sx,sy,sw,sh,0,0,w,h);
      for(let q=.92;q>=.5;q-=.02){const data=c.toDataURL(mime,q),base64=data.split(',')[1];if(atob(base64).length<=limit)return{base64,quality:Number(q.toFixed(2)),width:w,height:h};}
      throw Error('Asset cannot meet byte budget');
    }
    return{source:{width:image.width,height:image.height},crop:{insetX,insetY,fit},cover:encode(1280,800,'image/jpeg',240*1024),card:encode(480,300,'image/webp',48*1024),share:encode(1200,630,'image/jpeg',220*1024)};
  })()`);
  const targets={cover:[`${item.slug}/sampul-${item.revision}.jpg`,`${item.slug}/sampul.jpg`],card:[`kartu/${item.slug}-${item.revision}.webp`,`kartu/${item.slug}.webp`],share:[`${item.slug}/bagikan-${item.revision}.jpg`,`${item.slug}/bagikan-20261022.jpg`]};
  for(const [key,files]of Object.entries(targets)){const bytes=Buffer.from(result[key].base64,'base64');for(const file of files)await writeFile(new URL(file,root),bytes);result[key].bytes=bytes.length;delete result[key].base64;}
  await writeFile(new URL(`${item.slug}/artwork/${item.revision}.json`,root),JSON.stringify({revision:item.revision,source:item.source.split('/').at(-1),sourceSha256:createHash('sha256').update(input).digest('hex'),...result},null,2)+'\n');
  console.log(JSON.stringify({slug:item.slug,revision:item.revision,...result},null,2));
 }
 const fingerprintsPath=new URL('kartu/sidik.json',root),fingerprints=JSON.parse(await readFile(fingerprintsPath,'utf8'));
 for(const item of items)fingerprints[item.slug]=createHash('sha1').update(await readFile(new URL(`${item.slug}/sampul.jpg`,root))).digest('hex');
 await writeFile(fingerprintsPath,JSON.stringify(Object.fromEntries(Object.entries(fingerprints).sort(([a],[z])=>a.localeCompare(z))),null,2)+'\n');
}finally{await b.close();}
