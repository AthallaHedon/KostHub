/* KostHub — front-end (vanilla JS, SPA ringan). Halaman pemilik & CRM ada di dashboard.js */
(() => {
'use strict';
const KAMPUS = ['UNPAM Viktor', 'UNPAM Witana', 'UNPAM Pusat'];
const TIPE = ['Putra', 'Putri', 'Campur'];
const FAS = ['AC', 'Kamar Mandi Dalam', 'WiFi', 'Kasur', 'Lemari', 'Meja Belajar', 'Parkir Motor', 'Parkir Mobil', 'Dapur Bersama', 'Bebas 24 jam', 'CCTV', 'Air Galon Gratis', 'Water Heater', 'TV', 'Laundry', 'Kulkas Bersama', 'Jemuran', 'Listrik Termasuk'];
const KAMPUS_INFO = {
  'UNPAM Viktor': 'Jl. Puspitek, Buaran, Pamulang',
  'UNPAM Witana': 'Jl. Witana Harja No.18b, Pamulang Barat',
  'UNPAM Pusat': 'Jl. Suryakencana No.1, Pamulang Barat',
};
const KAMPUS_POS = { 'UNPAM Viktor': [-6.3460957, 106.6915144], 'UNPAM Witana': [-6.3456155, 106.7301062], 'UNPAM Pusat': [-6.3441676, 106.7371554] };
const PERIODE = { harian: 'Harian', mingguan: 'Mingguan', bulanan: 'Bulanan', tigabulan: '3 Bulanan', enambulan: '6 Bulanan', tahunan: 'Tahunan' };
const PERIODE_MAX = { harian: 30, mingguan: 4, bulanan: 12, tigabulan: 4, enambulan: 2, tahunan: 3 };
const ICONS = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  wifi: '<path d="M5 12.55a11 11 0 0 1 14 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><path d="M12 20h.01"/>',
  bed: '<path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  checkc: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  building: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/>',
  key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3"/>',
  user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
  msg: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>',
  arr: '<path d="M5 12h14M12 5l7 7-7 7"/>',
  back: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
  prev: '<path d="m15 18-6-6 6-6"/>', next: '<path d="m9 18 6-6-6-6"/>',
  wind: '<path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2"/><path d="M9.6 4.6A2 2 0 1 1 11 8H2"/><path d="M12.6 19.4A2 2 0 1 0 14 16H2"/>',
  drop: '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',
  tv: '<rect x="2" y="7" width="20" height="15" rx="2"/><path d="m17 2-5 5-5-5"/>',
  clip: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  mega: '<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
  wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  gal: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
  dot: '<circle cx="12" cy="12" r="3"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
  chart: '<path d="M3 3v18h18"/><path d="M7 15v3M12 9v9M17 5v13"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>',
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  down: '<path d="M12 5v14M5 12l7 7 7-7"/>',
  heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  map: '<polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><path d="M9 3v15M15 6v15"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  cmp: '<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
  bolt: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  ext: '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
};
const FICON = { AC: 'wind', 'Kamar Mandi Dalam': 'drop', WiFi: 'wifi', Kasur: 'bed', 'Meja Belajar': 'clip', 'Bebas 24 jam': 'clock', CCTV: 'shield', TV: 'tv', 'Water Heater': 'drop', 'Air Galon Gratis': 'drop', 'Dapur Bersama': 'building', Laundry: 'drop', 'Listrik Termasuk': 'bolt' };
const ic = (n, s = 16) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ICONS.dot}</svg>`;

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rp = n => 'Rp ' + Number(n).toLocaleString('id-ID');
const tgl = s => new Date(s).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
const jam = s => new Date(s).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const jarak = m => m < 1000 ? `${m} m` : `${(m / 1000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} km`;
const jarakLong = m => m < 1000 ? `${m} m (${Math.max(1, Math.round(m / 80))} mnt jalan kaki)` : `${jarak(m)} (${Math.round(m / 250)} mnt berkendara)`;
const tambahBulan = (d, n) => { const x = new Date(d); x.setMonth(x.getMonth() + n); return x.toISOString().slice(0, 10); };
const debounce = (f, t = 300) => { let h; return (...a) => { clearTimeout(h); h = setTimeout(() => f(...a), t); }; };

async function api(p, o = {}) {
  const r = await fetch('/api' + p, { method: o.method || 'GET', headers: o.body ? { 'Content-Type': 'application/json' } : {}, body: o.body ? JSON.stringify(o.body) : undefined, credentials: 'same-origin' });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(d.error || 'Terjadi kesalahan, coba lagi'), { status: r.status });
  return d;
}
function toast(msg, err) { const t = document.createElement('div'); t.className = 'toast' + (err ? ' e' : ''); t.textContent = msg; $('#toasts').append(t); setTimeout(() => t.remove(), 3200); }
function modal(html, mount) {
  const o = document.createElement('div'); o.className = 'ov'; o.innerHTML = `<div class="md" role="dialog" aria-modal="true">${html}</div>`;
  const close = () => { o.remove(); document.removeEventListener('keydown', k); };
  const k = e => e.key === 'Escape' && close();
  o.addEventListener('mousedown', e => e.target === o && close()); document.addEventListener('keydown', k);
  document.body.append(o); $$('[data-close]', o).forEach(b => b.onclick = close); mount && mount(o, close); return close;
}

// ---------- Gambar ilustrasi (pengganti foto; ganti dengan URL foto di "foto" bila ada) ----------
const PAL = [['#cfe0f5', '#e9e2d6', '#ff7a3d', '#3b4a63'], ['#f6d9c6', '#f3efe9', '#8a5a3c', '#2f3a4d'], ['#d6ecdc', '#f4f4f0', '#3d8a63', '#27343b'], ['#dcd6f3', '#efeff5', '#6b5bd6', '#2a2e4a'], ['#f8e0e4', '#f6efee', '#d65b7a', '#3a2a33'], ['#d9ecf2', '#eef2f3', '#1f9bb5', '#243945']];
const ARTC = {};
function art(seed, i) {
  const key = seed + i; if (ARTC[key]) return ARTC[key];
  let h = 0; for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const [sky, wall, ac, dk] = PAL[h % PAL.length]; let s = '';
  if (i === 0) {
    let w = ''; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) w += `<rect x="${145 + c * 30}" y="${104 + r * 40}" width="20" height="26" fill="${sky}" stroke="${dk}" stroke-width="2"/>`;
    let w2 = ''; for (let r = 0; r < 3; r++) w2 += `<rect x="${232 + (r % 2) * 40}" y="${78 + r * 48}" width="34" height="26" fill="#fff" opacity=".55"/>`;
    s = `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset="1" stop-color="#fff"/></linearGradient></defs><rect width="400" height="300" fill="url(#g)"/><rect y="244" width="400" height="56" fill="#c7ccd6"/><rect x="40" y="94" width="210" height="150" fill="${wall}"/><rect x="40" y="94" width="76" height="150" fill="${ac}" opacity=".9"/><rect x="215" y="58" width="130" height="186" fill="${dk}"/>${w}${w2}<rect x="64" y="190" width="34" height="54" fill="${dk}"/><rect x="40" y="86" width="210" height="8" fill="${dk}"/>`;
  } else if (i === 1) {
    s = `<rect width="400" height="300" fill="${wall}"/><rect y="214" width="400" height="86" fill="#d9c4a6"/><rect x="250" y="34" width="116" height="118" fill="${sky}" stroke="#fff" stroke-width="6"/><path d="M308 34v118M250 93h116" stroke="#fff" stroke-width="4"/><rect x="36" y="150" width="200" height="14" rx="3" fill="${ac}"/><rect x="48" y="164" width="8" height="64" fill="${dk}"/><rect x="216" y="164" width="8" height="64" fill="${dk}"/><rect x="90" y="124" width="70" height="26" rx="3" fill="${dk}"/><rect x="82" y="148" width="86" height="4" fill="#9aa3b8"/><circle cx="270" cy="190" r="22" fill="${ac}" opacity=".85"/><rect x="262" y="206" width="16" height="40" fill="${dk}"/><path d="M196 150l16-44" stroke="${dk}" stroke-width="4"/><circle cx="214" cy="104" r="12" fill="#ffd36b"/>`;
  } else if (i === 2) {
    s = `<rect width="400" height="300" fill="${wall}"/><rect y="226" width="400" height="74" fill="#cdb694"/><rect x="40" y="86" width="22" height="150" rx="4" fill="${dk}"/><rect x="56" y="150" width="290" height="82" rx="8" fill="#fff"/><rect x="56" y="176" width="290" height="56" rx="8" fill="${ac}"/><rect x="72" y="140" width="64" height="26" rx="12" fill="#f3f4f8" stroke="#dfe2ea"/><rect x="146" y="140" width="64" height="26" rx="12" fill="#f3f4f8" stroke="#dfe2ea"/><rect x="300" y="170" width="70" height="60" fill="${dk}"/><rect x="316" y="126" width="38" height="44" rx="6" fill="#ffd36b"/><rect x="190" y="40" width="100" height="70" fill="${sky}" stroke="${dk}" stroke-width="5"/>`;
  } else if (i === 3) {
    s = `<defs><radialGradient id="r"><stop stop-color="#ffcf7a" stop-opacity=".95"/><stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/></radialGradient></defs><rect width="400" height="300" fill="#14172b"/><circle cx="300" cy="120" r="140" fill="url(#r)"/><rect y="230" width="400" height="70" fill="#1d2140"/><rect x="40" y="170" width="250" height="64" rx="8" fill="${ac}" opacity=".75"/><rect x="40" y="140" width="40" height="94" rx="6" fill="${dk}"/><rect x="296" y="156" width="56" height="80" fill="#0d1020"/><circle cx="324" cy="130" r="14" fill="#ffd36b"/>`;
  } else {
    s = `<rect width="400" height="300" fill="${wall}"/><rect y="236" width="400" height="64" fill="#e3e6ec"/><rect x="40" y="40" width="120" height="150" rx="60" fill="${sky}" stroke="#fff" stroke-width="6"/><rect x="200" y="150" width="160" height="12" fill="${dk}"/><circle cx="240" cy="132" r="18" fill="${ac}"/><circle cx="270" cy="124" r="24" fill="${ac}" opacity=".8"/><rect x="226" y="162" width="60" height="46" rx="6" fill="#fff" stroke="#d6d9e2"/><rect x="310" y="190" width="40" height="46" fill="${dk}" opacity=".9"/>`;
  }
  return ARTC[key] = 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">${s}</svg>`);
}
const SLOTS = [['depan', 'Tampilan depan'], ['kamar', 'Kamar'], ['kamar-mandi', 'Kamar mandi'], ['fasilitas', 'Fasilitas'], ['lingkungan', 'Lingkungan']];
const photos = k => SLOTS.map(([s], i) => (k.fotos && k.fotos[s]) || art(k.id, [0, 2, 4, 1, 3][i]));
const photoMeta = k => SLOTS.map(([s, l]) => ({ slot: s, label: l, asli: !!(k.fotos && k.fotos[s]) }));

