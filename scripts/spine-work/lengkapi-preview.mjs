/**
 * lengkapi-preview.mjs — suncupkan preview.html hasil skill:
 *   1. tampilkan player ke `window.__SPIN` (callback sukses skill tetap utuh),
 *   2. panel uji: kepala / mata / aksesori / animasi — memanggil API
 *      slot.setAttachment + animationState.setAnimation, SAMA dengan yang
 *      akan dipakai komponen `<SpineKarakter/>` di React.
 */
import { readFileSync, writeFileSync } from 'node:fs'

let html = readFileSync('scripts/spine-work/preview.html', 'utf8')

const tandai = 'success: function(player) {'
if (!html.includes(tandai)) throw new Error('callback success tidak ditemukan di preview.html')
if (html.includes('window.__SPIN')) throw new Error('preview sudah disuncupkan sebelumnya')
html = html.replace(tandai, tandai + '\n        window.__SPIN = player;')

const panel = `
<script>
(function () {
  var SERVER = null;
  function slotTampil(namaSlot, namaKekuatan) {
    var skel = SERVER.skeleton, data = skel.data;
    var slot = skel.findSlot(namaSlot);
    if (!slot) return;
    var kulit = data.defaultSkin || data.skins[0];
    var att = namaKekuatan ? kulit.getAttachment(slot.data.index, namaKekuatan) : null;
    slot.setAttachment(att || null);
  }
  function statusAwal() {
    /* sembunyikan semua varian, lalu tampilkan susunan default app:
       kepala-1 + mata-2 (senyum) + dorayaki (aksesoris-4) */
    ['kepala-2','kepala-3','mata-1','mata-2','mata-3',
     'aksesoris-1','aksesoris-2','aksesoris-3','aksesoris-4','aksesoris-5']
      .forEach(function (n) { slotTampil(n, null); });
    slotTampil('mata-2', 'mata-2');
    slotTampil('aksesoris-4', 'aksesoris-4');
  }
  function bangunPanel() {
    var grup = [
      { t: 'Kepala', daftar: ['kepala-1', 'kepala-2', 'kepala-3'], nop: false },
      { t: 'Mata',   daftar: ['mata-1', 'mata-2', 'mata-3'], nop: true },
      { t: 'Aksesori', daftar: ['aksesoris-1','aksesoris-2','aksesoris-3','aksesoris-4','aksesoris-5'], nop: true },
      { t: 'Anim',   daftar: ['idle', 'jump', 'wave'], nop: false },
    ];
    var panel = document.createElement('div');
    panel.style.cssText = 'position:fixed;bottom:12px;left:50%;transform:translateX(-50%);' +
      'display:flex;gap:16px;align-items:center;padding:10px 14px;border-radius:12px;' +
      'background:rgba(20,24,44,0.92);font:12px sans-serif;color:#dbe4ff;z-index:99;';
    grup.forEach(function (g) {
      var kotak = document.createElement('div');
      kotak.style.cssText = 'display:flex;gap:4px;align-items:center;';
      var label = document.createElement('span');
      label.textContent = g.t + ':';
      label.style.cssText = 'opacity:0.65;margin-right:2px;';
      kotak.appendChild(label);
      var tombolDipilih = null;
      function pilih(tombol, id) {
        if (g.t === 'Anim') SERVER.animationState.setAnimation(0, id, true);
        else if (g.t === 'Kepala') slotTampil(id, id);
        else slotTampil(id, id);
        if (tombolDipilih) { tombolDipilih.style.borderColor = '#46507d'; tombolDipilih.style.background = '#1c2340'; }
        tombol.style.borderColor = '#8ab4ff'; tombol.style.background = '#2a3560';
        tombolDipilih = tombol;
      }
      if (g.nop) {
        var b0 = document.createElement('button');
        b0.textContent = 'tanpa';
        b0.style.cssText = 'padding:3px 8px;border:1px solid #46507d;border-radius:6px;background:#1c2340;color:#dbe4ff;cursor:pointer;font-size:11px;';
        b0.onclick = function () { g.daftar.forEach(function (n) { slotTampil(n, null); }); pilih(b0, null); };
        kotak.appendChild(b0);
      }
      g.daftar.forEach(function (id) {
        var b = document.createElement('button');
        b.textContent = id.replace(/^(kepala|mata|aksesoris)-/, '$1 ');
        b.style.cssText = 'padding:3px 8px;border:1px solid #46507d;border-radius:6px;background:#1c2340;color:#dbe4ff;cursor:pointer;font-size:11px;';
        b.onclick = function () { pilih(b, id); };
        kotak.appendChild(b);
      });
      panel.appendChild(kotak);
    });
    document.body.appendChild(panel);
  }
  function mulai() {
    if (!window.__SPIN || !window.__SPIN.skeleton) { setTimeout(mulai, 120); return; }
    SERVER = window.__SPIN;
    statusAwal();
    bangunPanel();
    var s = document.getElementById('status');
    if (s) s.textContent = 'Player siap + panel uji terpasang (default: kepala-1, senyum, dorayaki)';
  }
  mulai();
})();
</script>
</body>`
html = html.replace('</body>', panel)
writeFileSync('scripts/spine-work/preview.html', html)
console.log('preview.html disuncupkan: window.__SPIN + panel uji (kepala/mata/aksesori/anim)')
