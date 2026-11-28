import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';import {createRequire} from 'node:module';import {execFileSync} from 'node:child_process';
const require=createRequire(import.meta.url),root=path.resolve(new URL('..',import.meta.url).pathname.replace(/^\/([A-Za-z]:)/,'$1'));
const read=p=>fs.readFileSync(path.join(root,p)),hash=b=>createHash('sha256').update(b).digest('hex');let checks=0;
function ok(v,m){assert(v,m);checks++;}
const ctx={window:{}};vm.runInNewContext(read('katalog.js').toString(),ctx);const games=ctx.window.DEHAYUK.game,g=games.find(g=>g.slug==='taman-carita');
ok(g.media==='cerita-adventure-20261128','Owner cover has new publication version');
ok(games.length===15&&!games.some(g=>['ular-tangga','warung-rasa','nusa-properti'].includes(g.slug)),'Catalog and withdrawals preserved');
const {webpSize,run}=require('./buat-situs.js');ok(run({write:false}).stale.length===0,'All generated outputs current');
const card=read('kartu/taman-carita.webp'),size=webpSize(card);
ok(size.w===480&&size.h===300&&card.length<=40*1024,'Card dimensions and budget');
function jpegSize(b){for(let i=2;i<b.length;){const marker=b[i+1],length=b.readUInt16BE(i+2);if(marker>=0xc0&&marker<=0xcf&&![0xc4,0xc8,0xcc].includes(marker))return{h:b.readUInt16BE(i+5),w:b.readUInt16BE(i+7)};i+=2+length;}throw Error('Invalid JPEG');}
for(const[p,w,h]of [['taman-carita/sampul.jpg',1280,800],['taman-carita/bagikan-20261022.jpg',1200,630]]){const b=read(p),s=jpegSize(b);ok(s.w===w&&s.h===h&&b.length<=200*1024,p+' dimensions and budget');}
for(const[a,b]of [['taman-carita/sampul.jpg',`taman-carita/sampul-${g.media}.jpg`],['kartu/taman-carita.webp',`kartu/taman-carita-${g.media}.webp`],['taman-carita/bagikan-20261022.jpg',`taman-carita/bagikan-${g.media}.jpg`]])ok(hash(read(a))===hash(read(b)),'Versioned alias matches '+a);
for(const p of ['taman-carita/index.html','main/taman-carita/index.html'])ok(read(p).toString().includes('https://dehayuk.online/taman-carita/bagikan-'+g.media+'.jpg'),'Social metadata updated '+p);
// Check published previous-edition URLs and unrelated engine/logo are untouched, not merely present.
for(const p of ['kartu/taman-carita-kebun-3d-20261128.webp','taman-carita/sampul-kebun-3d-20261128.jpg','taman-carita/bagikan-kebun-3d-20261128.jpg','taman-carita/app/js/net/socket.js','taman-carita/shared/rules/index.js','ikon/ikon-192-20261128.png']){
  const base=execFileSync('git',['show','d0e2bf8:'+p],{cwd:root,maxBuffer:8*1024*1024});const current=read(p);
  const same=/\.(?:js|webmanifest)$/.test(p)?base.toString().replace(/\r\n/g,'\n')===current.toString().replace(/\r\n/g,'\n'):hash(base)===hash(current);
  ok(same,'Previous edition or protected runtime unchanged: '+p);
}
// Owner-authorized logo/icon and chrome changes must never change PWA identity or shortcuts.
const manifest=JSON.parse(read('manifest.webmanifest'));
const previousManifest=JSON.parse(execFileSync('git',['show','d0e2bf8:manifest.webmanifest'],{cwd:root}));
for(const m of [manifest,previousManifest]){delete m.theme_color;delete m.background_color;delete m.icons;delete m.screenshots;}
assert.deepEqual(manifest,previousManifest);checks++;
console.log(JSON.stringify({checks,cover:jpegSize(read('taman-carita/sampul.jpg')),card:{...size,bytes:card.length},status:'passed'},null,2));
