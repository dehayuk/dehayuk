import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {browser,wait} from './uji-canvas-experience-cdp.mjs';

const root=new URL('../',import.meta.url),revision='pasar-premium-20261129';
const base=process.env.JAJAN_TEST_URL||'http://127.0.0.1:4346';
const out=new URL('../../jajan-cover-check/',import.meta.url);await mkdir(out,{recursive:true});
const metadata=JSON.parse(await readFile(new URL('jajan-manis/artwork/pasar-premium-20261129.json',root),'utf8'));
assert.equal(metadata.revision,revision);assert.equal(metadata.source.width,1583);assert.equal(metadata.source.height,993);
assert.equal(metadata.sourceSha256,createHash('sha256').update(await readFile(new URL('jajan-manis/artwork/jajan-manis-pasar-master-20261129.png',root))).digest('hex'));

const b=await browser(base+'/',393,852);let checks=3;
try{
  for(const [w,h]of [[320,568],[393,852],[768,1024],[1366,900]]){
    await b.viewport(w,h);await b.navigate(base+'/?jajan-cover='+w+'#semua');await wait(250);
    await b.evaluate(`(async()=>{const card=document.querySelector('a[data-slug="jajan-manis"]');card.scrollIntoView({block:'center'});const image=card.querySelector('.thumb.wide img');if(!image.complete)await new Promise((resolve,reject)=>{image.addEventListener('load',resolve,{once:true});image.addEventListener('error',reject,{once:true});});await image.decode();})()`);await wait(100);
    const state=await b.evaluate(`(()=>{const card=document.querySelector('a[data-slug="jajan-manis"]'),image=card?.querySelector('.thumb.wide img'),r=card?.getBoundingClientRect(),ir=image?.getBoundingClientRect();return{src:image?.getAttribute('src'),loaded:image?.complete&&image?.naturalWidth>0,nw:image?.naturalWidth,nh:image?.naturalHeight,fit:getComputedStyle(image).objectFit,ratio:ir?.width/ir?.height,visible:r&&r.bottom>0&&r.top<innerHeight,overflow:document.documentElement.scrollWidth>innerWidth};})()`);
    assert.equal(state.src,`/kartu/jajan-manis-${revision}.webp`);assert(state.loaded);assert(Math.abs(state.nw/state.nh-1.6)<.02);assert.equal(state.fit,'contain');assert(Math.abs(state.ratio-1.6)<.03);assert.equal(state.overflow,false);checks+=6;
    await wait(150);
    const shot=await b.c('Page.captureScreenshot',{format:'png'});await writeFile(new URL(`portal-${w}.png`,out),Buffer.from(shot.data,'base64'));
  }
  await b.navigate(base+'/main/jajan-manis/');
  const detail=await b.evaluate(`(()=>{const i=document.querySelector('.cover img');return{src:i?.getAttribute('src'),loaded:i?.complete&&i?.naturalWidth===1280&&i?.naturalHeight===800,ratio:i?.getBoundingClientRect().width/i?.getBoundingClientRect().height,og:document.querySelector('meta[property="og:image"]')?.content,overflow:document.documentElement.scrollWidth>innerWidth};})()`);
  assert.equal(detail.src,`/jajan-manis/sampul-${revision}.jpg`);assert(detail.loaded);assert(Math.abs(detail.ratio-1.6)<.03);assert(detail.og.endsWith(`/jajan-manis/bagikan-${revision}.jpg`));assert.equal(detail.overflow,false);checks+=5;
  console.log(JSON.stringify({checks,status:'passed',metadata,detail},null,2));
}finally{await b.close();}