// ---------- State, router, chrome ----------
const S = { me: null, unread: 0, badge: {}, timers: [], routes: [] };
const KH = window.KH = { S, $, $$, esc, rp, tgl, jam, jarak, ic, api, toast, modal, art, photos, debounce, tambahBulan, KAMPUS, TIPE, FAS, go, gate, card, refreshMe };
function go(p) { history.pushState({}, '', p); route(); }
document.addEventListener('click', e => {
  const a = e.target.closest('a[data-link]'); if (!a || e.metaKey || e.ctrlKey || a.target) return;
  e.preventDefault(); go(a.getAttribute('href'));
});
addEventListener('popstate', route);
const logo = () => `<img class="logo-img" src="/img/logo-horizontal.png" alt="KostHub" width="145" height="28">`;
const bd = n => n ? `<b class="dot-badge">${n}</b>` : '';
function nav(L) {
  const me = S.me, B = S.badge || {};
  if (!me) return L('/kost', 'Cari Kost') + L('/riwayat-sewa', 'Riwayat Sewa') + L('/kelola', 'Kelola Kost');
  if (me.peran === 'pemilik') return L('/kelola', 'Dashboard', bd(B.kelola)) + L('/penghuni', 'Penghuni', bd(B.penghuni)) + L('/laporan', 'Laporan') + L('/pesan', 'Pesan', bd(S.unread));
  return L('/kost', 'Cari Kost') + L('/riwayat-sewa', 'Riwayat Sewa', bd(B.riwayat)) + L('/pesan', 'Pesan', bd(S.unread));
}
function header() {
  const p = location.pathname, L = (h, t, extra = '') => `<a data-link href="${h}" class="${p === h || (h !== '/' && p.startsWith(h + '/')) ? 'on' : ''}">${t}${extra}</a>`;
  const nf = S.me ? (S.me.favorit || []).length : 0;
  return `<header class="nav"><div class="wrap nav-in"><a data-link href="/" class="logo" aria-label="KostHub beranda">${logo()}</a>
  <nav class="links">${nav(L)}</nav>
  <div class="nav-r">${S.me ? `${S.me.peran === 'pemilik' ? '' : `<a data-link href="/favorit" class="ib ${p === '/favorit' ? 'on' : ''}" title="Kost favorit" aria-label="Kost favorit">${ic('heart', 18)}${nf ? `<b class="dot-badge">${nf}</b>` : ''}</a>`}<button class="ib bell" id="bell" aria-label="Notifikasi" title="Notifikasi">${ic('bell', 18)}${S.badge && S.badge.notif ? `<b class="dot-badge">${S.badge.notif}</b>` : ''}</button><span class="role-tag ${S.me.peran}">${S.me.peran === 'pemilik' ? 'Pemilik' : 'Pencari'}</span><a data-link href="/profil" class="who">${esc(S.me.nama.split(' ')[0])}${S.me.peran === 'pemilik' || S.me.profilLengkap ? '' : '<i class="warn-dot" title="Lengkapi profil"></i>'}</a><button class="btn ghost sm" id="logout">Keluar</button>` : `<a data-link href="/masuk" class="tl">Masuk</a><a data-link href="/daftar" class="btn pri sm">Daftar Gratis</a>`}</div></div></header>`;
}
const footer = () => `<footer class="foot"><div class="wrap"><div class="foot-g"><div><a data-link href="/" class="logo">${logo()}</a><p>Platform cari dan sewa kost eksklusif untuk mahasiswa di sekitar kampus UNPAM Pamulang — transparan, terkurasi, dan tanpa biaya agen.</p></div>
<div><h4>Jelajahi</h4><ul><li><a data-link href="/kost">Cari Kost</a></li><li><a data-link href="/riwayat-sewa">Riwayat Sewa</a></li><li><a data-link href="/kelola">Kelola Kost</a></li><li><a data-link href="/bantuan">Bantuan & FAQ</a></li></ul></div>
<div><h4>Kampus UNPAM</h4><ul>${KAMPUS.map(k => `<li><a data-link href="/kost?kampus=${encodeURIComponent(k)}">${k}</a></li>`).join('')}</ul></div></div>
<div class="cp">© 2026 KostHub — Demo project platform kost area UNPAM, Pamulang, Tangerang Selatan. Nama & lokasi kost mengacu ke Google Maps; harga, fasilitas, ulasan, dan foto adalah <b>data contoh</b>.</div></div></footer>`;
function bnav() {
  const p = location.pathname, me = S.me, B = S.badge || {}, I = (h, ico, t, n) => `<a data-link href="${h}" class="${p === h || (h !== '/' && p.startsWith(h + '/')) ? 'on' : ''}">${ic(ico, 20)}<span>${t}</span>${n ? `<b class="dot-badge">${n}</b>` : ''}</a>`;
  const items = !me ? I('/kost', 'search', 'Cari') + I('/riwayat-sewa', 'cal', 'Riwayat') + I('/kelola', 'building', 'Kelola') + I('/masuk', 'user', 'Masuk')
    : me.peran === 'pemilik' ? I('/kelola', 'home', 'Dashboard', B.kelola) + I('/penghuni', 'users', 'Penghuni', B.penghuni) + I('/laporan', 'chart', 'Laporan') + I('/pesan', 'msg', 'Pesan', S.unread) + I('/profil', 'user', 'Akun')
    : I('/kost', 'search', 'Cari') + I('/riwayat-sewa', 'cal', 'Riwayat', B.riwayat) + I('/pesan', 'msg', 'Pesan', S.unread) + I('/favorit', 'heart', 'Favorit') + I('/profil', 'user', 'Akun');
  return `<nav class="bnav" id="bnav" aria-label="Menu utama">${items}</nav>`;
}
function chrome() {
  $('#app').innerHTML = header() + '<main id="main"></main>' + footer() + bnav();
  const lo = $('#logout'); if (lo) lo.onclick = async () => { await api('/keluar', { method: 'POST', body: {} }); S.me = null; S.unread = 0; S.badge = {}; toast('Anda sudah keluar'); go('/'); };
}
function refreshHeader() { const h = $('header.nav'); if (!h) return; h.outerHTML = header(); const bn = $('#bnav'); if (bn) bn.outerHTML = bnav(); const lo = $('#logout'); if (lo) lo.onclick = async () => { await api('/keluar', { method: 'POST', body: {} }); S.me = null; S.unread = 0; S.badge = {}; toast('Anda sudah keluar'); go('/'); }; }
async function refreshMe() { try { const d = await api('/saya'); S.me = d.user; S.unread = d.belumDibaca; S.badge = d.badge || {}; } catch { } refreshHeader(); }
function gate(icon, judul, teks, btns) {
  return `<section class="wrap"><div class="gate"><i>${ic(icon, 24)}</i><h2>${judul}</h2><p>${teks}</p><div class="row">${btns}</div></div></section>`;
}
const here = () => encodeURIComponent(location.pathname + location.search);

