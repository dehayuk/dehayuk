/* Dehayuk integration only. Never inject the retired garden UI or mutate farm rules/saves. */
(function () {
  'use strict';
  var KEY = 'dehayuk.taman-carita.solo.v1', dialog;
  document.documentElement.dataset.dhExperience = '3d';
  function download(text, name) {
    var url = URL.createObjectURL(new Blob([text], {type:'application/json'}));
    var a = document.createElement('a'); a.href = url; a.download = name; a.click();
    setTimeout(function(){URL.revokeObjectURL(url);}, 10000);
  }
  function show(state) {
    if (state.status !== 'blocked') return;
    if (!dialog) {
      var style = document.createElement('style');
      style.textContent = '.dh-save-dialog{box-sizing:border-box;width:min(440px,calc(100% - 32px));max-height:calc(100dvh - 32px);overflow:auto;border:2px solid #dfb24c;border-radius:20px;padding:24px;background:#fff8e8;color:#322b22;font:16px/1.5 system-ui;box-shadow:0 16px 80px #0008}.dh-save-dialog::backdrop{background:#07111be0}.dh-save-dialog h2{margin:0 0 12px;font-size:23px}.dh-save-dialog button,.dh-save-dialog a{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:10px 16px;margin:8px 8px 0 0;border:1px solid #927d49;border-radius:12px;background:#fff;color:#322b22;font:700 14px/1.3 system-ui;text-decoration:none}.dh-save-dialog button:focus-visible,.dh-save-dialog a:focus-visible{outline:3px solid #1865cb;outline-offset:3px}.dh-save-dialog button:first-of-type{background:#ffda6b}.dh-save-dialog small{display:block;margin-top:12px}';
      document.head.appendChild(style);
      dialog = document.createElement('dialog'); dialog.className = 'dh-save-dialog';
      dialog.setAttribute('aria-labelledby','dh-save-title'); dialog.setAttribute('aria-describedby','dh-save-message');
      dialog.innerHTML = '<h2 id="dh-save-title">Kebun dijeda untuk melindungi simpanan</h2><p id="dh-save-message"></p><button type="button" id="dh-save-reload">Coba muat ulang</button><button type="button" id="dh-save-backup">Unduh cadangan</button><a href="/">Ke Dehayuk</a><small>Simpanan tidak dihapus atau ditimpa otomatis.</small>';
      document.body.appendChild(dialog);
      dialog.addEventListener('cancel',function(e){e.preventDefault();});
      dialog.querySelector('#dh-save-reload').onclick = function(){ location.reload(); };
      dialog.querySelector('#dh-save-backup').onclick = function(){
        var raw = null, net = window.__hh && window.__hh.net;
        // Export current in-memory progress after a failed write; otherwise preserve the raw saved bytes.
        if (net && net.data && net.dirty) raw = JSON.stringify(net.data);
        else try {raw = localStorage.getItem(KEY);} catch(e) {}
        if (!raw) { dialog.querySelector('#dh-save-message').textContent = 'Belum ada data kebun yang dapat dicadangkan. Izinkan penyimpanan situs, lalu coba muat ulang.'; return; }
        download(raw,'taman-carita-cadangan-'+new Date().toISOString().slice(0,10)+'.json');
      };
    }
    var messages = {
      locked:'Kebun ini sedang dibuka pada tab lain. Tutup tab permainan yang lain, lalu coba muat ulang di sini.',
      conflict:'Simpanan berubah di tab atau versi lain. Permainan dihentikan agar kebun terbaru tidak tertimpa. Unduh cadangan perubahan di tab ini sebelum memuat ulang jika diperlukan.',
      'invalid-save':'Data simpanan tidak dapat dibaca dengan aman. Unduh cadangannya terlebih dahulu. Jangan hapus data situs; laporkan masalah ini agar simpanan dapat diperiksa.',
      'incompatible-save':'Simpanan memakai versi data yang berbeda. Data tetap dipertahankan. Unduh cadangan dan laporkan masalah ini sebelum melanjutkan.',
      'storage-unavailable':'Browser tidak mengizinkan penyimpanan kebun. Izinkan penyimpanan untuk situs ini dan muat ulang. Kemajuan yang belum tersimpan dapat diunduh sebagai cadangan.',
      'storage-full':'Ruang penyimpanan browser penuh. Unduh cadangan dahulu, kosongkan ruang tanpa menghapus data Dehayuk, lalu muat ulang.'
    };
    dialog.querySelector('#dh-save-message').textContent = messages[state.reason] || 'Penyimpanan kebun bermasalah. Unduh cadangan sebelum memuat ulang.';
    if (!dialog.open) dialog.showModal();
  }
  window.addEventListener('dehayuk:taman-save-status',function(e){show(e.detail || {});});
  // Support is reached through the game's existing Suggest an idea menu, not an overlay over its coin HUD.
})();
