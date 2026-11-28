/* Actual 3D Taman Carita smoke test. Uses a disposable browser context on the
 * existing debug browser; never connects a player to a public farm or edits
 * the owner's save. Engine actions below go through the real SyncStore/rules.
 * node scripts/uji-taman-browser.mjs
 */
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { browser, wait } from './uji-canvas-experience-cdp.mjs';

export async function untilTaman(b, expression, label, timeout = 60000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    if (await b.evaluate(expression)) return;
    await wait(150);
  }
  const state = await b.evaluate(`JSON.stringify({url:location.href,boot:document.getElementById('boot-text')?.textContent,picker:document.getElementById('slot-picker')?.hidden,pid:window.__hh?.pid,health:window.__hh?.health?.(),save:window.__hh?.net?.saveState})`);
  throw new Error(`${label} timed out: ${state}`);
}

export async function tamanLayout(b) {
  return b.evaluate(`(() => {
    const selector = document.getElementById('slot-picker')?.hidden === false
      ? '#slot-list .btn, #slot-list input:not(.pass), .dh-home-btn'
      : '#toolbar button, #dock button, #hud-right button, .dh-home-btn';
    const controls = [...document.querySelectorAll(selector)].filter(e => {
      const r=e.getBoundingClientRect(),s=getComputedStyle(e);
      return r.width>0 && r.height>0 && s.visibility!=='hidden' && s.display!=='none';
    });
    const issues=controls.flatMap(e => {
      const r=e.getBoundingClientRect(),m=[],name=e.id||e.getAttribute('aria-label')||e.textContent.trim();
      if(r.right<0||r.left>innerWidth||r.bottom<0||r.top>innerHeight)return [];
      if(r.left<-.5||r.right>innerWidth+.5||r.top<-.5||r.bottom>innerHeight+.5)m.push('clipped');
      if(r.width<43.5||r.height<43.5)m.push('small');
      const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
      if(hit&&!e.contains(hit))m.push('covered');
      return m.map(kind=>({control:name,kind,width:Math.round(r.width),height:Math.round(r.height)}));
    });
    const canvas=document.getElementById('world'),r=canvas?.getBoundingClientRect();
    const home=document.querySelector('.dh-home-btn'),homeRect=home?.getBoundingClientRect();
    const brandingOverlaps=[...document.querySelectorAll('.slot-logo,.boot-logo')].flatMap(e=>{
      const logo=e.getBoundingClientRect();
      if(!homeRect?.width||!homeRect?.height||!logo.width||!logo.height)return [];
      return Math.min(homeRect.right,logo.right)>Math.max(homeRect.left,logo.left)&&Math.min(homeRect.bottom,logo.bottom)>Math.max(homeRect.top,logo.top)
        ?[{logo:e.className,control:'Dehayuk home link'}]:[];
    });
    return {width:innerWidth,height:innerHeight,overflow:document.documentElement.scrollWidth>innerWidth+1,
      controls:controls.length,issues,brandingOverlaps,canvas:r?{x:r.x,y:r.y,width:r.width,height:r.height}:null,
      pickerVisible:document.getElementById('slot-picker')?.hidden===false,
      bootVisible:document.getElementById('boot')?.hidden===false};
  })()`);
}

async function trustedClick(b, selector) {
  await b.evaluate(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({block:'center',behavior:'instant'})`);
  await wait(100);
  const point = await b.evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)}),r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}})()`);
  await b.c('Input.dispatchMouseEvent', { type: 'mousePressed', button: 'left', clickCount: 1, ...point });
  await b.c('Input.dispatchMouseEvent', { type: 'mouseReleased', button: 'left', clickCount: 1, ...point });
}

export async function startTaman(b) {
  await b.c('Emulation.setFocusEmulationEnabled', { enabled: true });
  await untilTaman(b, `Boolean(window.__hh?.pid || document.querySelector('#slot-list .slot[data-slot="p1"] .btn'))`, '3D engine or slot picker');
  let claimedViaPicker = false;
  if (!(await b.evaluate('Boolean(window.__hh?.pid)'))) {
    const input = '#slot-list .slot[data-slot="p1"] input:not(.pass)';
    await b.evaluate(`document.querySelector(${JSON.stringify(input)}).focus()`);
    await b.c('Input.insertText', { text: 'Uji Kebun' });
    await trustedClick(b, '#slot-list .slot[data-slot="p1"] .btn');
    claimedViaPicker = true;
  }
  await untilTaman(b, `Boolean(window.__hh?.pid && window.__hh?.state?.players?.p1 && window.__hh?.view?.stats?.().ready && window.__hh?.playableAt != null && document.getElementById('boot')?.hidden && document.getElementById('slot-picker')?.hidden)`, 'Playable 3D farm', 90000);
  return { claimedViaPicker, pid: await b.evaluate('window.__hh.pid') };
}

