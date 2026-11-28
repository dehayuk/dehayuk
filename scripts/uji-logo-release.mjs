// Read-only regression for the new owner-selected coffee badge and preserved old URLs.
// Run with --browser for isolated local Chrome previews and screenshots.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (name) => fs.readFileSync(path.join(root, name));
const previous = {
  'apple-touch-icon': ['c241424c31804f0aa0ea6cb0467a60e079d7142e141485b52e1a68b62def5745', 180],
  'favicon-32': ['49e03513b151583a7c5093779e584cee77379c9e9ca0259d086bcd1dbc659ba9', 32],
  'ikon-192': ['522a270d7a9956f2e25eee186c7498d2d8c875ed88c6643286cb15059d5a0720', 192],
  'ikon-512': ['38b3069991bd574a0c4695f00c2434b24311553808598c24197772db853c447c', 512],
  'ikon-maskable-192': ['744c602eb980d2ebe94df47c511b2b655991ce0239fe5d865a82f41a5f02a8de', 192],
  'ikon-maskable-512': ['482ddac39d6d112ec7a8742dd9bc32c1245424866fdfcdc1b3dcac1b65e0dc96', 512],
};
const expected = {
 'favicon-32':['f3dec9318ed518055be0420e570713fa78a9574b7c01a2f8bab663bffd35941b',32],
 'apple-touch-icon':['1e3574b517e4c4535a85c73af43f038d17e389e811ed0a0aacf36c3f33e75e22',180],
 'ikon-192':['9256fde835fee352549adf21731859edc927116df86a3e1eece10ed0a93a0b07',192],
 'ikon-512':['2b9a9903e574dcb77ebfb57a92dfc4177abbc199cb617e00d1a31cc40617cf03',512],
 'ikon-maskable-192':['c38cf357b455811e56a7dec73ea3f7c9329bf6ce8e472b68b94bcacfaeba6c86',192],
 'ikon-maskable-512':['a170470a4f5c62925316d51c3d56e4760e84be79eec0dad158050fa4bdde2541',512],
};
const passed = [];
function ok(condition, label) { assert.ok(condition, label); passed.push(label); }
ok(crypto.createHash('sha256').update(read('ikon/dehayuk-coffee-owner-20261128.png')).digest('hex')==='9a01485fbce02d16b7a3bf3cbe88090249fe8cd0af291d17ab2e3bbd666a4ffd','Exact owner PNG is preserved, not redrawn');
for (const [name, [hash, size]] of Object.entries(previous)) ok(crypto.createHash('sha256').update(read(`ikon/${name}-20261128.png`)).digest('hex')===hash,`${name}: previous versioned URL remains intact`);
for (const [name, [hash, size]] of Object.entries(expected)) {
  for (const suffix of ['', '-coffee-20261128']) {
    const file = `ikon/${name}${suffix}.png`, bytes = read(file);
    ok(crypto.createHash('sha256').update(bytes).digest('hex') === hash, `${file}: exact approved image bytes`);
    ok(bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' && bytes.readUInt32BE(16) === size && bytes.readUInt32BE(20) === size, `${file}: valid ${size}px square PNG`);
  }
}
const manifest = JSON.parse(read('manifest.webmanifest'));
ok(manifest.id === '/' && manifest.scope === '/', 'Existing PWA identity and scope preserved');
ok(manifest.icons.length === 4, 'All four PWA icon variants present');
for (const icon of manifest.icons) {
  ok(/^\/ikon\/ikon-(?:maskable-)?(?:192|512)-coffee-20261128\.png$/.test(icon.src), `Manifest uses a fresh filename: ${icon.src}`);
  const bytes = read(icon.src.slice(1));
  ok(icon.sizes === `${bytes.readUInt32BE(16)}x${bytes.readUInt32BE(20)}` && icon.type === 'image/png', `Manifest dimensions agree: ${icon.src}`);
  ok(icon.purpose === (icon.src.includes('maskable') ? 'maskable' : 'any'), `Correct icon purpose: ${icon.src}`);
}
const html = read('index.html').toString('utf8');
ok(html.includes('src="/ikon/ikon-192-coffee-20261128.png"'), 'Portal header uses the approved versioned logo');
ok(html.includes('href="/ikon/favicon-32-coffee-20261128.png"') && html.includes('href="/ikon/apple-touch-icon-coffee-20261128.png"'), 'Browser and Apple icons use fresh filenames');
ok(!/class="pwa-sheet-icon"[^>]*src="\/ikon\/ikon-192\.png"/.test(html), 'Install sheet does not reference the old cached icon URL');
const context = { window: {} }; vm.runInNewContext(read('katalog.js').toString('utf8'), context);
const catalog = context.window.DEHAYUK;
const games = catalog?.game;
ok(Array.isArray(games) && games.length === 15, 'Exactly fifteen active games remain');
ok(!games.some((g) => ['nusa-properti', 'ular-tangga', 'warung-rasa'].includes(g.slug)), 'Withdrawn titles remain absent');
const taman = games.find((g) => g.slug === 'taman-carita');
ok(/^[a-z0-9-]+$/.test(taman?.media || ''), 'Taman artwork has an explicit cache-safe filename version');
for (const file of [`taman-carita/sampul-${taman.media}.jpg`, `kartu/taman-carita-${taman.media}.webp`]) ok(read(file).length > 10000, `${file}: real artwork, not an empty alias`);

const views = [];
if (process.argv.includes('--browser')) {
  const { browser, wait } = createRequire(import.meta.url)('./uji-portal-experience-cdp.cjs');
  const base = process.env.DEHAYUK_PREVIEW_URL || 'http://127.0.0.1:4345';
  assert.match(base, /^http:\/\/(?:localhost|127\.0\.0\.1):\d+$/);
  const output = path.resolve(root, '../logo-artifacts'); fs.mkdirSync(output, { recursive: true });
  for (const [width, height] of [[393, 852], [1440, 1000]]) {
    const b = await browser(base, width, height);
    try {
      await b.evaluate('document.fonts.ready');
      const header = await b.evaluate(`(async()=>{const e=document.querySelector('.logo-mark img');await e.decode();const r=e.getBoundingClientRect();return{src:e.getAttribute('src'),natural:[e.naturalWidth,e.naturalHeight],rendered:[r.width,r.height],overflow:document.documentElement.scrollWidth>innerWidth}})()`);
      ok(header.src === '/ikon/ikon-192-coffee-20261128.png' && header.natural[0] === 192, `${width}px: approved header image loads`);
      ok(header.rendered.every((n) => n >= 32 && n <= 44) && !header.overflow, `${width}px: logo fits without page overflow`);
      fs.writeFileSync(path.join(output, `logo-home-${width}.png`), Buffer.from((await b.c('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
      const card = await b.evaluate(`(async()=>{const a=document.querySelector('#homeGrid a[data-slug="taman-carita"]');a.scrollIntoView({block:'center',behavior:'instant'});const img=a.querySelector('img');img.loading='eager';await img.decode();return{src:img.currentSrc||img.src,natural:[img.naturalWidth,img.naturalHeight],text:a.innerText}})()`);
      await wait(200);
      // A width-descriptor srcset density-corrects naturalWidth to the CSS slot size.
      ok(card.src.includes(taman.media) && card.natural[0] > 0, `${width}px: current Taman illustration loads`);
      fs.writeFileSync(path.join(output, `taman-card-${width}.png`), Buffer.from((await b.c('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
      ok(b.errors.length === 0, `${width}px: no unhandled JavaScript exceptions`);
      views.push({ width, height, header, card, errors: b.errors });
    } finally { await b.close(); }
  }
  fs.writeFileSync(path.join(output, 'report.json'), JSON.stringify({ passed: passed.length, checks: passed, views }, null, 2));
}
console.log(JSON.stringify({ passed: passed.length, views, checks: passed }, null, 2));
