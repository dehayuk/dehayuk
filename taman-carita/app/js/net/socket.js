// In-Browser Authoritative Solo Engine for Dehayuk.online (Cloudflare Pages Free / 100% Static).
// Implements the exact Socket wire contract (MSG.HELLO, MSG.SLOTS, MSG.WELCOME, MSG.ACT, MSG.ACTS,
// MSG.DELTA, MSG.REJ, MSG.ACK, MSG.PING/PONG, MSG.RESYNC) using the official shared/rules engine
// with automatic localStorage persistence — zero Node.js/WebSocket server required.
import { MSG, ERR, LIMITS, PROTOCOL_VERSION } from '../../../shared/net/protocol.js';
import { createFarm } from '../../../shared/rules/state.js';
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

const SAVE_KEY = 'dehayuk.taman-carita.solo.v1';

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

function loadOrCreateEngineData() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.state && parsed.state.farm && parsed.state.meta) {
        return {
          state: parsed.state,
          tokens: parsed.tokens && typeof parsed.tokens === 'object' ? parsed.tokens : {},
          clients: parsed.clients && typeof parsed.clients === 'object' ? parsed.clients : {},
        };
      }
    }
  } catch {
    // Corrupt or blocked storage: start fresh
  }
  const now = Date.now();
  const seed = Math.floor(Math.random() * 0x7fffffff) || 133742;
  const state = createFarm(seed, now, detectTz());
  return { state, tokens: {}, clients: {} };
}

export class Socket {
  constructor({ url, clock, onMessage, onStatus = () => {}, onOpen = () => {}, now = () => performance.now() }) {
    Object.assign(this, { url, clock, onMessage, onStatus, onOpen, now });
    this.status = 'connecting';
    this.stopped = false;
    this.isOpen = false;
    this.pid = null;
    this.cid = null;
    this.dueTimer = null;
    this.saveTimer = null;
    this.runningDue = false;
    this.stuck = new Map();
    this.data = loadOrCreateEngineData();

    globalThis.addEventListener?.('pagehide', () => this.saveNow());
    globalThis.addEventListener?.('beforeunload', () => this.saveNow());
  }

  get open() {
    return this.isOpen && !this.stopped;
  }

  setStatus(s) {
    if (this.status === s) return;
    this.status = s;
    this.onStatus(s);
  }

  saveSoon() {
    if (this.saveTimer) return;
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      this.saveNow();
    }, 300);
  }

  saveNow() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.data));
    } catch {
      // Storage full or private mode
    }
  }

  emit(msg) {
    if (this.stopped) return;
    // Clone state on welcome so client store and engine do not share mutable references
    const payload = msg.t === MSG.WELCOME ? JSON.parse(JSON.stringify(msg)) : msg;
    queueMicrotask(() => {
      if (!this.stopped) this.onMessage(payload);
    });
  }

  connect() {
    if (this.stopped) return;
    this.setStatus('connecting');
    setTimeout(() => {
      if (this.stopped) return;
      this.isOpen = true;
      this.setStatus('open');
      this.clock.reset();
      this.onOpen();
      clearInterval(this.dueTimer);
      this.dueTimer = setInterval(() => {
        if (this.pid) this.runDue();
      }, 1500);
    }, 10);
  }

  stop() {
    this.stopped = true;
    this.isOpen = false;
    clearInterval(this.dueTimer);
    clearTimeout(this.saveTimer);
    this.saveNow();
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
    if (this.runningDue) return;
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
