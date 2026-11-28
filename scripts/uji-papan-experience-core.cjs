/* Pure, repeatable checks; no server, browser profile or persisted player data. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');const L=require(root+'/ludo/mesin.js'),M=require(root+'/mahjong-nusantara/mesin.js'),C=require(root+'/catur/mesin.js');
const ludo=L.test();console.log('Ludo engine: '+ludo+' checks');
C.load(C.START);for(const[d,want]of[[1,20],[2,400],[3,8902],[4,197281]])assert.equal(C.perft(d),want);console.log('Chess perft1-4:20/400/8902/197281');
let tiles=0;for(let seed=1;seed<=100;seed++){const g=M.makeSlots(seed%40+1,seed);let b=g.board,t=[];for(const id of g.route){const n=M.slotStep(b,t,id);assert(n&&!n.lost);b=n.board;t=n.tray;tiles++;}assert(!t.length&&b.every(v=>v.gone));}console.log('Mahjong100 seeds: '+tiles+' safe solution steps');
const html=fs.readFileSync(root+'/congklak/index.html','utf8'),engine=html.match(/<script id="inti">([\s\S]*?)<\/script>/)[1],K=vm.runInNewContext(engine+'; CK');
let moves=0;for(let seed=1;seed<=100;seed++){const g=K.newGame(null,seed%2);let n=0;while(!g.over){const legal=K.legal(g);assert(legal.length);assert(K.play(g,legal[(seed+n)%legal.length],false));assert.equal(g.b.reduce((a,b)=>a+b,0),98);assert(g.b.every(v=>Number.isInteger(v)&&v>=0));assert(++n<2000);moves++;}}console.log('Congklak100 games: '+moves+' legal moves,98 seeds conserved');
for(const name of ['ludo/main.js','ludo/papan.js','catur/main.js','mahjong-nusantara/main.js'])new vm.Script(fs.readFileSync(root+'/'+name,'utf8'),{filename:name});
for(const match of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))if(match[1].trim())new vm.Script(match[1],{filename:'congklak/index.html inline'});
assert(Buffer.byteLength(html)<160000,'Congklak stays below160KB');console.log('Source syntax and160KB limit: PASS');
