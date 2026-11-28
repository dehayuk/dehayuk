// In-Browser Authoritative Solo Engine for Dehayuk.online (Cloudflare Pages Free / 100% Static).
// Implements the exact Socket wire contract (MSG.HELLO, MSG.SLOTS, MSG.WELCOME, MSG.ACT, MSG.ACTS,
// MSG.DELTA, MSG.REJ, MSG.ACK, MSG.PING/PONG, MSG.RESYNC) using the official shared/rules engine
// with automatic localStorage persistence — zero Node.js/WebSocket server required.
import { MSG, ERR, LIMITS, PROTOCOL_VERSION } from '../../../shared/net/protocol.js';
import { createFarm, validateState } from '../../../shared/rules/state.js';
import { runAction, makeCtx, SERVER_GRACE_MS } from '../../../shared/rules/index.js';
import { dueSystemActions } from '../../../shared/rules/system.js';
import { CONTENT_HASH } from '../../../shared/content/index.js';
import { PLAYER_SLOTS, SLOT_COLORS } from '../../../shared/content/config.js';
import { RULES_VERSION } from '../../../shared/rules/version.js';

export const QUIET_RECONNECT_MS = 3000;
export const DEAD_AFTER_MS = Math.round(2.2 * LIMITS.PING_EVERY_MS);
export const LIVENESS_TICK_MS = 1000;
export const PONG_DEADLINE_MS = 5000;
export const CONNECT_TIMEOUT_MS = 45_000;

export const SAVE_KEY = 'dehayuk.taman-carita.solo.v1';
export const SAVE_STATUS_EVENT = 'dehayuk:taman-save-status';

function browserStorage() {
  try { return globalThis.localStorage; } catch { return null; }
}

function detectTz() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Jakarta';
  } catch {
    return 'Asia/Jakarta';
  }
}

function randomToken() {
  try {
    const a = new Uint8Array(16);
    crypto.getRandomValues(a);
    return Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('');
  } catch {
    return String(Date.now()) + String(Math.random()).slice(2, 10);
  }
}

export class Socket {
  constructor({ url, clock, onMessage, onStatus = () => {}, onOpen = () => {}, now = () => performance.now(),
    storage = browserStorage(), locks = globalThis.navigator?.locks, events = globalThis }) {
    Object.assign(this, { url, clock, onMessage, onStatus, onOpen, now, storage, locks, events });
    this.status = 'connecting';
    this.stopped = false;
    this.isOpen = false;
    this.pid = null;
    this.cid = null;
    this.dueTimer = null;
    this.saveTimer = null;
    this.runningDue = false;
    this.stuck = new Map();
    this.data = null;
    this.dirty = false;
    this.blocked = false;
    this.ownsSave = false;
    this.acquiring = false;
    this.releaseSave = null;
    this.savedRaw = null;
    this.onLeave = () => this.saveNow();
    this.onStorage = (event) => {
      if (event.key !== SAVE_KEY && event.key !== null) return;
      if (event.storageArea && event.storageArea !== this.storage) return;
      if (this.ownsSave && !this.blocked) this.checkRevision();
    };
    events.addEventListener?.('pagehide', this.onLeave);
    events.addEventListener?.('beforeunload', this.onLeave);
    events.addEventListener?.('storage', this.onStorage);
  }

  get open() {
    return this.isOpen && !this.stopped;
  }

  setStatus(s) {
    if (this.status === s) return;
    this.status = s;
    this.onStatus(s);
  }

  saveStatus(status, reason = null) {
    this.saveState = { status, reason, key: SAVE_KEY, dirty: this.dirty };
    try {
      this.events.dispatchEvent?.(new CustomEvent(SAVE_STATUS_EVENT, { detail: this.saveState }));
    } catch { /* An embedding without CustomEvent can read net.saveState instead. */ }
  }

  block(reason) {
    if (this.blocked || this.stopped) return;
    this.blocked = true;
    this.isOpen = false;
    clearInterval(this.dueTimer);
    clearTimeout(this.saveTimer);
    this.saveTimer = null;
    this.ownsSave = false;
    this.releaseSave?.();
    this.releaseSave = null;
    this.setStatus('blocked');
    this.saveStatus('blocked', reason);
  }