export async function exerciseTaman(b, base) {
  const start = await startTaman(b);
  // Plant through the application's real command API. It runs prediction and
  // the browser-authoritative engine, unlike directly modifying its state.
  const plant = await b.evaluate(`(() => {
    const h=window.__hh,entry=Object.entries(h.state.farm.objects).find(([,o])=>o.def==='plot'&&!o.crop);
    if(!entry)return {ok:false,code:'NO_EMPTY_PLOT'};
    const coins=h.state.farm.wallet.coins,r=h.act('plant',{id:entry[0],crop:'wheat'});
    return {ok:r.ok,code:r.code,id:entry[0],coinsBefore:coins};
  })()`);
  assert(plant.ok, `Real plant action failed: ${JSON.stringify(plant)}`);
  await untilTaman(b, `window.__hh.pending === 0 && window.__hh.net?.dirty === false`, 'Confirmed and persisted planting');
  const saved = await b.evaluate(`(() => {
    const h=window.__hh,p=h.state.farm.objects[${JSON.stringify(plant.id)}].crop;
    const disk=JSON.parse(localStorage.getItem('dehayuk.taman-carita.solo.v1'));
    return {crop:p,seed:h.state.meta.farmSeed,coins:h.state.farm.wallet.coins,version:h.state.meta.version,
      diskCrop:disk?.state?.farm?.objects?.[${JSON.stringify(plant.id)}]?.crop,
      saveStatus:h.net?.saveState?.status,stats:h.view.stats()};
  })()`);
  assert(saved.crop?.def === 'wheat' && saved.diskCrop?.def === 'wheat', 'Confirmed crop is persisted');
  assert(saved.coins < plant.coinsBefore, 'Planting paid its real seed cost');
  assert(saved.stats.triangles > 0 && saved.stats.calls > 0 && !saved.stats.contextLost, 'Actual WebGL scene rendered');
  await b.navigate(base + '/taman-carita/?quality=low');
  await startTaman(b);
  const after = await b.evaluate(`(()=>{const h=window.__hh;return{pid:h.pid,seed:h.state.meta.farmSeed,crop:h.state.farm.objects[${JSON.stringify(plant.id)}].crop,coins:h.state.farm.wallet.coins,pending:h.pending,saveStatus:h.net?.saveState?.status}})()`);
  assert.equal(after.seed, saved.seed, 'Reload retains the same farm seed');
  assert.equal(after.crop?.def, 'wheat', 'Reload retains the planted crop');
  assert.equal(after.crop?.plantedAt, saved.crop.plantedAt, 'Reload did not create a replacement crop');
  assert.equal(after.coins, saved.coins, 'Reload retains the farm wallet');
  assert.equal(after.pending, 0, 'Reload has no stuck pending actions');
  return { ...start, plant: { id: plant.id, crop: saved.crop.def, coinsBefore: plant.coinsBefore, coinsAfter: saved.coins },
    reloadPreserved: true, saveStatus: after.saveStatus,
    render: { triangles: saved.stats.triangles, calls: saved.stats.calls, tier: saved.stats.tier, contextLost: saved.stats.contextLost } };
}

export async function runTamanBrowser({ base = process.env.DEHAYUK_PREVIEW_URL || 'http://127.0.0.1:4345',
  output = new URL('../../taman-browser/', import.meta.url) } = {}) {
  await fs.mkdir(output, { recursive: true });
  const b = await browser('about:blank', 393, 852);
  const report = { kind: '3D actual boot, command and persistence smoke; not a full engine audit', layouts: [], errors: [], warnings: [] };
  try {
    await b.c('Page.addScriptToEvaluateOnNewDocument', { source: `window.__tamanErrors=[];addEventListener('error',e=>{if(e.target!==window)window.__tamanErrors.push({type:'resource',url:e.target.src||e.target.href||'',message:e.message||''})},true);addEventListener('unhandledrejection',e=>window.__tamanErrors.push({type:'promise',message:String(e.reason)}));` });
    await b.navigate(base + '/taman-carita/?quality=low');
    await untilTaman(b, `Boolean(document.querySelector('#slot-list .btn'))`, 'Fresh visitor slot picker');
    const picker = await tamanLayout(b);
    report.picker = picker;
    assert(picker.controls > 0 && picker.pickerVisible && !picker.overflow, 'Fresh visitor has an actual usable picker');
    assert(!picker.brandingOverlaps.length, 'Home navigation does not cover the game wordmark');
    await fs.writeFile(new URL('393-picker.png', output), Buffer.from((await b.c('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
    report.play = await exerciseTaman(b, base);
    for (const [width, height] of [[393, 852], [320, 568], [600, 320], [1440, 900]]) {
      await b.viewport(width, height);
      await wait(500);
      const layout = await tamanLayout(b);
      assert(!layout.overflow, `Game document overflow ${width}x${height}`);
      assert(layout.controls > 0, `Real game controls exist ${width}x${height}`);
      assert(layout.canvas?.width >= width - 1 && layout.canvas?.height >= height - 1, `World canvas fills viewport ${width}x${height}`);
      report.layouts.push(layout);
      if (layout.issues.length) report.warnings.push({ width, height, controlIssues: layout.issues });
      await fs.writeFile(new URL(`${width}x${height}-play.png`, output), Buffer.from((await b.c('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
    }
    report.resourceErrors = await b.evaluate('window.__tamanErrors || []');
    report.httpErrors = await b.evaluate(`performance.getEntriesByType('resource').filter(x=>x.responseStatus>=400).map(x=>({url:x.name,status:x.responseStatus,kind:x.initiatorType}))`);
    report.errors = [...b.errors, ...report.resourceErrors.filter(e => !e.url.includes('/api/')),
      ...report.httpErrors.filter(e => !e.url.includes('/api/'))];
    assert(!report.errors.length, `3D browser/import/asset errors: ${JSON.stringify(report.errors)}`);
    return report;
  } catch (e) {
    report.failure = e.stack || e.message;
    report.errors = [...b.errors];
    await fs.writeFile(new URL('failure.png', output), Buffer.from((await b.c('Page.captureScreenshot', { format: 'png' })).data, 'base64')).catch(() => {});
    throw e;
  } finally {
    await fs.writeFile(new URL('report.json', output), JSON.stringify(report, null, 2));
    await b.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  console.log(JSON.stringify(await runTamanBrowser(), null, 2));
}
