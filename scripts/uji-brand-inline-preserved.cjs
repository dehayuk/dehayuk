/* Branding must not modify the inline engines in the legacy HTML game files. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),ctx={window:{}};vm.runInNewContext(fs.readFileSync(path.join(root,'katalog.js'),'utf8'),ctx);
const scripts=html=>[...html.replace(/\r\n/g,'\n').matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].filter(m=>!/(?:^|\s)src\s*=/.test(m[1])).map(m=>m[2]);
for(const game of ctx.window.DEHAYUK.game){const file=game.slug+'/index.html',before=execFileSync('git',['show','fb3fbd0:'+file],{cwd:root,maxBuffer:4*1024*1024}).toString(),after=fs.readFileSync(path.join(root,file),'utf8');assert.deepEqual(scripts(after),scripts(before),'Inline engine/config changed: '+file);}
console.log('PASS 15 active games: inline engines and configurations preserved');
