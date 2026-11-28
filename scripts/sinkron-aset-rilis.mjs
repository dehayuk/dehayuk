// Build aliases from the owner's existing artwork. No replacement artwork is generated.
import {copyFile,writeFile,readFile} from 'node:fs/promises';
import {browser} from './uji-canvas-experience-cdp.mjs';
const root=new URL('../',import.meta.url);
for(const name of ['favicon-32','apple-touch-icon','ikon-192','ikon-512','ikon-maskable-192','ikon-maskable-512']){
  await copyFile(new URL('ikon/'+name+'.png',root),new URL('ikon/'+name+'-20261128.png',root));
}
// The site generator expects a dedicated 1200x630 social image. Contain the new cover, never crop its title.
const b=await browser('http://127.0.0.1:4345/taman-carita/',1200,630);
try{
  const data='data:image/jpeg;base64,'+(await readFile(new URL('taman-carita/sampul.jpg',root))).toString('base64');
  const output=await b.evaluate(`(async()=>{const im=new Image();im.src=${JSON.stringify(data)};await im.decode();const c=document.createElement('canvas');c.width=1200;c.height=630;const g=c.getContext('2d');g.fillStyle='#243e2e';g.fillRect(0,0,1200,630);const scale=Math.min(1200/im.width,630/im.height),w=im.width*scale,h=im.height*scale;g.imageSmoothingQuality='high';g.drawImage(im,(1200-w)/2,(630-h)/2,w,h);return c.toDataURL('image/jpeg',.88).split(',')[1];})()`);
  await writeFile(new URL('taman-carita/bagikan-20261022.jpg',root),Buffer.from(output,'base64'));
}finally{await b.close();}
console.log('Six owner-logo aliases and Taman social derivative built.');