async function route() {
  S.timers.forEach(clearInterval); S.timers = []; const dk = $('#dock'); if (dk) dk.remove();
  if (!$('#main')) chrome(); else { refreshHeader(); }
  const p = location.pathname, main = $('#main');
  const r = S.routes.find(x => x[0].test(p));
  scrollTo(0, 0);
  try {
    const res = r ? await r[1](...(p.match(r[0]) || []).slice(1).map(decodeURIComponent)) : { html: `<section class="wrap page"><div class="empty"><h3>Halaman tidak ditemukan</h3><p>Alamat yang Anda tuju tidak ada.</p><p><a class="btn pri" data-link href="/" style="margin-top:12px">Kembali ke beranda</a></p></div></section>` };
    main.innerHTML = res.html; if (res.title) document.title = 'KostHub — ' + res.title; res.mount && res.mount();
  } catch (e) {
    main.innerHTML = `<section class="wrap page"><div class="empty"><h3>Gagal memuat halaman</h3><p>${esc(e.message)}</p></div></section>`;
  }
  refreshHeader(); renderCmp();
}

// ---------- Kartu kost ----------
function stars(v, n) { return `<span class="stars" title="${v} dari 5">${ic('star', 13)}<b>${v ? v.toFixed(1) : '–'}</b>${n != null ? `<small>(${n})</small>` : ''}</span>`; }
function badgeHtml(k, kecil) {
  const M = { 'Terverifikasi': ['checkc', 'bg-v'], 'Kost Pilihan': ['star', 'bg-p'], 'Respons Cepat': ['clock', 'bg-r'] };
  return (k.badges || []).map(b => `<span class="bg ${M[b][1]}">${ic(M[b][0], 11)}${kecil && b === 'Terverifikasi' ? '' : ' ' + b}</span>`).join('');
}
function card(k) {
  const fav = S.me && (S.me.favorit || []).includes(k.id), cmp = cmpList().some(x => x.id === k.id);
  return `<article class="kcard"><div class="kimg"><a data-link href="/kost/${k.id}" tabindex="-1"><img loading="lazy" src="${photos(k)[0]}" alt="${esc(k.nama)}"></a><span class="tb t-${k.tipe.toLowerCase()}">${k.tipe}</span><span class="sb ${k.sisa <= 2 ? 'low' : ''}">${k.sisa > 0 ? `Sisa ${k.sisa} kamar` : 'Penuh'}</span>
  ${S.me && S.me.peran === 'pemilik' ? '' : `<button class="heart ${fav ? 'on' : ''}" data-fav="${k.id}" aria-label="Simpan ke favorit" aria-pressed="${!!fav}">${ic('heart', 17)}</button>`}</div>
  <div class="kbody"><div class="bgs">${badgeHtml(k)}</div><h3><a data-link href="/kost/${k.id}">${esc(k.nama)}</a></h3>
  <p class="kmeta">${stars(k.ratingAvg, k.ratingN)} · ${ic('pin', 13)} ${esc(k.kampus)} · ${jarak(k.jarakM)}</p>
  <div class="chips">${k.fasilitas.slice(0, 3).map(f => `<span>${esc(f)}</span>`).join('')}${k.fasilitas.length > 3 ? `<span>+${k.fasilitas.length - 3}</span>` : ''}</div>
  <div class="kfoot"><div class="price">${rp(k.harga)}<small>/bulan</small></div><label class="cmpl ${cmp ? 'on' : ''}"><input type="checkbox" data-cmp="${k.id}" data-nama="${esc(k.nama)}" ${cmp ? 'checked' : ''}> Bandingkan</label></div></div></article>`;
}

