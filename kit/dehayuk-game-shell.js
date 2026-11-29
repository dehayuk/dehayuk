/* Dehayuk standalone imported-game shell. */
(() => {
  'use strict';

  window.DehayukGameShell = {
    mount({ id, title, badge, bestKey, bestLabel = 'Terbaik', controls = [], onRestart, onMuteToggle }) {
      if (document.getElementById('wg-hud-bar')) return null;
      const storageKey = bestKey || `dehayuk.${id}.best`;
      const getBest = () => {
        try { return localStorage.getItem(storageKey) || '0'; } catch { return '0'; }
      };
      const setBest = (value) => {
        try { localStorage.setItem(storageKey, String(value)); } catch {}
        const output = document.getElementById('wg-hud-best-val');
        if (output) output.textContent = String(value);
      };

      let muted = false;
      const bar = document.createElement('header');
      bar.id = 'wg-hud-bar';
      bar.className = 'wg-hud-bar';
      bar.innerHTML = `
        <div class="wg-hud-group">
          <a class="wg-pill" href="/" aria-label="Kembali ke Dehayuk">← Dehayuk</a>
          <span class="wg-pill is-brand"><span class="wg-dot"></span><span>${title}</span></span>
        </div>
        <div class="wg-hud-group">
          ${storageKey ? `<span class="wg-pill is-stat">🏆 ${bestLabel}: <b id="wg-hud-best-val">${getBest()}</b></span>` : ''}
          ${onMuteToggle ? '<button type="button" class="wg-pill is-icon" id="wg-mute-btn" aria-label="Aktifkan atau matikan suara">🔊</button>' : ''}
          ${onRestart ? '<button type="button" class="wg-pill is-icon" id="wg-restart-btn" aria-label="Mulai ulang">↻</button>' : ''}
          <button type="button" class="wg-pill is-icon" id="wg-fs-btn" aria-label="Layar penuh">⛶</button>
          ${controls.length ? '<button type="button" class="wg-pill is-icon" id="wg-help-btn" aria-label="Cara bermain">?</button>' : ''}
        </div>`;
      document.body.prepend(bar);

      if (controls.length) {
        const modal = document.createElement('div');
        modal.className = 'wg-help-modal';
        modal.hidden = true;
        modal.innerHTML = `<div class="wg-help-card"><span class="wg-eyebrow">${badge || 'DEHAYUK'}</span><h3>${title} — Cara Bermain</h3><ul>${controls.map((item) => `<li>${item}</li>`).join('')}</ul><button type="button" class="wg-btn-primary" id="wg-help-close">Mengerti</button></div>`;
        document.body.append(modal);
        document.getElementById('wg-help-btn')?.addEventListener('click', () => { modal.hidden = false; });
        document.getElementById('wg-help-close')?.addEventListener('click', () => { modal.hidden = true; });
        modal.addEventListener('click', (event) => { if (event.target === modal) modal.hidden = true; });
      }

      document.getElementById('wg-restart-btn')?.addEventListener('click', () => onRestart?.());
      document.getElementById('wg-mute-btn')?.addEventListener('click', (event) => {
        muted = !muted;
        event.currentTarget.textContent = muted ? '🔇' : '🔊';
        onMuteToggle?.(muted);
      });
      document.getElementById('wg-fs-btn')?.addEventListener('click', () => {
        if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
        else document.exitFullscreen?.().catch(() => {});
      });
      try { localStorage.setItem('dehayuk.terakhir-dimainkan', JSON.stringify({ id, title, ts: Date.now() })); } catch {}
      return { getBest, setBest };
    }
  };
})();