  loadData() {
    let raw;
    try {
      if (!this.storage) throw new Error('Storage unavailable');
      raw = this.storage.getItem(SAVE_KEY);
    } catch { this.block('storage-unavailable'); return false; }
    if (raw !== null) {
      let saved;
      try { saved = JSON.parse(raw); } catch { this.block('invalid-save'); return false; }
      if (saved?.state?.meta?.contentHash !== CONTENT_HASH ||
          (saved.rulesVersion !== undefined && saved.rulesVersion !== RULES_VERSION) ||
          (saved.saveVersion !== undefined && saved.saveVersion !== 1)) {
        this.block(saved?.state?.meta?.contentHash ? 'incompatible-save' : 'invalid-save');
        return false;
      }
      if (validateState(saved.state).length || !saved.tokens || Array.isArray(saved.tokens) ||
          typeof saved.tokens !== 'object' || !saved.clients || Array.isArray(saved.clients) || typeof saved.clients !== 'object') {
        this.block('invalid-save');
        return false;
      }
      this.data = { state: saved.state, tokens: saved.tokens, clients: saved.clients };
    } else {
      const now = Date.now();
      const seed = Math.floor(Math.random() * 0x7fffffff) || 133742;
      this.data = { state: createFarm(seed, now, detectTz()), tokens: {}, clients: {} };
    }
    this.savedRaw = raw;
    this.dirty = false;
    this.saveStatus('ready');
    return true;
  }

  // Web Locks serialize cooperating tabs. The revision check also guards browsers without that API,
  // storage changes from old versions, and a farm deleted/changed while this page was open.
  checkRevision() {
    if (!this.ownsSave || this.blocked || this.stopped) return false;
    try {
      if (this.storage.getItem(SAVE_KEY) !== this.savedRaw) { this.block('conflict'); return false; }
    } catch { this.block('storage-unavailable'); return false; }
    return true;
  }

