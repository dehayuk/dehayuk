/* Dehayuk Biliar 8 Bola 3D — Authentic Miniclip Controls Bridge
 * Bridges the iconic 8-Ball Pool Pull-Back Cue Power Bar, Laptop Touchpad Double-Tap-Hold,
 * Mouse Right-Click Pull-to-Shoot, and Fine-Aim Wheel directly onto the real Three.js 3D physics engine!
 */
(() => {
  'use strict';

  function mountMiniclipControls() {
    if (document.getElementById('mc-cue-dock')) return;

    const cueHit = document.getElementById('cueHit');
    const cuePower = document.getElementById('cuePower');
    const powerContainer = document.getElementById('powerSliderContainer');
    const viewP1 = document.getElementById('viewP1');
    if (!cueHit || !cuePower || !viewP1) return;

    // 1. Live Contextual Status Pill (Bahasa Indonesia, crystal clear!)
    const statusPill = document.createElement('div');
    statusPill.id = 'mc-status-pill';
    statusPill.className = 'mc-status-pill';
    statusPill.innerHTML = `
      <span id="mc-status-text">🎱 Memuat meja 3D…</span>
      <button type="button" id="mc-place-btn" class="mc-place-quick-btn" hidden>✓ Pasang Bola &amp; Bidik</button>
    `;
    document.body.appendChild(statusPill);

    // 2. Signature Miniclip Vertical Pull-Back Cue Power Bar (Left side)
    const cueDock = document.createElement('div');
    cueDock.id = 'mc-cue-dock';
    cueDock.className = 'mc-cue-dock';
    cueDock.innerHTML = `
      <div class="mc-cue-pct" id="mc-cue-pct">0%</div>
      <div class="mc-cue-slot" id="mc-cue-slot" role="slider" aria-label="Tarik ke bawah lalu lepas untuk menembak" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
        <div class="mc-cue-fill" id="mc-cue-fill"></div>
        <div class="mc-cue-ticks"></div>
        <div class="mc-cue-stick" id="mc-cue-stick"></div>
      </div>
      <div class="mc-cue-label" id="mc-cue-label">TARIK ↓<br>TEMBAK</div>
    `;
    document.body.appendChild(cueDock);

    // 3. Signature Miniclip Fine-Aim Precision Wheel (Right side)
    const fineDock = document.createElement('div');
    fineDock.id = 'mc-fine-dock';
    fineDock.className = 'mc-fine-dock';
    fineDock.innerHTML = `
      <div class="mc-cue-label">BIDIK<br>HALUS</div>
      <div class="mc-fine-wheel" id="mc-fine-wheel" title="Geser atas/bawah untuk menggeser arah stik super halus">
        <div class="mc-fine-grooves" id="mc-fine-grooves"></div>
      </div>
    `;
    document.body.appendChild(fineDock);

    const statusText = document.getElementById('mc-status-text');
    const placeBtn = document.getElementById('mc-place-btn');
    const pctEl = document.getElementById('mc-cue-pct');
    const fillEl = document.getElementById('mc-cue-fill');
    const stickEl = document.getElementById('mc-cue-stick');
    const slotEl = document.getElementById('mc-cue-slot');
    const fineWheel = document.getElementById('mc-fine-wheel');
    const fineGrooves = document.getElementById('mc-fine-grooves');
    const recoveryNotice = document.getElementById('pool-webgl-recovery');

    document.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      if (recoveryNotice) recoveryNotice.hidden = false;
    }, { capture: true, once: true });

    let pulling = false;
    let pullStartY = 0;
    let currentPower = 0; // 0..1

    const isPlaceMode = () => /place/i.test(cueHit.textContent || '');
    const isHitReady = () => {
      if (isPlaceMode()) return false;
      if (cueHit.disabled) return false;
      if (powerContainer?.classList.contains('is-disabled')) return false;
      const overlay = document.getElementById('pool-launch-overlay');
      if (overlay && !overlay.hidden) return false;
      return true;
    };

    function setEnginePower(ratio) {
      const clamped = Math.max(0, Math.min(1, ratio));
      currentPower = clamped;
      const pct = Math.round(clamped * 100);
      pctEl.textContent = `${pct}%`;
      fillEl.style.height = `${pct}%`;
      const maxTravel = Math.max(80, slotEl.clientHeight - 44);
      stickEl.style.transform = `translateX(-50%) translateY(${Math.round(clamped * maxTravel)}px)`;
      slotEl.setAttribute('aria-valuenow', String(pct));

      // Sync live to native Three.js #cuePower slider (minimum 0.05 when active)
      if (clamped >= 0.04) {
        cuePower.value = clamped.toFixed(2);
        cuePower.dispatchEvent(new Event('input', { bubbles: true }));
      }
      if (pulling) {
        statusPill.classList.add('is-charging');
        statusText.textContent = clamped < 0.05
          ? '↩️ Lepas utk batal'
          : `⚡ POWER ${pct}% — Lepas utk TEMBAK`;
      }
    }

    function resetBarVisual() {
      currentPower = 0;
      pctEl.textContent = '0%';
      fillEl.style.height = '0%';
      stickEl.style.transform = 'translateX(-50%) translateY(0px)';
      slotEl.setAttribute('aria-valuenow', '0');
      cueDock.classList.remove('is-pulling');
      statusPill.classList.remove('is-charging');
    }

    function releaseAndShoot() {
      if (!pulling) return;
      pulling = false;
      const finalPower = currentPower;
      resetBarVisual();
      if (finalPower >= 0.05) {
        cuePower.value = finalPower.toFixed(2);
        cuePower.dispatchEvent(new Event('input', { bubbles: true }));
        cuePower.dispatchEvent(new Event('change', { bubbles: true }));
        // If still in PLACE BALL mode, confirm placement first, otherwise STRIKE immediately!
        cueHit.click();
      }
      refreshStatus();
    }

    async function confirmPlacement() {
      for (let attempt = 0; attempt < 4 && isPlaceMode(); attempt += 1) {
        if (!cueHit.disabled) cueHit.click();
        await new Promise((resolve) => setTimeout(resolve, 90));
      }
      refreshStatus();
      return !isPlaceMode();
    }

    // Quick Place Ball button on status pill
    placeBtn.addEventListener('click', async (e) => {
      e.stopPropagation();
      placeBtn.disabled = true;
      await confirmPlacement();
      placeBtn.disabled = false;
    });

    // A) Direct Pull-Back on the Left Miniclip Cue Power Bar (Mouse, Touchpad & HP Finger!)
    let slotPointerId = null;
    let slotPointerDown = false;
    let slotLastY = 0;
    slotEl.addEventListener('pointerdown', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      slotPointerId = e.pointerId;
      slotPointerDown = true;
      slotLastY = e.clientY;
      slotEl.setPointerCapture?.(e.pointerId);
      if (isPlaceMode()) {
        statusText.textContent = 'Menyiapkan bola… tahan lalu tarik ↓';
        const placed = await confirmPlacement();
        if (!placed || !slotPointerDown || slotPointerId !== e.pointerId) return;
      }
      if (!isHitReady()) return;
      pulling = true;
      pullStartY = slotLastY;
      cueDock.classList.add('is-pulling');
      // If user clicks partway down the slot, start smoothly from cursor position
      const rect = slotEl.getBoundingClientRect();
      const rel = (slotLastY - rect.top) / Math.max(1, rect.height - 20);
      setEnginePower(Math.max(0.06, Math.min(1, rel * 0.65)));
    });

    slotEl.addEventListener('pointermove', (e) => {
      if (e.pointerId !== slotPointerId) return;
      slotLastY = e.clientY;
      if (!pulling) return;
      e.preventDefault();
      e.stopPropagation();
      const rect = slotEl.getBoundingClientRect();
      const dy = e.clientY - pullStartY;
      // Either direct position in slot OR relative pull-down distance works naturally!
      const posRatio = (e.clientY - rect.top) / Math.max(1, rect.height - 16);
      const dragRatio = dy / 170;
      const power = dy < -12 ? Math.max(0, posRatio) : Math.max(posRatio, dragRatio);
      setEnginePower(power);
    });

    const endSlotPull = (e) => {
      if (e.pointerId !== slotPointerId) return;
      e.preventDefault();
      e.stopPropagation();
      slotPointerDown = false;
      slotPointerId = null;
      if (pulling) releaseAndShoot();
    };
    slotEl.addEventListener('pointerup', endSlotPull);
    slotEl.addEventListener('pointercancel', () => {
      pulling = false;
      slotPointerDown = false;
      slotPointerId = null;
      resetBarVisual();
      refreshStatus();
    });

    // B) Laptop Touchpad Double-Tap-Hold & Mouse Right-Click-Hold anywhere on 3D Table!
    let lastTableTapTime = 0;
    let lastTableTapX = 0;
    let lastTableTapY = 0;
    let tablePullPointerId = null;

    viewP1.addEventListener('contextmenu', (e) => {
      e.preventDefault();
    });

    viewP1.addEventListener('pointerdown', (e) => {
      if (!isHitReady()) return;
      const now = performance.now();
      const isRightClick = e.button === 2;
      const isDoubleTapHold =
        e.button === 0 &&
        now - lastTableTapTime < 340 &&
        Math.hypot(e.clientX - lastTableTapX, e.clientY - lastTableTapY) < 42;

      if (e.button === 0) {
        lastTableTapTime = now;
        lastTableTapX = e.clientX;
        lastTableTapY = e.clientY;
      }

      if (isRightClick || isDoubleTapHold) {
        e.preventDefault();
        e.stopPropagation();
        tablePullPointerId = e.pointerId;
        pulling = true;
        pullStartY = e.clientY;
        cueDock.classList.add('is-pulling');
        setEnginePower(0.08);
      }
    }, true);

    window.addEventListener('pointermove', (e) => {
      if (!pulling || e.pointerId !== tablePullPointerId) return;
      e.preventDefault();
      const dy = e.clientY - pullStartY;
      setEnginePower(Math.max(0, dy / 190));
    }, true);

    const endTablePull = (e) => {
      if (!pulling || e.pointerId !== tablePullPointerId) return;
      e.preventDefault();
      tablePullPointerId = null;
      releaseAndShoot();
    };
    window.addEventListener('pointerup', endTablePull, true);
    window.addEventListener('pointercancel', () => {
      if (tablePullPointerId !== null) {
        pulling = false;
        tablePullPointerId = null;
        resetBarVisual();
        refreshStatus();
      }
    }, true);

    // C) Fine-Aim Vertical Wheel on Right Side (micro-adjusts 3D aim angle millimeter-by-millimeter!)
    let finePointerId = null;
    let fineLastY = 0;
    let grooveOffset = 0;
    let fineAccum = 0;

    function nudgeAim(deltaSteps) {
      if (!deltaSteps) return;
      const code = deltaSteps > 0 ? 'ArrowRight' : 'ArrowLeft';
      const count = Math.min(4, Math.abs(deltaSteps));
      // Dispatch real Shift+Arrow key pulses directly to #viewP1 (native fine-aim in tailuge/billiards!)
      const shiftDown = new KeyboardEvent('keydown', { code: 'ShiftLeft', key: 'Shift', shiftKey: true, bubbles: true });
      viewP1.dispatchEvent(shiftDown);
      for (let i = 0; i < count; i++) {
        viewP1.dispatchEvent(new KeyboardEvent('keydown', { code, key: code, shiftKey: true, bubbles: true }));
        setTimeout(() => {
          viewP1.dispatchEvent(new KeyboardEvent('keyup', { code, key: code, shiftKey: true, bubbles: true }));
          if (i === count - 1) {
            viewP1.dispatchEvent(new KeyboardEvent('keyup', { code: 'ShiftLeft', key: 'Shift', shiftKey: false, bubbles: true }));
          }
        }, 18);
      }
    }

    fineWheel.addEventListener('pointerdown', (e) => {
      if (!isHitReady()) return;
      e.preventDefault();
      e.stopPropagation();
      finePointerId = e.pointerId;
      fineLastY = e.clientY;
      fineAccum = 0;
      fineWheel.setPointerCapture?.(e.pointerId);
    });
    fineWheel.addEventListener('pointermove', (e) => {
      if (e.pointerId !== finePointerId) return;
      e.preventDefault();
      e.stopPropagation();
      const dy = e.clientY - fineLastY;
      fineLastY = e.clientY;
      grooveOffset += dy;
      fineGrooves.style.backgroundPositionY = `${grooveOffset}px`;
      fineAccum += dy;
      if (Math.abs(fineAccum) >= 6) {
        const steps = Math.trunc(fineAccum / 6);
        fineAccum -= steps * 6;
        nudgeAim(steps);
      }
    });
    const endFine = (e) => {
      if (e.pointerId !== finePointerId) return;
      finePointerId = null;
    };
    fineWheel.addEventListener('pointerup', endFine);
    fineWheel.addEventListener('pointercancel', endFine);

    // D) Live Status Sync (every 250ms, lightweight DOM check)
    function refreshStatus() {
      const overlay = document.getElementById('pool-launch-overlay');
      const hidden = overlay && !overlay.hidden;
      statusPill.hidden = hidden;
      cueDock.hidden = hidden;
      fineDock.hidden = hidden;
      if (hidden || pulling) return;

      if (isPlaceMode()) {
        statusPill.classList.add('is-place');
        statusText.textContent = window.innerWidth <= 420 ? 'Tahan stik lalu tarik ↓' : 'Tahan stik kiri lalu tarik ke bawah';
        placeBtn.hidden = false;
        placeBtn.textContent = 'PASANG & BIDIK';
        cueDock.classList.remove('is-disabled');
        cueDock.classList.add('is-place');
        fineDock.style.opacity = '0.32';
      } else if (isHitReady()) {
        statusPill.classList.remove('is-place');
        statusText.textContent = window.innerWidth <= 480 ? '🎯 Tarik Stik Kiri ↓' : '🎯 Giliran Anda · Tarik Stik Kiri ↓';
        placeBtn.hidden = true;
        cueDock.classList.remove('is-disabled');
        cueDock.classList.remove('is-place');
        fineDock.style.opacity = '1';
      } else {
        statusPill.classList.remove('is-place');
        statusText.textContent = window.innerWidth <= 480 ? '🎱 Giliran AI…' : '🎱 Bola bergerak / Giliran AI…';
        placeBtn.hidden = true;
        cueDock.classList.remove('is-place');
        cueDock.classList.add('is-disabled');
        fineDock.style.opacity = '0.32';
      }
    }

    setInterval(refreshStatus, 250);
    refreshStatus();

    // Chromium desktop may update the scene without presenting its WebGL2 back buffer.
    // A final desktop-only presentation pass keeps the actual table visible; mobile keeps
    // the engine's native loop to avoid unnecessary battery/GPU work.
    if (window.matchMedia('(min-width: 700px)').matches) {
      const presentDesktopFrame = () => {
        const game = globalThis.container;
        const view = game?.view;
        const camera = view?.camera?.camera;
        if (view?.renderer && view?.scene && camera) {
          try { view.renderer.render(view.scene, camera); } catch {}
        }
        requestAnimationFrame(presentDesktopFrame);
      };
      requestAnimationFrame(presentDesktopFrame);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountMiniclipControls);
  } else {
    mountMiniclipControls();
  }
})();
