// Isolated browser-contract tests: no real browser storage, server, network, or user save is touched.
import assert from 'node:assert/strict';
import { Socket, SAVE_KEY, SAVE_STATUS_EVENT } from '../taman-carita/app/js/net/socket.js';
import { createFarm, validateState } from '../taman-carita/shared/rules/state.js';
import { PROTOCOL_VERSION, MSG } from '../taman-carita/shared/net/protocol.js';
import { RULES_VERSION } from '../taman-carita/shared/rules/version.js';

const delay = (ms = 25) => new Promise((resolve) => setTimeout(resolve, ms));
let assertions = 0;
const check = (condition, message) => { assert.ok(condition, message); assertions++; };
const sockets = [];

function memory(initial = null) {
  const values = new Map(initial === null ? [] : [[SAVE_KEY, initial]]);
  return {
    writes: 0,
    failRead: false,
    failWrite: null,
    getItem(key) { if (this.failRead) throw new Error('blocked'); return values.get(key) ?? null; },
    setItem(key, value) {
      if (this.failWrite) throw Object.assign(new Error('not saved'), { name: this.failWrite });
      this.writes++;
      values.set(key, String(value));
    },
  };
}

function locks() {
  const held = new Set();
  return {
    async request(name, options, callback) {
      assert.equal(options.ifAvailable, true);
      if (held.has(name)) return callback(null);
      held.add(name);
      try { return await callback({ name }); } finally { held.delete(name); }
    },
    held,
  };
}

function make(storage, { lockManager = null } = {}) {
  const events = new EventTarget();
  const statuses = [];
  const messages = [];
  events.addEventListener(SAVE_STATUS_EVENT, (event) => statuses.push(event.detail));
  const socket = new Socket({ url: 'memory://solo', storage, locks: lockManager, events,
    clock: { reset() {}, sample() {} }, onMessage: (message) => messages.push(message) });
  sockets.push(socket);
  return { socket, statuses, messages, events };
}

async function opened(storage, options) {
  const result = make(storage, options);
  result.socket.connect();
  await delay();
  return result;
}

function validSave() {
  return JSON.stringify({ state: createFarm(133742, Date.now(), 'Asia/Jakarta'), tokens: {}, clients: {} });
}