  saveSoon() {
    if (!this.ownsSave || this.blocked || this.stopped) return;
    this.dirty = true;
    if (this.saveTimer) return;
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      this.saveNow();
    }, 300);
  }

  saveNow() {
    if (!this.ownsSave || this.blocked || this.stopped || !this.dirty || !this.data) return false;
    clearTimeout(this.saveTimer);
    this.saveTimer = null;
    if (!this.checkRevision()) return false;
    try {
      const raw = JSON.stringify({ ...this.data, saveVersion: 1, rulesVersion: RULES_VERSION });
      this.storage.setItem(SAVE_KEY, raw);
      this.savedRaw = raw;
      this.dirty = false;
      this.saveStatus('saved');
      return true;
    } catch (error) {
      this.block(error?.name === 'QuotaExceededError' ? 'storage-full' : 'storage-unavailable');
      return false;
    }
  }

  emit(msg) {
    if (this.stopped || this.blocked) return;
    // Clone state on welcome so client store and engine do not share mutable references
    const payload = msg.t === MSG.WELCOME ? JSON.parse(JSON.stringify(msg)) : msg;
    queueMicrotask(() => {
      if (!this.stopped && !this.blocked) this.onMessage(payload);
    });
  }

  connect() {
    if (this.stopped || this.blocked || this.acquiring || this.isOpen) return;
    this.setStatus('connecting');
    if (this.ownsSave) { this.openConnection(); return; }
    this.acquiring = true;
    if (typeof this.locks?.request === 'function') {
      // Never steal another tab's lock and never load/save a farm before ownership is settled.
      this.locks.request(SAVE_KEY, { mode: 'exclusive', ifAvailable: true }, async (lock) => {
        this.acquiring = false;
        if (this.stopped) return;
        if (!lock) { this.block('locked'); return; }
        this.ownsSave = true;
        await new Promise((release) => {
          this.releaseSave = release;
          if (this.loadData()) this.openConnection();
        });
        this.ownsSave = false;
      }).catch(() => { this.acquiring = false; this.block('storage-unavailable'); });
    } else {
      this.acquiring = false;
      this.ownsSave = true;
      if (this.loadData()) this.openConnection();
    }
  }

  openConnection() {
    setTimeout(() => {
      if (this.stopped || this.blocked || !this.checkRevision()) return;
      this.isOpen = true;
      this.setStatus('open');
      this.clock.reset();
      this.onOpen();
      if (this.stopped || this.blocked) return;
      clearInterval(this.dueTimer);
      this.dueTimer = setInterval(() => {
        if (this.pid) this.runDue();
      }, 1500);
    }, 10);
  }

  stop() {
    if (this.stopped) return;
    this.saveNow();
    this.stopped = true;
    this.isOpen = false;
    clearInterval(this.dueTimer);
    clearTimeout(this.saveTimer);
    this.ownsSave = false;
    this.releaseSave?.();
    this.releaseSave = null;
    this.events.removeEventListener?.('pagehide', this.onLeave);
    this.events.removeEventListener?.('beforeunload', this.onLeave);
    this.events.removeEventListener?.('storage', this.onStorage);
  }

  drop() {
    if (this.stopped) return;
    this.isOpen = false;
    clearInterval(this.dueTimer);
    this.connect();
  }

  raw(msg) {
    this.send(msg);
  }

  ping() {
    if (!this.open) return;
    const c = this.now();
    const s = Date.now();
    this.clock.sample(c, s, this.now());
  }

  send(msg) {
    if (!this.open || !msg || typeof msg !== 'object') return;
    if (!this.checkRevision()) return;
    if (msg.t === MSG.PING) {
      const s = Date.now();
      this.clock.sample(msg.c, s, this.now());
      this.emit({ t: MSG.PONG, c: msg.c, s });
      return;
    }
    if (msg.t === MSG.HELLO) {
      this.handleHello(msg);
      return;
    }
    if (msg.t === MSG.RESYNC) {
      if (this.pid) this.sendWelcome(undefined, true);
      return;
    }
    if (msg.t === MSG.ACT) {
      this.handleAct(msg);
      return;
    }
    if (msg.t === MSG.ACTS && Array.isArray(msg.list)) {
      for (const a of msg.list) this.handleAct(a);
      return;
    }
    // Presence / social frames are no-ops in solo mode
  }

  slotList() {
    const players = this.data.state.players || {};
    return ['p1'].map((pid) => {
      const p = players[pid];
      return {
        pid,
        claimed: Boolean(p),
        name: p ? p.name : null,
        color: p ? p.color : SLOT_COLORS[pid],
        online: this.pid === pid,
        avatar: p ? (p.avatar || null) : null,
      };
    });
  }

  handleHello(m) {
    if (m.proto !== PROTOCOL_VERSION) {
      this.emit({ t: MSG.DENY, code: ERR.PROTO });
      return;
    }
    this.cid = m.cid || 'solo-tab';

    // 1. Returning player with token
    if (m.token) {
      const pid = Object.keys(this.data.tokens).find((k) => this.data.tokens[k] === m.token)
        || (this.data.state.players?.p1 ? 'p1' : null);
      if (pid && this.data.state.players?.[pid]) {
        this.pid = pid;
        this.ensureClient(this.cid, pid);
        this.sendWelcome(undefined, true);
        return;
      }
      this.emit({ t: MSG.DENY, code: ERR.BAD_TOKEN });
      return;
    }

    // 2. Claiming a slot (or auto-resuming existing p1)
    if (m.claim) {
      const slot = PLAYER_SLOTS.includes(m.claim.slot) ? m.claim.slot : 'p1';
      if (!this.data.state.players?.[slot]) {
        const args = { pid: slot, name: m.claim.name || 'Petani' };
        if (m.claim.color) args.color = m.claim.color;
        const r = this.runSystem('_join', args);
        if (!r.ok) {
          this.emit({ t: MSG.DENY, code: r.code || ERR.BAD_HELLO });
          return;
        }
      }
      const token = this.data.tokens[slot] || randomToken();
      this.data.tokens[slot] = token;
      this.dirty = true;
      this.pid = slot;
      this.ensureClient(this.cid, slot);
      this.saveNow();
      this.sendWelcome(token, true);
      return;
    }

    // 3. No token and no claim yet -> if p1 already exists on this device, resume seamlessly; else show picker
    if (this.data.state.players?.p1) {
      const token = this.data.tokens.p1 || randomToken();
      this.data.tokens.p1 = token;
      this.dirty = true;
      this.pid = 'p1';
      this.ensureClient(this.cid, 'p1');
      this.saveNow();
      this.sendWelcome(token, true);
      return;
    }
    this.emit({ t: MSG.SLOTS, slots: this.slotList(), pass: false });
  }

  ensureClient(cid, pid) {
    if (!this.data.clients[cid] || this.data.clients[cid].pid !== pid) {
      this.data.clients[cid] = { pid, lastSeq: 0, seenAt: Date.now() };
      this.dirty = true;
    }
    return this.data.clients[cid];
  }

  sendWelcome(token, known = true) {
    this.runDue();
    const rec = this.ensureClient(this.cid, this.pid);
    const msg = {
      t: MSG.WELCOME,
      proto: PROTOCOL_VERSION,
      pid: this.pid,
      state: this.data.state,
      v: this.data.state.meta.version,
      serverNow: Date.now(),
      lastSeq: rec.lastSeq || 0,
      known,
      rejected: [],
      contentHash: CONTENT_HASH,
      rulesVersion: RULES_VERSION,
      peers: [],
      chat: [],
    };
    if (token) msg.token = token;
    if (this.dirty) this.saveSoon();
    this.emit(msg);
  }

  handleAct({ seq, type, args }) {
    if (!this.pid || !Number.isSafeInteger(seq) || seq < 1) return;
    const rec = this.ensureClient(this.cid, this.pid);
    if (seq <= rec.lastSeq) {
      this.emit({ t: MSG.ACK, seq, v: this.data.state.meta.version });
      return;
    }
    this.runDue();
    const now = Date.now();
    const ctx = makeCtx(this.data.state, {
      now,
      pid: this.pid,
      cid: this.cid,
      seq,
      ext: { online: [this.pid] },
      grace: SERVER_GRACE_MS,
    });
    const r = runAction(this.data.state, { type, args }, ctx);
    rec.lastSeq = seq;
    rec.seenAt = now;
    this.saveSoon();
    if (r.ok) {
      const v = this.data.state.meta.version + 1;
      this.data.state.meta.version = v;
      this.saveSoon();
      this.emit({ t: MSG.DELTA, v, by: this.pid, cid: this.cid, seq, now, ops: r.tx.ops, ev: r.tx.events });
      return;
    }
    this.emit({ t: MSG.REJ, seq, code: r.code || ERR.INTERNAL });
  }

  runSystem(type, args = {}) {
    if (!this.checkRevision()) return { ok: false, code: ERR.OFFLINE };
    const now = Date.now();
    const seq = this.data.state.meta.version + 1;
    const ctx = makeCtx(this.data.state, {
      now,
      pid: 'sys',
      cid: 'sys',
      seq,
      ext: this.pid ? { online: [this.pid] } : {},
      grace: SERVER_GRACE_MS,
    });
    const r = runAction(this.data.state, { type, args }, ctx);
    if (!r.ok) return { ok: false, code: r.code };
    const v = this.data.state.meta.version + 1;
    this.data.state.meta.version = v;
    this.saveSoon();
    if (this.pid) {
      this.emit({ t: MSG.DELTA, v, by: 'sys', cid: 'sys', seq, now, ops: r.tx.ops, ev: r.tx.events });
    }
    return { ok: true };
  }

  runDue() {
    if (this.runningDue || !this.checkRevision()) return;
    this.runningDue = true;
    try {
      const done = new Set();
      for (let pass = 0; pass < 6; pass++) {
        const now = Date.now();
        let list = [];
        try {
          list = dueSystemActions(this.data.state, now, this.pid ? { online: [this.pid] } : {}) || [];
        } catch {
          return;
        }
        list = list.filter((a) => a && typeof a.type === 'string' && !(this.stuck.get(a.type) > now));
        if (!list.length) return;
        let progressed = false;
        for (const a of list) {
          if (done.has(a.type)) {
            this.stuck.set(a.type, now + 60_000);
            continue;
          }
          const r = this.runSystem(a.type, a.args || {});
          if (r.ok) {
            done.add(a.type);
            progressed = true;
          } else {
            this.stuck.set(a.type, now + 60_000);
          }
        }
        if (!progressed) return;
      }
    } finally {
      this.runningDue = false;
    }
  }
}
