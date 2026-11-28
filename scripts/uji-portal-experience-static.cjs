const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
let count=0;
for(const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){if(!/\bsrc\s*=/.test(match[1])){new vm.Script(match[2],{filename:'portal-inline-'+(++count)+'.js'})}}
const markup=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,'');
const ids=[...markup.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(ids.length,new Set(ids).size,'Static element IDs must be unique');
assert.ok(Buffer.byteLength(html)<160*1024,'Portal HTML stays below 160 KB');
assert.ok(html.includes('/portal-experience.css?v=20261128-1'),'Versioned experience stylesheet is referenced');
assert.ok(fs.existsSync(path.join(root,'portal-experience.css')),'Experience stylesheet exists');
assert.ok(html.includes('/portal-theme.css?v=emerald-gold-20261128'),'Versioned emerald/gold theme is referenced');
assert.ok(fs.existsSync(path.join(root,'portal-theme.css')),'Emerald/gold stylesheet exists');
const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8'),version=sw.match(/const VERSI = "([^"]+)"/)[1];
assert.ok(html.includes('var VERSI = "'+version+'"'),'Offline download and worker cache versions agree');
for(const key of ['dehayuk.simpan','dehayuk.recent','dehayuk.pos','dehayuk.jejak','dehayuk.urutan'])assert.ok(html.includes(key),'Preserve existing player key '+key);
for(const id of ['pHelp','pRetry','pFull','pFocus','playerHelp','stage'])assert.ok(ids.includes(id),'Required player control '+id);
console.log(JSON.stringify({inlineScripts:count,uniqueIds:ids.length,htmlBytes:Buffer.byteLength(html),checks:'passed'},null,2));