try {
  const storage = memory();
  const fresh = make(storage);
  fresh.socket.saveNow();
  check(storage.writes === 0, 'No writes before connect/ownership');
  fresh.socket.connect();
  await delay();
  check(fresh.socket.open && fresh.socket.data, 'Fresh engine opens asynchronously');
  check(storage.writes === 0, 'Opening an untouched farm does not write');
  fresh.socket.send({ t: MSG.HELLO, proto: PROTOCOL_VERSION, cid: 'test-tab-a', claim: { slot: 'p1', name: 'Petani' } });
  await delay();
  check(fresh.messages.some((m) => m.t === MSG.WELCOME), 'Existing HELLO/WELCOME contract preserved');
  check(fresh.socket.data.state.players.p1.name === 'Petani', 'Official _join creates player');
  check(validateState(fresh.socket.data.state).length === 0, 'Joined official state stays valid');
  const plot = Object.entries(fresh.socket.data.state.farm.objects).find(([, object]) => object.def === 'plot' && !object.crop)[0];
  const plant = { t: MSG.ACT, seq: 1, type: 'plant', args: { id: plot, crop: 'wheat' } };
  fresh.socket.send(plant);
  await delay();
  check(fresh.socket.data.state.farm.objects[plot].crop?.def === 'wheat', 'Official planting action still mutates farm');
  check(fresh.messages.some((m) => m.t === MSG.DELTA && m.seq === 1 && m.cid === 'test-tab-a'), 'Official action emits unchanged DELTA contract');
  const plantedVersion = fresh.socket.data.state.meta.version;
  fresh.socket.send(plant);
  await delay();
  check(fresh.messages.some((m) => m.t === MSG.ACK && m.seq === 1), 'Duplicate action is acknowledged without replay');
  check(fresh.socket.data.state.meta.version === plantedVersion, 'Duplicate action never charges or advances farm twice');
  check(fresh.socket.dirty && fresh.socket.saveNow(), 'Accepted action is marked dirty and flushable');
  const saved = storage.getItem(SAVE_KEY);
  check(JSON.parse(saved).rulesVersion === RULES_VERSION, 'New envelope carries rules version');
  const writes = storage.writes;
  fresh.socket.saveNow();
  fresh.socket.stop();
  check(storage.writes === writes, 'Clean save and stop never overwrite storage');
  const resumed = await opened(storage);
  check(resumed.socket.data.state.players.p1.name === 'Petani', 'Saved farm resumes without reset');
  check(resumed.socket.data.state.farm.objects[plot].crop?.def === 'wheat', 'Planted crop survives reload');
  resumed.socket.stop();

  for (const raw of ['{broken', JSON.stringify({ state: { farm: {}, meta: {} }, tokens: {}, clients: {} })]) {
    const invalid = memory(raw);
    const result = await opened(invalid);
    check(result.socket.blocked && !result.socket.open, 'Invalid save blocks gameplay');
    result.socket.saveNow();
    result.socket.stop();
    check(invalid.getItem(SAVE_KEY) === raw && invalid.writes === 0, 'Corrupt save remains byte-for-byte untouched');
    check(result.statuses.some((s) => s.reason === 'invalid-save'), 'Invalid save is visibly reported');
  }

  const wrongVersion = JSON.parse(validSave());
  wrongVersion.rulesVersion = `${RULES_VERSION}-future`;
  const incompatible = memory(JSON.stringify(wrongVersion));
  const mismatch = await opened(incompatible);
  check(mismatch.socket.blocked && mismatch.socket.saveState.reason === 'incompatible-save', 'Unknown rules version requires recovery, never migration-by-reset');
  check(incompatible.writes === 0, 'Incompatible save is preserved');
  mismatch.socket.stop();

  const legacy = memory(validSave());
  const old = await opened(legacy);
  check(old.socket.open && old.socket.saveState.status === 'ready', 'Valid Gemini legacy envelope still loads');
  old.socket.stop();

  const lockManager = locks();
  const shared = memory();
  const first = await opened(shared, { lockManager });
  const second = await opened(shared, { lockManager });
  check(first.socket.open && second.socket.blocked, 'Only one Web Lock owner may open the farm');
  check(second.socket.saveState.reason === 'locked', 'Second tab receives actionable lock reason');
  second.socket.saveNow();
  second.socket.stop();
  check(shared.writes === 0, 'Non-owner cannot write during stop/page leave');
  first.socket.stop();
  await delay();
  const afterRelease = await opened(shared, { lockManager });
  check(afterRelease.socket.open, 'Owner releases lock on stop');
  afterRelease.socket.stop();

  const sharedFallback = memory(validSave());
  const a = await opened(sharedFallback);
  const b = await opened(sharedFallback);
  a.socket.data.state.farm.wallet.coins++;
  a.socket.saveSoon();
  check(a.socket.saveNow(), 'Fallback owner saves its new revision');
  const firstRevision = sharedFallback.getItem(SAVE_KEY);
  b.socket.data.state.farm.wallet.coins += 2;
  b.socket.saveSoon();
  check(!b.socket.saveNow() && b.socket.saveState.reason === 'conflict', 'Stale fallback tab refuses to overwrite newer revision');
  check(sharedFallback.getItem(SAVE_KEY) === firstRevision, 'Newer farm survives stale tab save/stop');
  b.socket.stop();
  a.socket.stop();

  const externalStorage = memory(validSave());
  const external = await opened(externalStorage);
  externalStorage.setItem(SAVE_KEY, `${externalStorage.getItem(SAVE_KEY)} `);
  const event = new Event('storage');
  Object.defineProperties(event, { key: { value: SAVE_KEY }, storageArea: { value: externalStorage } });
  external.events.dispatchEvent(event);
  check(external.socket.blocked && external.socket.saveState.reason === 'conflict', 'External storage event freezes stale engine immediately');
  external.socket.stop();

  const denied = memory();
  denied.failRead = true;
  const blockedRead = await opened(denied);
  check(blockedRead.socket.blocked && blockedRead.socket.saveState.reason === 'storage-unavailable', 'Blocked localStorage never starts a disposable farm silently');
  check(denied.writes === 0, 'Storage read failure does not trigger replacement write');
  blockedRead.socket.stop();

  const full = memory(validSave());
  const blockedWrite = await opened(full);
  const beforeFailure = full.getItem(SAVE_KEY);
  full.failWrite = 'QuotaExceededError';
  blockedWrite.socket.data.state.farm.wallet.coins++;
  blockedWrite.socket.saveSoon();
  check(!blockedWrite.socket.saveNow() && blockedWrite.socket.blocked, 'Quota failure freezes further actions');
  check(blockedWrite.socket.saveState.reason === 'storage-full' && blockedWrite.socket.data, 'Quota warning retains in-memory farm for export');
  check(full.getItem(SAVE_KEY) === beforeFailure, 'Quota failure preserves persisted original');
  blockedWrite.socket.stop();

  const deferred = {};
  const pendingStorage = memory();
  const waiting = make(pendingStorage, { lockManager: { request: (_name, _options, callback) => new Promise((resolve) => { deferred.run = () => resolve(callback({})); }) } });
  waiting.socket.connect();
  waiting.socket.saveNow();
  check(waiting.socket.data === null && pendingStorage.writes === 0, 'Pending lock neither loads nor writes a farm');
  waiting.socket.stop();
  deferred.run();
  await delay();
  check(!waiting.socket.open && pendingStorage.writes === 0, 'Late lock callback cannot reopen stopped engine');

  console.log(JSON.stringify({ ok: true, assertions, storage: 'isolated memory only' }, null, 2));
} finally {
  for (const socket of sockets) socket.stop();
}