// ---------- Beranda ----------
S.routes.push([/^\/$/, async () => {
  const { kost } = await api('/kost?urut=rating');
    // Slide hero: foto asli tiap kost (foto depan lebih dulu), maksimal 10; jika belum ada foto asli, pakai ilustrasi
  const real = kost.flatMap(k => photoMeta(k).map((m, i) => ({ k, m, src: photos(k)[i] })).filter(x => x.m.asli)).sort((a, b) => (a.m.slot === 'depan' ? 0 : 1) - (b.m.slot === 'depan' ? 0 : 1));
  const slides = (real.length ? real : [{ k: kost[0], m: { label: 'Tampilan depan' }, src: photos(kost[0] || { id: 'x' })[0] }]).slice(0, 10);
  const html = `<section class="hero"><div class="wrap hero-in"><div>
  <span class="pill">${ic('shield', 14)} Kost terverifikasi sekitar UNPAM Pamulang</span>
  <h1>Cari kost dekat kampus, <em>tanpa ribet.</em></h1>
  <p class="lead">Temukan kost putra, putri, dan campur di sekitar UNPAM Viktor, Witana, dan Pusat. Ajukan sewa langsung ke pemilik — tanpa agen, tanpa biaya tambahan.</p>
  <form class="search" id="hs"><label><small>Cari nama atau jalan</small><input name="q" placeholder="Mis. Surya Kencana"></label>
  <label><small>Kampus</small><select name="kampus"><option value="">Semua kampus</option>${KAMPUS.map(k => `<option>${k}</option>`).join('')}</select></label>
  <label><small>Anggaran maks / bulan</small><select name="max"><option value="">Berapa saja</option><option value="1000000">≤ Rp 1 juta</option><option value="1500000">≤ Rp 1,5 juta</option><option value="2000000">≤ Rp 2 juta</option></select></label>
  <button class="btn pri">${ic('search')} Cari Kost</button></form>
  <div class="quick"><span>Pilihan cepat:</span><a data-link href="/kost?tipe=Putra">Putra</a><a data-link href="/kost?tipe=Putri">Putri</a><a data-link href="/kost?tipe=Campur">Campur</a><a data-link href="/kost?max=1000000">≤ Rp 1 juta</a><a data-link href="/kost?fas=AC">Ber-AC</a><a data-link href="/kost?urut=terdekat">Terdekat</a></div>
  <div class="stats"><div><b>${kost.length}+</b><span>Kost terverifikasi</span></div><div><b>3</b><span>Kampus UNPAM</span></div><div><b>0%</b><span>Biaya agen</span></div></div></div>
  <div class="hero-art" id="hslider" aria-roledescription="carousel" aria-label="Foto kost pilihan"><div class="slides">${slides.map((x, i) => `<a data-link href="/kost/${x.k.id}" class="slide ${i === 0 ? 'on' : ''}" ${i ? 'tabindex="-1"' : ''}><img src="${x.src}" alt="${esc(x.k.nama)} — ${esc(x.m.label)}"><span class="scap"><b>${esc(x.k.nama)}</b><small>${esc(x.k.kampus)} · ${jarak(x.k.jarakM)} dari kampus · ${rp(x.k.harga)}/bulan</small></span></a>`).join('')}</div>${slides.length > 1 ? `<div class="sdots">${slides.map((_, i) => `<button type="button" class="${i === 0 ? 'on' : ''}" aria-label="Foto ${i + 1}"></button>`).join('')}</div>` : ''}</div></div></section>
  <section class="sec"><div class="wrap"><div class="sec-h"><div><h2>Kost Pilihan di Sektor UNPAM</h2><p class="sub">Kost terbaru dari pemilik terverifikasi.</p></div><a data-link class="more" href="/kost">Lihat semua</a></div><div class="grid3">${kost.slice(0, 6).map(card).join('')}</div></div></section>
  <section class="sec" style="padding-top:8px"><div class="wrap"><div class="sec-h"><div><h2>Pilih Wilayah Kampus Anda</h2><p class="sub">Mulai dari kampus tempat Anda kuliah.</p></div></div><div class="grid3">
  ${KAMPUS.map(k => { const l = kost.filter(x => x.kampus === k); return `<a data-link href="/kost?kampus=${encodeURIComponent(k)}" class="campus"><i>${ic('building', 22)}</i><h3>${k}</h3><p>${KAMPUS_INFO[k]}</p><div class="chips"><span>${l.length} kost</span>${l.length ? `<span>Mulai ${rp(Math.min(...l.map(x => x.harga)))}</span>` : ''}</div><span class="more">Lihat kost</span></a>`; }).join('')}</div></div></section>
  <section class="sec" style="padding-top:8px"><div class="wrap"><div class="sec-h"><div><h2>Tiga Langkah Menuju Kamar Baru</h2></div></div><div class="steps">
  <div class="step"><i>${ic('search', 20)}</i><h3>Cari & bandingkan</h3><p>Saring berdasarkan kampus, tipe, fasilitas, dan harga. Lihat galeri dan aturan kost sebelum memutuskan.</p></div>
  <div class="step"><i>${ic('send', 20)}</i><h3>Ajukan sewa</h3><p>Isi tanggal masuk dan durasi, lalu kirim pengajuan langsung ke pemilik. Statusnya terlacak di Riwayat Sewa.</p></div>
  <div class="step"><i>${ic('msg', 20)}</i><h3>Tinggal & terhubung</h3><p>Setelah disetujui, Anda bisa chat pemilik, melaporkan kerusakan, dan menerima pengumuman kost.</p></div></div></div></section>
  <section class="sec" style="padding-top:8px"><div class="wrap"><div class="cta"><div><h3>Punya kost di sektor UNPAM?</h3><p>Pasang listing gratis, kelola ketersediaan kamar, dan setujui pengajuan dalam satu dashboard.</p></div>${S.me && S.me.peran === 'pemilik' ? `<a data-link class="btn pri" href="/kelola">${ic('building')} Buka Dashboard</a>` : S.me ? '' : `<a data-link class="btn pri" href="/daftar?peran=pemilik">${ic('building')} Daftar sebagai Pemilik</a>`}</div></div></section>`;
  return { html, title: 'Cari Kost Dekat Kampus UNPAM Pamulang', mount() {
        // Slide otomatis — ganti DETIK untuk mengatur kecepatan
    const DETIK = 4, sl = $$('#hslider .slide'), dots = $$('#hslider .sdots button'); let cur = 0, tm = null;
    const show = n => { cur = (n + sl.length) % sl.length; sl.forEach((x, i) => x.classList.toggle('on', i === cur)); dots.forEach((x, i) => x.classList.toggle('on', i === cur)); };
    const stop = () => { clearInterval(tm); tm = null; };
    const play = () => { stop(); if (sl.length > 1 && !matchMedia('(prefers-reduced-motion: reduce)').matches) { tm = setInterval(() => show(cur + 1), DETIK * 1000); S.timers.push(tm); } };
    dots.forEach((d, i) => d.onclick = () => { show(i); play(); });
    const hs = $('#hslider'); if (hs) { hs.onmouseenter = stop; hs.onmouseleave = play; hs.onfocusin = stop; hs.onfocusout = play; } play();
    $('#hs').onsubmit = e => { e.preventDefault(); const p = new URLSearchParams(); new FormData(e.target).forEach((v, k) => v && p.set(k, v)); go('/kost' + (p.toString() ? '?' + p : '')); };
  } };
}]);

