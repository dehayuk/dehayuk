import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {browser,wait} from './uji-canvas-experience-cdp.mjs';

const root=new URL('../',import.meta.url),base=process.env.COVER_TEST_URL||'http://127.0.0.1:4346';
const out=new URL('../../owner-cover-check/',import.meta.url);await mkdir(out,{recursive:true});
const items=[
 {slug:'jajan-manis',revision:'pasar-clean-20261129',source:'jajan-manis-pasar-master-20261129.png',goldBorder:false},
 {slug:'susun-kata',revision:'tropical-20261129',source:'susun-kata-tropical-master-20261129.png'},
 {slug:'iris-buah',revision:'tropical-splash-20261129',source:'iris-buah-tropical-master-20261129.png',goldBorder:false}
];
let checks=0;
for(const item of items){
 const metadata=JSON.parse(await readFile(new URL(`${item.slug}/artwork/${item.revision}.json`,root),'utf8'));
 const source=await readFile(new URL(`${item.slug}/artwork/${item.source}`,root));
 assert.equal(metadata.revision,item.revision);assert.equal(metadata.sourceSha256,createHash('sha256').update(source).digest('hex'));checks+=2;
 for(const [key,w,h]of [['cover',1280,800],['card',480,300],['share',1200,630]]){assert.equal(metadata[key].width,w);assert.equal(metadata[key].height,h);checks+=2;}
}
const b=await browser(base+'/',393,852);
try{
 for(const [w,h]of [[320,568],[393,852],[768,1024],[1366,900]]){
  await b.viewport(w,h);await b.navigate(base+'/?cover-release='+w+'#semua');await wait(250);
  for(const item of items){
   const state=await b.evaluate(`(async()=>{const card=document.querySelector('a[data-slug=${JSON.stringify(item.slug)}]'),image=card?.querySelector('.thumb.wide img');card.scrollIntoView({block:'center'});await image.decode();const r=image.getBoundingClientRect();return{src:image.getAttribute('src'),loaded:image.complete&&image.naturalWidth>0,natural:image.naturalWidth/image.naturalHeight,ratio:r.width/r.height,fit:getComputedStyle(image).objectFit,overflow:document.documentElement.scrollWidth>innerWidth};})()`);
   assert.equal(state.src,`/kartu/${item.slug}-${item.revision}.webp`);assert(state.loaded);assert(Math.abs(state.natural-1.6)<.02);assert(Math.abs(state.ratio-1.6)<.03);assert.equal(state.fit,'contain');assert.equal(state.overflow,false);checks+=6;
  }
  const shot=await b.c('Page.captureScreenshot',{format:'png'});await writeFile(new URL(`portal-${w}.png`,out),Buffer.from(shot.data,'base64'));
 }
 for(const item of items){await b.navigate(`${base}/main/${item.slug}/`);const d=await b.evaluate(`(()=>{const i=document.querySelector('.cover img');return{src:i?.getAttribute('src'),loaded:i?.complete&&i?.naturalWidth===1280&&i?.naturalHeight===800,ratio:i?.getBoundingClientRect().width/i?.getBoundingClientRect().height,og:document.querySelector('meta[property="og:image"]')?.content,overflow:document.documentElement.scrollWidth>innerWidth};})()`);assert.equal(d.src,`/${item.slug}/sampul-${item.revision}.jpg`);assert(d.loaded);assert(Math.abs(d.ratio-1.6)<.03);assert(d.og.endsWith(`/${item.slug}/bagikan-${item.revision}.jpg`));assert.equal(d.overflow,false);checks+=5;}
 console.log(JSON.stringify({checks,games:items.map(x=>x.slug),status:'passed'},null,2));
}finally{await b.close();}
