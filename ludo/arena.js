(() => {
  'use strict';

  const E = window.LudoArenaMesin;
  if (!E) throw new Error('Mesin Ludo Nusantara tidak ditemukan.');

  const kit = window.DehayukKit || null;
  const storage = kit?.store ? kit.store('ludo') : {
    get: (k, fb) => { try { const v = localStorage.getItem('dehayuk.ludo.' + k); return v == null ? fb : JSON.parse(v); } catch { return fb; } },
    set: (k, v) => { try { localStorage.setItem('dehayuk.ludo.' + k, JSON.stringify(v)); return true; } catch { return false; } },
    remove: (k) => { try { localStorage.removeItem('dehayuk.ludo.' + k); } catch {} }
  };

  const FACTIONS = [
    { name: 'Merah', light: '#ff526f', dark: '#b31231' },
    { name: 'Hijau', light: '#28ea80', dark: '#067d44' },
    { name: 'Biru', light: '#3ca5ff', dark: '#0b5bc2' },
    { name: 'Kuning', light: '#ffd043', dark: '#b87400' }
  ];

  const FINISH_PARK = [
    [[200, 190], [224, 190], [248, 190], [224, 206]],
    [[190, 202], [190, 224], [190, 248], [206, 224]],
    [[200, 260], [224, 260], [248, 260], [224, 244]],
    [[260, 202], [260, 224], [260, 248], [244, 224]]
  ];

  const $ = (id) => document.getElementById(id);

  function readState() {
    return storage.get('arenaV1', {}) || {};
  }
  function patchState(patch) {
    const next = { ...readState(), ...patch };
    storage.set('arenaV1', next);
    return next;
  }

  let store = readState();
  let config = {
    mode: store.config?.mode === 'local' ? 'local' : 'bot',
    players: store.config?.players === 4 ? 4 : 2,
    quick: typeof store.config?.quick === 'boolean' ? store.config.quick : true
  };
  let soundOn = kit?.settings ? kit.settings.get().suara !== false : store.soundOn !== false;
  if (kit?.settings?.onChange) {
    kit.settings.onChange((s) => {
      soundOn = s.suara !== false;
      syncSoundButtons();
    });
  }

  let state = null;
  let meta = null;
  let busy = false;
  let epoch = 0;
  let aiTimer = 0;
  let pickedEnemy = null;
  let lastFaces = [1, 1, 1, 1];

  function dailySeed() {
    const d = new Date();
    const n = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
    return ((n * 2654435761) >>> 0) || 1;
  }

  function fairDie() {
    if (meta?.seeded) return undefined; // Use deterministic seed from engine for Daily / Challenge
    if (window.crypto?.getRandomValues) {
      const buf = new Uint32Array(1);
      const limit = Math.floor(0x100000000 / 6) * 6;
      let x;
      do { window.crypto.getRandomValues(buf); x = buf[0]; } while (x >= limit);
      return 1 + (x % 6);
    }
    return 1 + Math.floor(Math.random() * 6);
  }

  let audioCtx = null;
  function tone(freq, dur = 0.06, type = 'triangle', vol = 0.08) {
    if (!soundOn) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(vol, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur);
    } catch {}
  }

  function finishCoord(p, id) {
    return FINISH_PARK[p][id].map((v) => v / 30 - 0.5);
  }

  function renderBoardSvg(prefix = 'arena') {
    const star = 'M0-9 2.8-3.1 9.3-2.7 4.5 1.7 5.8 8.2 0 4.8-5.8 8.2-4.5 1.7-9.3-2.7-2.8-3.1Z';
    const arrow = 'M-7-3H1V-7L8 0 1 7V3H-7Z';
    let s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 450 450" role="img" aria-label="Papan Ludo Nusantara Dehayuk"><defs>';
    FACTIONS.forEach((f, p) => {
      s += `<linearGradient id="${prefix}-b${p}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${f.light}"/><stop offset="100%" stop-color="${f.dark}"/></linearGradient>`;
    });
    s += `<linearGradient id="${prefix}-center" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff4b0"/><stop offset="45%" stop-color="#f4c152"/><stop offset="100%" stop-color="#a86318"/></linearGradient>`;
    s += `<filter id="${prefix}-shadow" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#000" flood-opacity=".42"/></filter>`;
    s += `<pattern id="${prefix}-grain" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M0 18 18 0M-6 6 6-6M12 24 24 12" stroke="#fff" stroke-opacity=".03" stroke-width="1"/></pattern>`;
    s += `</defs><rect width="450" height="450" rx="18" fill="#07130e"/><rect x="5" y="5" width="440" height="440" rx="15" fill="url(#${prefix}-grain)" stroke="#c89945" stroke-opacity=".52" stroke-width="2"/>`;

    for (let p = 0; p < 4; p++) {
      const x = p === 0 || p === 3 ? 0 : 270;
      const y = p < 2 ? 0 : 270;
      const f = FACTIONS[p];
      s += `<rect x="${x + 7}" y="${y + 7}" width="166" height="166" rx="18" fill="url(#${prefix}-b${p})" stroke="#ead9a5" stroke-opacity=".36" stroke-width="2" filter="url(#${prefix}-shadow)"/>`;
      s += `<rect x="${x + 27}" y="${y + 27}" width="126" height="126" rx="24" fill="#08120d" fill-opacity=".92" stroke="#fff3c4" stroke-opacity=".44" stroke-width="2"/>`;
      for (let k = 0; k < 4; k++) {
        const [r, c] = E.coord(p, -1, k);
        const cx = c * 30 + 15;
        const cy = r * 30 + 15;
        s += `<circle cx="${cx}" cy="${cy}" r="19.5" fill="#050b08" stroke="#f8edce" stroke-opacity=".64" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="15.5" fill="${f.dark}" fill-opacity=".48" stroke="${f.light}" stroke-width="1.5"/>`;
      }
    }

    const tile = (r, c, p = -1) => {
      const x = c * 30;
      const y = r * 30;
      const fill = p < 0 ? '#efe7cd' : `url(#${prefix}-b${p})`;
      const stroke = p < 0 ? '#8b7b5a' : 'rgba(255,255,255,.48)';
      return `<rect x="${x + 1.5}" y="${y + 1.5}" width="27" height="27" rx="5" fill="${fill}" stroke="${stroke}" stroke-width="1.2"/><path d="M${x + 5} ${y + 6}H${x + 24}" stroke="#fff" stroke-opacity=".2" stroke-linecap="round"/>`;
    };

    E.TRACK.forEach(([r, c], i) => {
      const p = E.START.indexOf(i);
      const cx = c * 30 + 15;
      const cy = r * 30 + 15;
      const isWarp = E.WARP && E.WARP.has(i);
      const isCtrl = E.CTRL && E.CTRL.has(i);
      if (isWarp) {
        const rot = i === 4 ? 0 : i === 17 ? 90 : i === 30 ? 180 : 270;
        s += `<rect x="${c * 30 + 1}" y="${r * 30 + 1}" width="28" height="28" rx="5" fill="#102521" stroke="#37f5c8" stroke-width="1.4"/>`;
        s += `<path d="M-7-4 -2 0 -7 4 M-1-4 4 0 -1 4" transform="translate(${cx} ${cy}) rotate(${rot})" fill="none" stroke="#37f5c8" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>`;
      } else if (isCtrl) {
        const revRot = i === 7 ? 90 : i === 20 ? 180 : i === 33 ? -90 : 0;
        s += `<rect x="${c * 30 + 1}" y="${r * 30 + 1}" width="28" height="28" rx="5" fill="#231228" stroke="#ff66c4" stroke-width="1.4"/>`;
        s += `<path d="M-7-4 -2 0 -7 4 M-1-4 4 0 -1 4" transform="translate(${cx} ${cy}) rotate(${revRot})" fill="none" stroke="#ff66c4" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>`;
      } else {
        s += tile(r, c, p);
        if (p >= 0) {
          s += `<circle cx="${cx}" cy="${cy}" r="11.5" fill="#17142d" stroke="#fff0a3" stroke-width="1.6"/>`;
          s += `<path d="${arrow}" transform="translate(${cx} ${cy}) rotate(${p * 90}) scale(.82)" fill="#ffffff"/>`;
          s += `<path d="M-3-2V2C-3 4-1 6 0 6c1 0 3-2 3-4v-4L0-4Z" transform="translate(${cx + 8} ${cy - 8}) scale(.72)" fill="#35cfff" stroke="#ffffff" stroke-width="1"/>`;
        } else if (E.SAFE.has(i)) {
          s += `<circle cx="${cx}" cy="${cy}" r="12.2" fill="#17142d" stroke="#fff0a3" stroke-width="2"/>`;
          s += `<circle cx="${cx}" cy="${cy}" r="9.8" fill="#5d4cc9" fill-opacity=".68"/>`;
          s += `<path d="${star}" transform="translate(${cx} ${cy}) scale(.92)" fill="#ffe16b" stroke="#3a2600" stroke-width=".8"/>`;
        }
      }
    });

    E.LANES.forEach((lane, p) => {
      lane.slice(0, 5).forEach(([r, c]) => {
        s += tile(r, c, p);
        s += `<path d="M-3-4 2 0-3 4" transform="translate(${c * 30 + 15} ${r * 30 + 15}) rotate(${p * 90})" stroke="#ffffff" fill="none" stroke-width="1.8" stroke-linecap="round" opacity=".88"/>`;
      });
    });

    const polys = [
      '180,180 225,225 180,270',
      '180,180 270,180 225,225',
      '270,180 270,270 225,225',
      '180,270 225,225 270,270'
    ];
    polys.forEach((pts, p) => {
      s += `<polygon points="${pts}" fill="url(#${prefix}-b${p})" stroke="#0a110c" stroke-width="1.5"/>`;
    });
    s += `<circle cx="225" cy="225" r="20" fill="#06100b" stroke="#f2bd45" stroke-width="2.4" filter="url(#${prefix}-shadow)"/>`;
    s += `<path d="${star}" transform="translate(225 225) scale(1.05)" fill="url(#${prefix}-center)"/>`;
    s += '</svg>';
    return s;
  }

  function renderTokenSvg(p, id) {
    const f = FACTIONS[p];
    return `<svg viewBox="0 0 48 56" aria-hidden="true">
      <defs>
        <radialGradient id="tk-${p}-${id}" cx="35%" cy="28%" r="70%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity=".95"/>
          <stop offset="28%" stop-color="${f.light}"/>
          <stop offset="100%" stop-color="${f.dark}"/>
        </radialGradient>
      </defs>
      <ellipse cx="24" cy="50" rx="18" ry="4.5" fill="#000" opacity=".36"/>
      <path d="M10 45C12 34 17 30 18 25h12c1 5 6 9 8 20-7 5-21 5-28 0Z" fill="url(#tk-${p}-${id})" stroke="#1c1108" stroke-width="2.2"/>
      <circle cx="24" cy="18" r="12.5" fill="url(#tk-${p}-${id})" stroke="#1c1108" stroke-width="2.2"/>
      <ellipse cx="20" cy="13" rx="5.5" ry="3" fill="#fff" opacity=".48" transform="rotate(-25 20 13)"/>
      <circle cx="24" cy="18" r="6.2" fill="#0b1024" fill-opacity=".34" stroke="#fff" stroke-opacity=".6"/>
      <text x="24" y="21.5" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="900" font-size="9.5" fill="#ffffff">${id + 1}</text>
    </svg>`;
  }

  function refreshStats() {
    const matches = Number(store.matches || 0);
    const wins = Number(store.wins || 0);
    const best = Number(store.best || 0);
    const rate = matches > 0 ? Math.round((wins / matches) * 100) : 0;
    if ($('stat-matches')) $('stat-matches').textContent = String(matches);
    if ($('stat-wins')) $('stat-wins').textContent = String(wins);
    if ($('stat-rate')) $('stat-rate').textContent = `${rate}%`;
    if ($('stat-best')) $('stat-best').textContent = String(best);
    if ($('wins-badge')) $('wins-badge').textContent = `♛ ${wins}`;
    const hasSaved = Boolean(store.savedRun && E.valid(store.savedRun.state));
    if ($('ludo-resume-btn')) $('ludo-resume-btn').hidden = !hasSaved;
  }

  function syncLobbyButtons() {
    document.querySelectorAll('#opt-mode button').forEach((b) => b.classList.toggle('on', b.dataset.mode === config.mode));
    document.querySelectorAll('#opt-players button').forEach((b) => b.classList.toggle('on', Number(b.dataset.players) === config.players));
    document.querySelectorAll('#opt-format button').forEach((b) => b.classList.toggle('on', (b.dataset.quick === 'true') === config.quick));
    $('ludo-lobby-hint').textContent = config.mode === 'bot'
      ? 'Dadu acak adil · AI cerdas menghitung tangkapan, bintang aman, dan portal warp.'
      : 'Main bergantian bersama teman & keluarga pada satu perangkat.';
  }

  function openModal(eyebrow, title, bodyHtml, buttons) {
    clearTimeout(aiTimer);
    $('ludo-modal-eyebrow').textContent = eyebrow;
    $('ludo-modal-title').textContent = title;
    $('ludo-modal-body').innerHTML = bodyHtml;
    const acts = $('ludo-modal-actions');
    const rAgain = $('rAgain');
    acts.innerHTML = '';
    rAgain.hidden = true;
    rAgain.onclick = null;

    buttons.forEach((btn) => {
      if (btn.useRAgain) {
        rAgain.hidden = false;
        rAgain.textContent = btn.label;
        rAgain.onclick = () => {
          $('ludo-modal').close();
          btn.onClick?.();
        };
        acts.appendChild(rAgain);
        return;
      }
      const el = document.createElement('button');
      el.type = 'button';
      el.className = btn.primary ? 'ludo-btn-gold' : 'ludo-btn-ghost';
      el.textContent = btn.label;
      el.onclick = () => {
        if (!btn.keepOpen) $('ludo-modal').close();
        btn.onClick?.(el);
        if (!btn.keepOpen && !btn.skipResume && !$('ludo-arena').hidden) scheduleNext();
      };
      acts.appendChild(el);
    });
    if (rAgain.hidden) $('ludo-modal').appendChild(rAgain);
    if (!$('ludo-modal').open) $('ludo-modal').showModal();
  }

  function showRules() {
    openModal('ATURAN MAIN', 'Cara Main Ludo Nusantara', `
      <p><b>Tujuan:</b> Ajak semua bidakmu mengelilingi papan dan masuk ke rumah tengah dengan angka dadu yang tepat.</p>
      <p><b>Angka 6 &amp; Batas 6 Lemparan:</b> Angka 6 membuka bidak dari markas sekaligus memberi lemparan tambahan (maksimal <b>6 kali lempar</b> dalam satu giliran).</p>
      <p><b>Portal Warp (»):</b> Mendarat di petak panah ganda biru toska langsung melompat <b>+13 petak</b> searah jarum jam dan mendapat bonus lempar.</p>
      <p><b>Kendali Balik («):</b> Mendarat di petak panah ganda merah muda memberi izin memindahkan 1 bidak lawan di lintasan (bukan di markas/rumah) + <b>bonus lempar</b>.</p>
      <p><b>Kotak Aman &amp; Perisai Kembar:</b> Petak bintang (★), petak keluar, dan petak berisi <b>2+ bidak sewarna</b> kebal dari tangkapan maupun Kendali Balik («).</p>
    `, [{ label: 'Mengerti', primary: true }]);
  }

  function shareChallenge() {
    const seed = state?.seed || ((Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0) || 1;
    const url = `https://dehayuk.online/ludo/?seed=${seed}&p=${config.players}&q=${config.quick ? 1 : 0}`;
    const text = `Yuk adu strategi di Ludo Nusantara Dehayuk dengan benih dadu yang sama! ${url}`;
    openModal('TANTANG TEMAN', 'Bagikan Tautan Tantangan', `
      <p>Pemain yang membuka tautan ini mendapat urutan dadu yang persis sama. Siapa yang bisa pulang lebih cepat?</p>
      <p style="word-break:break-all;padding:10px;border-radius:10px;background:rgba(13,15,28,.8);border:1px solid rgba(255,255,255,.1);color:#fff;font-size:12px">${url}</p>
    `, [
      {
        label: 'Salin Tautan',
        primary: true,
        keepOpen: true,
        onClick: (el) => {
          navigator.clipboard?.writeText(url).catch(() => {});
          el.textContent = '✓ Tersalin!';
          kit?.ui?.toast?.('Tautan tantangan disalin');
        }
      },
      {
        label: 'WhatsApp',
        skipResume: true,
        onClick: () => window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener')
      },
      { label: 'Mainkan Sekarang', skipResume: true, onClick: () => startNewMatch(true, { seed, seeded: true, label: 'Tantangan' }) }
    ]);
  }

  function showGameMenu() {
    const matches = Number(store.matches || 0);
    const wins = Number(store.wins || 0);
    const best = Number(store.best || 0);
    const rate = matches > 0 ? Math.round((wins / matches) * 100) : 0;
    const modeLine = state
      ? `${meta.mode === 'bot' ? 'Lawan Komputer' : 'Satu Perangkat'} · ${state.players.length} Pemain · ${state.quick ? 'Cepat' : 'Klasik'} · Lemparan #${state.rolls + 1}`
      : 'Permainan Dijeda';
    openModal('MENU MEJA', 'Permainan Dijeda', `
      <p style="margin:0">${modeLine}</p>
      <div class="ludo-menu-stats">
        <div><b>${matches}</b><small>MAIN</small></div>
        <div><b>${wins}</b><small>MENANG</small></div>
        <div><b>${rate}%</b><small>RASIO</small></div>
        <div><b>${best}</b><small>TERBAIK</small></div>
      </div>
    `, [
      { label: '▶ Lanjut Main', primary: true },
      { label: '⚙ Setelan', skipResume: true, onClick: () => kit?.ui?.openSettings?.() },
      { label: '↻ Mulai Ulang', skipResume: true, onClick: () => startNewMatch(true) },
      { label: '🏠 Menu Utama', skipResume: true, onClick: showLobby },
      { label: '← Beranda Dehayuk', skipResume: true, onClick: () => { window.location.href = '/'; } }
    ]);
  }

  function playerName(p) {
    if (meta?.mode === 'bot') return p === 0 ? 'Kamu' : `AI · ${FACTIONS[p].name}`;
    return FACTIONS[p].name;
  }

  function isBotTurn() {
    return Boolean(meta?.mode === 'bot' && state && state.turn !== 0);
  }

  function clearPreview() {
    $('ludo-route').innerHTML = '';
    $('ludo-target').hidden = true;
  }

  function showPreview(id) {
    if (!state || busy || isBotTurn() || state.phase !== 'choose') return;
    if (!E.legal(state).includes(id)) return;
    const pos = state.pawns[state.turn][id];
    const sim = E.move(state, id);
    const land = sim ? sim.last.land : (pos < 0 ? 0 : pos + state.die);
    const to = sim ? sim.last.to : land;
    const route = E.path(state.turn, pos, land, id);
    const [r, c] = E.coord(state.turn, to, id);
    const tgt = $('ludo-target');
    tgt.style.left = `${((c + 0.5) / 15) * 100}%`;
    tgt.style.top = `${((r + 0.5) / 15) * 100}%`;
    tgt.hidden = false;
    const pts = [E.coord(state.turn, pos, id), ...route].map(([rr, cc]) => `${(cc + 0.5) * 30},${(rr + 0.5) * 30}`);
    let svg = `<polyline class="ludo-route-line" points="${pts.join(' ')}"/>` +
      pts.slice(1, -1).map((pt) => {
        const [px, py] = pt.split(',');
        return `<circle class="ludo-route-dot" cx="${px}" cy="${py}" r="3.8"/>`;
      }).join('');
    if (sim?.last.warped) {
      const [lr, lc] = E.coord(state.turn, land, id);
      svg += `<line class="ludo-warp-line" x1="${(lc + 0.5) * 30}" y1="${(lr + 0.5) * 30}" x2="${(c + 0.5) * 30}" y2="${(r + 0.5) * 30}"/>`;
    }
    $('ludo-route').innerHTML = svg;
  }

  function saveRun() {
    if (!state || state.winner !== null) {
      store = patchState({ savedRun: null });
      return;
    }
    store = patchState({ savedRun: { state, meta } });
  }

  function renderArena() {
    if (!state) return;
    if (state.phase !== 'reposition') pickedEnemy = null;
    const actor = busy && state.last ? state.last.player : state.turn;
    const canHuman = !busy && !isBotTurn() && state.winner === null;
    const legal = state.phase === 'choose' ? E.legal(state) : [];
    const enemyOpts = state.phase === 'reposition' ? E.enemyTargets(state) : [];

    const tag = meta.label ? `${meta.label.toUpperCase()} · ` : '';
    $('arena-match-meta').textContent = `${tag}${meta.mode === 'bot' ? 'AI' : 'LOKAL'} · ${state.players.length}P · ${state.turnRolls || 0}/${E.MAX_ROLLS}`;

    for (let p = 0; p < 4; p++) {
      const seat = $(`seat-${p}`);
      const activeSeat = state.players.includes(p);
      seat.classList.toggle('vacant', !activeSeat);
      seat.classList.toggle('active', activeSeat && actor === p);

      const nameEl = seat.querySelector(`[data-seat-name="${p}"]`);
      const homeEl = seat.querySelector(`[data-seat-home="${p}"]`);
      const barEl = seat.querySelector(`[data-seat-bar="${p}"]`);
      const dieBtn = document.querySelector(`[data-seat-die="${p}"]`);
      const dieFace = dieBtn.querySelector('.ludo-die');
      dieBtn.classList.toggle('vacant', !activeSeat);

      if (!activeSeat) {
        nameEl.textContent = FACTIONS[p].name;
        homeEl.textContent = '—';
        barEl.style.width = '0%';
        dieBtn.disabled = true;
        dieFace.dataset.face = '1';
        continue;
      }

      const done = state.pawns[p].filter((v) => v === E.END).length;
      const pct = Math.round((state.pawns[p].reduce((sum, v) => sum + Math.max(0, v), 0) / (state.count * E.END)) * 100);
      nameEl.textContent = playerName(p);
      homeEl.textContent = `${done}/${state.count}`;
      barEl.style.width = `${pct}%`;
      barEl.style.background = FACTIONS[p].light;

      const isCurrent = state.turn === p;
      const canRollHere = canHuman && isCurrent && state.phase === 'roll';
      dieBtn.disabled = !canRollHere;
      dieFace.dataset.face = String(lastFaces[p] || 1);
    }

    const cornerGlow = $('ludo-corner-glow');
    if (state.winner === null) {
      cornerGlow.hidden = false;
      cornerGlow.dataset.corner = String(actor);
      cornerGlow.classList.toggle('clickable', canHuman && state.phase === 'roll');
    } else {
      cornerGlow.hidden = true;
    }

    const groups = new Map();
    for (const p of state.players) {
      state.pawns[p].forEach((pos, id) => {
        const coord = pos === E.END ? finishCoord(p, id) : E.coord(p, pos, id);
        const key = coord.join(',');
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push({ p, id, pos, coord });
      });
    }

    let piecesHtml = '';
    for (const grp of groups.values()) {
      grp.forEach((t, idx) => {
        const [r, c] = t.coord;
        const n = grp.length;
        const off = n === 1 ? [0, 0] : n === 2 ? [(idx - 0.5) * 0.34, 0] : [Math.cos((idx / n) * Math.PI * 2) * 0.2, Math.sin((idx / n) * Math.PI * 2) * 0.2];
        const selectable = canHuman && state.phase === 'choose' && state.turn === t.p && legal.includes(t.id);
        const enemyTarget = canHuman && state.phase === 'reposition' && enemyOpts.some((e) => e.player === t.p && e.id === t.id);
        const isPicked = enemyTarget && pickedEnemy && pickedEnemy.player === t.p && pickedEnemy.id === t.id;
        const shielded = t.pos >= 0 && t.pos <= 50 && grp.filter((x) => x.p === t.p).length >= 2;
        piecesHtml += `<button type="button" class="ludo-pawn ${t.pos === E.END ? 'finished' : ''} ${selectable ? 'selectable' : ''} ${enemyTarget ? 'enemy-target' : ''} ${isPicked ? 'enemy-picked' : ''} ${shielded ? 'shielded' : ''}" data-p="${t.p}" data-id="${t.id}" ${(selectable || enemyTarget) ? '' : 'disabled'} style="left:${((c + 0.5 + off[0]) / 15) * 100}%;top:${((r + 0.5 + off[1]) / 15) * 100}%;" aria-label="Bidak ${FACTIONS[t.p].name} ${t.id + 1}">${renderTokenSvg(t.p, t.id)}</button>`;
      });
    }
    $('ludo-pieces').innerHTML = piecesHtml;
    clearPreview();

    if (canHuman && state.phase === 'reposition' && pickedEnemy) {
      $('ludo-track-targets').innerHTML = E.TRACK.map(([r, c], idx) => {
        if (((idx - E.START[pickedEnemy.player] + 52) % 52) > 50) return '';
        return `<button type="button" class="ludo-track-target" data-track-idx="${idx}" style="left:${((c + 0.5) / 15) * 100}%;top:${((r + 0.5) / 15) * 100}%;" aria-label="Pindah lawan ke petak ${idx + 1}"></button>`;
      }).join('');
    } else {
      $('ludo-track-targets').innerHTML = '';
    }

    if (canHuman && state.phase === 'reposition') {
      $('arena-choices').innerHTML = pickedEnemy
        ? `<button type="button" class="ludo-choice-btn" data-cancel-enemy="1">↩ Ganti Target (${FACTIONS[pickedEnemy.player].name} #${pickedEnemy.id + 1})</button>`
        : enemyOpts.map((e) => `<button type="button" class="ludo-choice-btn" data-enemy-p="${e.player}" data-enemy-id="${e.id}">Pindah ${FACTIONS[e.player].name} #${e.id + 1}</button>`).join('');
    } else {
      $('arena-choices').innerHTML = canHuman && state.phase === 'choose' && legal.length > 1
        ? legal.map((id) => {
            const pos = state.pawns[state.turn][id];
            const to = pos < 0 ? 0 : pos + state.die;
            const sim = E.move(state, id);
            const tag = pos < 0 ? 'Keluar' : to === E.END ? 'Pulang!' : sim.last.warped && sim.last.captured.length ? 'Warp + Tangkap!' : sim.last.warped ? 'Warp +13!' : sim.last.control ? 'Kendali!' : sim.last.captured.length ? 'Tangkap!' : `+${state.die}`;
            return `<button type="button" class="ludo-choice-btn" data-choice-id="${id}">#${id + 1} · ${tag}</button>`;
          }).join('')
        : '';
    }
  }

  function scheduleNext() {
    clearTimeout(aiTimer);
    if (!state || busy || state.winner !== null || $('ludo-arena').hidden || $('ludo-modal').open) return;
    const legal = state.phase === 'choose' ? E.legal(state) : [];
    const ai = isBotTurn();
    if (!ai && !(state.phase === 'choose' && legal.length === 1)) return;
    const tok = epoch;
    aiTimer = setTimeout(() => {
      if (tok !== epoch || busy) return;
      if (state.phase === 'roll' && ai) rollDice(true);
      else if (state.phase === 'choose') moveToken(ai ? E.ai(state) : legal[0], true);
      else if (state.phase === 'reposition' && ai) {
        const rep = E.aiReposition(state);
        if (rep) repositionEnemy(rep.enemy, rep.id, rep.trackIdx, true);
      }
    }, ai ? (state.phase === 'roll' ? 520 : 360) : 220);
  }

  function repositionEnemy(enemy, enemyId, trackIdx, auto = false) {
    if (busy || !state || state.phase !== 'reposition') return;
    if (isBotTurn() && !auto) return;
    const next = E.reposition(state, enemy, enemyId, trackIdx);
    if (!next) return;
    pickedEnemy = null;
    state = next;
    tone(440, 0.08, 'sine', 0.07);
    setTimeout(() => tone(620, 0.1, 'triangle', 0.07), 60);
    saveRun();
    renderArena();
    $('arena-feedback').textContent = state.last.bonus
      ? `${playerName(state.last.player)} memindahkan ${FACTIONS[enemy].name} #${enemyId + 1} & dapat bonus lempar!`
      : `${playerName(state.last.player)} memindahkan ${FACTIONS[enemy].name} #${enemyId + 1}! Giliran: ${playerName(state.turn)}.`;
    scheduleNext();
  }

  async function rollDice(auto = false) {
    if (busy || !state || state.phase !== 'roll') return;
    if (isBotTurn() && !auto) return;
    const roller = state.turn;
    const next = E.roll(state, fairDie());
    if (!next) return;
    const tok = epoch;
    busy = true;
    state = next;
    lastFaces[roller] = state.die;
    const dieEl = document.querySelector(`[data-seat-die="${roller}"] .ludo-die`);
    if (dieEl) dieEl.classList.add('rolling');
    tone(420, 0.05, 'sine', 0.06);
    const spinTimer = dieEl ? setInterval(() => {
      dieEl.dataset.face = String(1 + Math.floor(Math.random() * 6));
    }, 70) : 0;
    await new Promise((r) => setTimeout(r, 280));
    clearInterval(spinTimer);
    if (tok !== epoch) return;
    if (dieEl) {
      dieEl.classList.remove('rolling');
      dieEl.dataset.face = String(state.die);
    }
    tone(580, 0.07, 'triangle', 0.08);
    busy = false;
    saveRun();
    renderArena();
    const p = state.last.player;
    $('arena-feedback').textContent = state.last.type === 'pass'
      ? `${playerName(p)} mendapat ${state.die} — belum ada langkah sah.`
      : state.die === 6
      ? `${playerName(p)} mendapat 6! Bonus lempar terbuka.`
      : `${playerName(p)} mendapat angka ${state.die}.`;
    scheduleNext();
  }

  async function moveToken(id, auto = false) {
    if (busy || !state || state.phase !== 'choose') return;
    if (isBotTurn() && !auto) return;
    const before = state;
    const next = E.move(state, id);
    if (!next) return;
    const tok = epoch;
    const p = before.turn;
    const land = next.last.land ?? next.pawns[p][id];
    const route = E.path(p, before.pawns[p][id], land, id);
    busy = true;
    state = next;
    clearPreview();
    document.querySelectorAll('[data-seat-die]').forEach((b) => { b.disabled = true; });
    $('arena-choices').innerHTML = '';

    const el = document.querySelector(`.ludo-pawn[data-p="${p}"][data-id="${id}"]`);
    for (let i = 0; i < route.length; i++) {
      if (tok !== epoch) return;
      const [r, c] = route[i];
      if (el) {
        el.style.left = `${((c + 0.5) / 15) * 100}%`;
        el.style.top = `${((r + 0.5) / 15) * 100}%`;
      }
      tone(500 + (i % 3) * 45, 0.035, 'triangle', 0.06);
      await new Promise((rWait) => setTimeout(rWait, 100));
    }
    if (tok !== epoch) return;

    const last = state.last;
    if (last.warped && el) {
      el.classList.add('warping-out');
      tone(340, 0.08, 'sine', 0.08);
      setTimeout(() => tone(680, 0.12, 'triangle', 0.08), 70);
      await new Promise((rWait) => setTimeout(rWait, 180));
      if (tok !== epoch) return;
      const [wr, wc] = E.coord(p, last.to, id);
      el.style.left = `${((wc + 0.5) / 15) * 100}%`;
      el.style.top = `${((wr + 0.5) / 15) * 100}%`;
      el.classList.remove('warping-out');
      el.classList.add('warping-in');
      await new Promise((rWait) => setTimeout(rWait, 180));
      if (tok !== epoch) return;
      el.classList.remove('warping-in');
    }

    if (last.control && state.phase === 'reposition') {
      tone(660, 0.12, 'triangle', 0.08);
      $('arena-feedback').textContent = isBotTurn()
        ? `${playerName(p)} aktifkan Kendali Balik («) — memindahkan bidak!`
        : 'Kendali Balik («)! Ketuk bidak lawan yang berkilau untuk dipindahkan.';
    } else if (last.warped && last.captured.length) {
      tone(220, 0.14, 'sawtooth', 0.09);
      $('arena-feedback').textContent = `${playerName(p)} melompat Warp +13 & menangkap ${last.captured.length} bidak! Bonus lempar!`;
    } else if (last.warped) {
      $('arena-feedback').textContent = `${playerName(p)} masuk Portal Warp (+13) & dapat bonus lempar!`;
    } else if (last.captured.length) {
      tone(220, 0.14, 'sawtooth', 0.09);
      $('arena-feedback').textContent = `${playerName(p)} menangkap ${last.captured.length} bidak & dapat bonus lempar!`;
    } else if (last.finished) {
      tone(740, 0.14, 'triangle', 0.09);
      $('arena-feedback').textContent = `${playerName(p)} memulangkan bidak #${id + 1} ke rumah!`;
    } else if (last.bonus) {
      $('arena-feedback').textContent = `Bonus lempar untuk ${playerName(p)}!`;
    } else {
      $('arena-feedback').textContent = state.turn !== p && state.last?.die === 6
        ? `Batas 6 lemparan tercapai! Giliran: ${playerName(state.turn)}.`
        : `Giliran: ${playerName(state.turn)}.`;
    }

    busy = false;
    saveRun();
    renderArena();
    if (state.winner !== null) finishMatch();
    else scheduleNext();
  }

  function finishMatch() {
    clearTimeout(aiTimer);
    const won = meta.mode === 'local' ? true : state.winner === 0;
    const score = E.score(state, meta.mode === 'local' ? state.winner : 0);
    const prevMatches = Number(store.matches || 0) + 1;
    const prevWins = Number(store.wins || 0) + (won ? 1 : 0);
    const prevBest = Math.max(Number(store.best || 0), won ? score : 0);
    store = patchState({ matches: prevMatches, wins: prevWins, best: prevBest, savedRun: null });
    refreshStats();

    if (won) {
      tone(523, 0.12, 'triangle', 0.09);
      setTimeout(() => tone(659, 0.12, 'triangle', 0.09), 90);
      setTimeout(() => tone(784, 0.18, 'triangle', 0.1), 180);
      for (let i = 0; i < 28; i++) {
        const c = document.createElement('i');
        c.className = 'ludo-confetti-piece';
        c.style.background = FACTIONS[i % 4].light;
        c.style.setProperty('--tx', `${(Math.random() - 0.5) * 320}px`);
        c.style.setProperty('--ty', `${(Math.random() - 0.35) * 300}px`);
        $('ludo-confetti').appendChild(c);
        setTimeout(() => c.remove(), 1450);
      }
    }

    const title = meta.mode === 'local'
      ? `${FACTIONS[state.winner].name} Menang!`
      : won
      ? 'Selamat! Kamu Juara Papan!'
      : 'Komputer Menang Babak Ini';

    openModal('PERTANDINGAN SELESAI', title, `
      <div class="ludo-result-grid">
        <div><b>${score}</b><small>SKOR</small></div>
        <div><b>${state.rolls}</b><small>LEMPARAN</small></div>
        <div><b>${state.taken[state.winner]}</b><small>TANGKAPAN</small></div>
      </div>
      <p style="margin:0">${won ? 'Langkah brilian! Main lagi untuk mencetak skor lebih tinggi.' : 'Atur ulang strategi dan tantang papan kembali.'}</p>
    `, [
      { label: 'Main lagi', useRAgain: true, onClick: () => startNewMatch(true) },
      { label: 'Menu Utama', onClick: showLobby }
    ]);
  }

  function startNewMatch(fresh = true, opts = {}) {
    epoch++;
    clearTimeout(aiTimer);
    busy = false;
    lastFaces = [1, 1, 1, 1];
    if (!fresh && store.savedRun && E.valid(store.savedRun.state)) {
      state = store.savedRun.state;
      meta = store.savedRun.meta;
    } else {
      const seed = opts.seed || ((Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0) || 1;
      const players = opts.players || config.players;
      const quick = typeof opts.quick === 'boolean' ? opts.quick : config.quick;
      state = E.create(players, quick, seed);
      meta = { ...config, players, quick, seeded: Boolean(opts.seeded), label: opts.label || '' };
      saveRun();
    }
    document.querySelector('.ludo-shell').classList.add('in-arena');
    $('ludo-lobby').hidden = true;
    $('ludo-arena').hidden = false;
    $('arena-feedback').textContent = 'Giliranmu — ketuk dadu!';
    window.scrollTo(0, 0);
    renderArena();
    scheduleNext();
  }

  function showLobby() {
    epoch++;
    clearTimeout(aiTimer);
    busy = false;
    lastFaces = [1, 1, 1, 1];
    document.querySelector('.ludo-shell').classList.remove('in-arena');
    $('ludo-arena').hidden = true;
    $('ludo-lobby').hidden = false;
    window.scrollTo(0, 0);
    refreshStats();
  }

  function syncSoundButtons() {
    if ($('arena-sound-btn')) {
      $('arena-sound-btn').setAttribute('aria-pressed', String(soundOn));
      $('arena-sound-btn').textContent = soundOn ? '🔊' : '🔇';
    }
  }

  function toggleSound() {
    soundOn = !soundOn;
    if (kit?.settings?.set) kit.settings.set({ suara: soundOn });
    store = patchState({ soundOn });
    syncSoundButtons();
  }

  // Init board SVGs
  $('ludo-preview-board').innerHTML = renderBoardSvg('preview');
  $('ludo-board').innerHTML = renderBoardSvg('arena');
  syncLobbyButtons();
  refreshStats();
  syncSoundButtons();

  if ($('arena-sound-btn')) $('arena-sound-btn').onclick = toggleSound;

  document.querySelectorAll('#opt-mode button').forEach((b) => {
    b.onclick = () => { config.mode = b.dataset.mode; store = patchState({ config }); syncLobbyButtons(); };
  });
  document.querySelectorAll('#opt-players button').forEach((b) => {
    b.onclick = () => { config.players = Number(b.dataset.players); store = patchState({ config }); syncLobbyButtons(); };
  });
  document.querySelectorAll('#opt-format button').forEach((b) => {
    b.onclick = () => { config.quick = b.dataset.quick === 'true'; store = patchState({ config }); syncLobbyButtons(); };
  });

  $('ludo-start-btn').onclick = () => startNewMatch(true);
  $('ludo-resume-btn').onclick = () => startNewMatch(false);
  $('ludo-daily-btn').onclick = () => startNewMatch(true, { seed: dailySeed(), seeded: true, label: 'Harian' });
  $('ludo-challenge-btn').onclick = shareChallenge;
  $('ludo-rules-btn').onclick = showRules;
  $('arena-rules-btn').onclick = showRules;
  $('arena-menu-btn').onclick = showGameMenu;
  $('ludo-modal-close').onclick = () => {
    $('ludo-modal').close();
    if (!$('ludo-arena').hidden) scheduleNext();
  };

  document.querySelectorAll('[data-seat-die]').forEach((btn) => {
    btn.onclick = () => {
      if (state && Number(btn.dataset.seatDie) === state.turn) rollDice(false);
    };
  });
  $('ludo-corner-glow').onclick = () => rollDice(false);

  $('ludo-pieces').addEventListener('click', (e) => {
    const sel = e.target.closest('.ludo-pawn.selectable');
    if (sel) { moveToken(Number(sel.dataset.id), false); return; }
    const enm = e.target.closest('.ludo-pawn.enemy-target');
    if (enm) {
      pickedEnemy = { player: Number(enm.dataset.p), id: Number(enm.dataset.id) };
      $('arena-feedback').textContent = `Ketuk petak bercahaya untuk memindahkan ${FACTIONS[pickedEnemy.player].name} #${pickedEnemy.id + 1}!`;
      renderArena();
    }
  });
  $('ludo-track-targets').addEventListener('click', (e) => {
    const sq = e.target.closest('[data-track-idx]');
    if (sq && pickedEnemy) repositionEnemy(pickedEnemy.player, pickedEnemy.id, Number(sq.dataset.trackIdx), false);
  });
  $('ludo-pieces').addEventListener('pointerover', (e) => {
    const btn = e.target.closest('.ludo-pawn.selectable');
    if (btn) showPreview(Number(btn.dataset.id));
  });
  $('ludo-pieces').addEventListener('pointerleave', clearPreview);

  $('arena-choices').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-choice-id]');
    if (btn) { moveToken(Number(btn.dataset.choiceId), false); return; }
    const eBtn = e.target.closest('[data-enemy-p]');
    if (eBtn) {
      pickedEnemy = { player: Number(eBtn.dataset.enemyP), id: Number(eBtn.dataset.enemyId) };
      $('arena-feedback').textContent = `Ketuk petak bercahaya untuk memindahkan ${FACTIONS[pickedEnemy.player].name} #${pickedEnemy.id + 1}!`;
      renderArena();
      return;
    }
    if (e.target.closest('[data-cancel-enemy]')) {
      pickedEnemy = null;
      $('arena-feedback').textContent = 'Kendali Balik («)! Ketuk bidak lawan yang berkilau untuk dipindahkan.';
      renderArena();
    }
  });
  $('arena-choices').addEventListener('pointerover', (e) => {
    const btn = e.target.closest('[data-choice-id]');
    if (btn) showPreview(Number(btn.dataset.choiceId));
  });
  $('arena-choices').addEventListener('pointerleave', clearPreview);

  document.addEventListener('keydown', (e) => {
    if ($('ludo-arena').hidden || $('ludo-modal').open || busy || isBotTurn()) return;
    if (e.code === 'Escape') {
      e.preventDefault();
      showGameMenu();
    } else if (e.code === 'Space' && state?.phase === 'roll') {
      e.preventDefault();
      rollDice(false);
    } else if (/^[1-4]$/.test(e.key) && state?.phase === 'choose') {
      const id = Number(e.key) - 1;
      if (E.legal(state).includes(id)) {
        e.preventDefault();
        moveToken(id, false);
      }
    }
  });

  // Auto-launch seeded challenge link (?seed=...)
  const params = new URLSearchParams(window.location.search);
  if (params.get('uji') === '1') {
    const pre = document.createElement('pre');
    pre.id = 'uji';
    try {
      const n = E.test();
      if (!document.querySelector('#ludo-board svg')) throw new Error('Papan SVG tidak terpasang');
      if (document.querySelectorAll('[data-seat-die]').length !== 4) throw new Error('4 dadu sudut tidak lengkap');
      if (!$('rAgain')) throw new Error('Tombol rAgain tidak ditemukan');
      pre.textContent = `UJI LULUS\nMesin Ludo Nusantara: ${n} pemeriksaan lolos\nPapan 15x15 SVG + 4 dadu sudut + kontrol Dehayuk siap`;
    } catch (err) {
      pre.textContent = `UJI GAGAL\n${err.message}`;
    }
    document.body.appendChild(pre);
  } else if (params.has('seed')) {
    const seed = Number(params.get('seed')) >>> 0;
    const p = Number(params.get('p')) === 4 ? 4 : 2;
    const q = params.get('q') !== '0';
    if (seed > 0) startNewMatch(true, { seed, players: p, quick: q, seeded: true, label: 'Tantangan' });
  }
})();