// ---------- Masuk & Daftar ----------
const authL = (h, extra) => `<div class="auth-l"><a data-link href="/" class="logo">${logo()}</a>${h}${extra}</div>`;
S.routes.push([/^\/masuk$/, async () => {
  const next = new URLSearchParams(location.search).get('next') || '/';
  const html = `<div class="auth">${authL(`<h2>Kost impian dekat UNPAM, <em>selangkah lagi.</em></h2>`, `<ul><li>${ic('checkc')} Cari kost, chat pemilik, dan jadwalkan survei</li><li>${ic('checkc')} Ajukan sewa dan bayar langsung dari akun Anda</li><li>${ic('checkc')} Pemilik: kelola penghuni dan tagihan dalam satu dashboard</li></ul>`)}
  <div class="auth-r"><form class="box" id="f"><h2>Masuk ke KostHub</h2><p class="sub">Carikan kamar kost terbaik untuk semester ini.</p><div id="e"></div>
  <label class="fld">Email<input class="inp" name="email" type="email" required autocomplete="username" placeholder="nama@email.com"></label>
  <label class="fld">Kata sandi<input class="inp" name="password" type="password" required autocomplete="current-password" placeholder="Kata sandi Anda"></label>
  <button class="btn pri block">${ic('key', 15)} Masuk</button><p class="alt">Belum punya akun? <a data-link href="/daftar${next !== '/' ? '?next=' + encodeURIComponent(next) : ''}">Daftar gratis</a></p>
  <div class="demo" id="demo">Akun demo — pemilik: <code>pemilik@kosthub.id</code> · pencari: <code>pencari@kosthub.id</code> · sandi: <code>demo1234</code><br>(klik untuk isi otomatis akun pencari)</div></form></div></div>`;
  return { html, title: 'Masuk', mount() {
    $('#demo').onclick = () => { $('[name=email]').value = 'pencari@kosthub.id'; $('[name=password]').value = 'demo1234'; };
    $('#f').onsubmit = async e => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target));
      try { const d = await api('/masuk', { method: 'POST', body: f }); S.me = d.user; S.unread = d.belumDibaca; S.badge = d.badge || {}; toast(`Selamat datang, ${d.user.nama.split(' ')[0]}!`); go(next.startsWith('/') && next !== '/' ? next : (d.user.peran === 'pemilik' ? '/kelola' : '/')); }
      catch (er) { $('#e').innerHTML = `<div class="err">${esc(er.message)}</div>`; } };
  } };
}]);
S.routes.push([/^\/daftar$/, async () => {
  const qp = new URLSearchParams(location.search), next = qp.get('next') || ''; let peran = qp.get('peran') === 'pemilik' ? 'pemilik' : 'pencari';
  const html = `<div class="auth">${authL(`<h2>Pilih peran Anda, <em>mulai dari sini.</em></h2><p>Pencari kost mencari, survei, dan menyewa. Pemilik kost memasang listing, mengelola penghuni, dan menagih pembayaran. Masing-masing punya menu sendiri.</p>`, `<div class="role-c">${ic('search', 18)}<div><b>Saya Pencari Kost</b>Cari & ajukan sewa kamar dekat UNPAM</div></div><div class="role-c">${ic('key', 18)}<div><b>Saya Pemilik Kost</b>Pasang listing & kelola pengajuan sewa</div></div>`)}
  <div class="auth-r"><form class="box" id="f"><h2>Daftar Akun KostHub</h2><p class="sub">Gratis — pilih peran sesuai kebutuhan Anda.</p>
  <div class="roles"><button type="button" class="rc" data-p="pencari"><b>${ic('search', 14)} Saya Pencari Kost</b><span>Cari & ajukan sewa kamar dekat UNPAM</span></button><button type="button" class="rc" data-p="pemilik"><b>${ic('key', 14)} Saya Pemilik Kost</b><span>Pasang listing & kelola pengajuan sewa</span></button></div>
  <div class="info">${ic('info', 14)}<span>Peran dipilih sekali saat mendaftar dan menentukan menu yang tampil. Ingin menjadi keduanya? Daftar dengan email lain.</span></div><div id="e"></div>
  <label class="fld">Nama lengkap<input class="inp" name="nama" required placeholder="Mis. Andi Pratama"></label>
  <label class="fld">Email<input class="inp" type="email" name="email" required placeholder="nama@email.com"></label>
  <label class="fld">Nomor HP / WhatsApp<input class="inp" name="hp" required placeholder="08xxxxxxxxxx"></label>
  <label class="fld">Kata sandi<input class="inp" type="password" name="password" required minlength="6" placeholder="Minimal 6 karakter" autocomplete="new-password"></label>
  <button class="btn pri block">${ic('user', 15)} Buat Akun</button><p class="alt">Sudah punya akun? <a data-link href="/masuk${next ? '?next=' + encodeURIComponent(next) : ''}">Masuk di sini</a></p>
  <p class="alt" style="margin-top:8px">${ic('shield', 12)} Data Anda aman dan hanya dipakai untuk booking kost.</p></form></div></div>`;
  return { html, title: 'Daftar Akun Pencari Kost', mount() {
    const set = p => { peran = p; $$('.rc').forEach(b => b.classList.toggle('on', b.dataset.p === p)); document.title = 'KostHub — Daftar Akun ' + (p === 'pemilik' ? 'Pemilik Kost' : 'Pencari Kost'); }; set(peran);
    $$('.rc').forEach(b => b.onclick = () => set(b.dataset.p));
    $('#f').onsubmit = async e => { e.preventDefault(); const f = { ...Object.fromEntries(new FormData(e.target)), peran };
      try { const d = await api('/daftar', { method: 'POST', body: f }); S.me = d.user; S.unread = 0; S.badge = d.badge || {}; toast('Akun berhasil dibuat. Selamat datang!'); go(peran === 'pemilik' ? '/kelola' : (next.startsWith('/') ? next : '/kost')); }
      catch (er) { $('#e').innerHTML = `<div class="err">${esc(er.message)}</div>`; } };
  } };
}]);



// ---------- Notifikasi ----------
function closeNotif() { const n = $('#notifp'); if (n) n.remove(); }
document.addEventListener('click', async e => {
  const b = e.target.closest('#bell');
  if (!b) { if (!e.target.closest('#notifp')) closeNotif(); else if (e.target.closest('#notifp a')) closeNotif(); return; }
  if ($('#notifp')) return closeNotif();
  const p = document.createElement('div'); p.id = 'notifp'; p.innerHTML = `<div class="np-h"><b>Notifikasi</b><button class="np-x" aria-label="Tutup">${ic('x', 14)}</button></div><div class="np-b"><p class="np-e">Memuat…</p></div>`; document.body.append(p);
  $('.np-x', p).onclick = closeNotif;
  try {
    const { notif } = await api('/notifikasi'); const IC = { bayar: 'bolt', telat: 'clock', pengajuan: 'clip', survei: 'cal', perpanjang: 'refresh', ulasan: 'star', chat: 'msg', status: 'checkc' };
    $('.np-b', p).innerHTML = notif.length ? notif.map(n => `<a data-link href="${n.href}" class="np-i ${n.level}"><i>${ic(IC[n.jenis] || 'info', 15)}</i><div><b>${esc(n.judul)}</b><span>${esc(n.teks || '')}</span></div></a>`).join('') : `<p class="np-e">${ic('checkc', 22)}<br>Tidak ada yang perlu ditindaklanjuti.</p>`;
  } catch (er) { $('.np-b', p).innerHTML = `<p class="np-e">${esc(er.message)}</p>`; }
});

// ---------- Favorit & bandingkan ----------
function cmpList() { try { return JSON.parse(localStorage.getItem('kh_cmp') || '[]'); } catch { return []; } }
function cmpSave(l) { try { localStorage.setItem('kh_cmp', JSON.stringify(l)); } catch { } renderCmp(); }
function renderCmp() {
  let bar = $('#cmpbar'); const l = cmpList();
  if (!bar) { bar = document.createElement('div'); bar.id = 'cmpbar'; document.body.append(bar); }
  bar.hidden = !l.length || location.pathname === '/bandingkan';
  bar.innerHTML = `<div class="wrap cmp-in"><b>${ic('cmp', 16)} Bandingkan (${l.length}/3)</b><div class="cmp-chips">${l.map(x => `<span>${esc(x.nama)}<button data-cmpx="${x.id}" aria-label="Hapus ${esc(x.nama)}">${ic('x', 12)}</button></span>`).join('')}</div><button class="btn sm" data-cmpclear>Kosongkan</button><button class="btn pri sm" data-cmpgo ${l.length < 2 ? 'disabled' : ''}>Bandingkan sekarang</button></div>`;
}
document.addEventListener('click', async e => {
  const f = e.target.closest('[data-fav]');
  if (f) { e.preventDefault(); if (!S.me) return go('/masuk?next=' + encodeURIComponent(location.pathname + location.search));
    if (S.me.peran === 'pemilik') return toast('Akun pemilik tidak bisa menyimpan favorit', 1);
    try { const d = await api('/favorit/' + f.dataset.fav, { method: 'POST', body: {} }); S.me.favorit = d.favorit; $$(`[data-fav="${f.dataset.fav}"]`).forEach(b => { b.classList.toggle('on', d.aktif); b.setAttribute('aria-pressed', d.aktif); }); refreshHeader(); toast(d.aktif ? 'Ditambahkan ke favorit' : 'Dihapus dari favorit'); if (location.pathname === '/favorit' && !d.aktif) route(); } catch (er) { toast(er.message, 1); } return; }
  const x = e.target.closest('[data-cmpx]'); if (x) { cmpSave(cmpList().filter(c => c.id !== x.dataset.cmpx)); $$(`[data-cmp="${x.dataset.cmpx}"]`).forEach(c => { c.checked = false; c.closest('.cmpl')?.classList.remove('on'); }); return; }
  if (e.target.closest('[data-cmpclear]')) { cmpSave([]); $$('[data-cmp]').forEach(c => { c.checked = false; c.closest('.cmpl')?.classList.remove('on'); }); return; }
  if (e.target.closest('[data-cmpgo]')) go('/bandingkan?ids=' + cmpList().map(c => c.id).join(','));
});
document.addEventListener('change', e => {
  const c = e.target.closest('[data-cmp]'); if (!c) return; let l = cmpList();
  if (c.checked) { if (l.length >= 3) { c.checked = false; return toast('Maksimal 3 kost untuk dibandingkan', 1); } l.push({ id: c.dataset.cmp, nama: c.dataset.nama }); } else l = l.filter(x => x.id !== c.dataset.cmp);
  c.closest('.cmpl')?.classList.toggle('on', c.checked); cmpSave(l);
});
const periodeText = (p, n) => ({ harian: `${n} hari`, mingguan: `${n} minggu`, bulanan: `${n} bulan`, tigabulan: `${3 * n} bulan`, enambulan: `${6 * n} bulan`, tahunan: `${n} tahun` }[p] || `${n}`);
const periodeUnit = p => ({ harian: 'hari', mingguan: 'minggu', bulanan: 'bulan', tigabulan: 'periode 3 bulan', enambulan: 'periode 6 bulan', tahunan: 'tahun' }[p]);
const akhirTgl = (tgl, p, n) => { const d = new Date(tgl + 'T00:00:00Z'); if (p === 'harian') d.setUTCDate(d.getUTCDate() + n); else if (p === 'mingguan') d.setUTCDate(d.getUTCDate() + 7 * n); else d.setUTCMonth(d.getUTCMonth() + { bulanan: 1, tigabulan: 3, enambulan: 6, tahunan: 12 }[p] * n); return d.toISOString().slice(0, 10); };
const periodeOpts = k => ['harian', 'mingguan', 'bulanan', 'tigabulan', 'enambulan', 'tahunan'].filter(p => p === 'bulanan' || (k.hargaPeriode || {})[p]).map(p => ({ key: p, label: PERIODE[p], harga: p === 'bulanan' ? k.harga : k.hargaPeriode[p], max: PERIODE_MAX[p] }));
const profilChips = p => p ? [p.status, p.kampus, p.jurusan, p.semester ? 'Semester ' + p.semester : ''].filter(Boolean).map(x => `<span>${esc(x)}</span>`).join('') : '';
const wa = (hp, teks = '') => 'https://wa.me/' + String(hp).replace(/\D/g, '').replace(/^0/, '62') + (teks ? '?text=' + encodeURIComponent(teks) : '');
Object.assign(KH, { SLOTS, photoMeta, KAMPUS_POS, KAMPUS_INFO, PERIODE, PERIODE_MAX, stars, badgeHtml, cmpList, renderCmp, periodeText, periodeUnit, akhirTgl, periodeOpts, profilChips, wa, jarakLong, tgl, jam, logo, here });

KH.route = route; KH.refreshHeader = refreshHeader;
// ---------- Boot ----------
addEventListener('DOMContentLoaded', async () => {
  await refreshMe0(); route();
  setInterval(async () => { if (S.me) { const o = S.unread; try { const d = await api('/saya'); S.unread = d.belumDibaca; S.badge = d.badge || {}; refreshHeader(); } catch { } } }, 25000);
});
async function refreshMe0() { try { const d = await api('/saya'); S.me = d.user; S.unread = d.belumDibaca; S.badge = d.badge || {}; } catch { } }
})();
