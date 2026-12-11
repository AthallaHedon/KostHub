/* KostHub — halaman pencarian & detail: listing + peta, detail kost, riwayat, profil, favorit, bandingkan */
(() => {
'use strict';
const { S, $, $$, esc, rp, tgl, jam, jarak, jarakLong, ic, api, toast, modal, debounce, KAMPUS, TIPE, FAS, KAMPUS_POS, KAMPUS_INFO, PERIODE, go, gate, card, stars, badgeHtml, periodeText, periodeUnit, akhirTgl, periodeOpts, photos, photoMeta, here, wa, profilChips, cmpList } = window.KH;
const FIC = { AC: 'wind', 'Kamar Mandi Dalam': 'drop', WiFi: 'wifi', Kasur: 'bed', 'Meja Belajar': 'clip', 'Bebas 24 jam': 'clock', CCTV: 'shield', TV: 'tv', 'Water Heater': 'drop', 'Air Galon Gratis': 'drop', 'Dapur Bersama': 'building', Laundry: 'drop', 'Listrik Termasuk': 'bolt' };
const TCOL = { Putra: '#2563eb', Putri: '#d6336c', Campur: '#7048e8' };
const todayWib = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);
const gmaps = k => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(k.nama)}&query_place_id=${encodeURIComponent(k.placeId || '')}`;
const hargaSingkat = h => h >= 1e6 ? (h / 1e6).toFixed(2).replace(/0+$/, '').replace(/\.$/, '').replace('.', ',') + 'jt' : Math.round(h / 1000) + 'rb';
const hav = (a, b) => { const R = 6371000, r = x => x * Math.PI / 180, dp = r(b[0] - a[0]), dl = r(b[1] - a[1]); const h = Math.sin(dp / 2) ** 2 + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.sin(dl / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };

// ---------- Peta skematis (offline, dari koordinat Google Maps) ----------
function mapSvg(list, o = {}) {
  const W = o.w || 1000, H = o.h || 420, pad = o.pad || 60, camp = o.camp || KAMPUS;
  const pts = [...list.filter(k => k.lat).map(k => [k.lat, k.lng]), ...camp.map(c => KAMPUS_POS[c])];
  let la0 = Math.min(...pts.map(p => p[0])), la1 = Math.max(...pts.map(p => p[0])), lo0 = Math.min(...pts.map(p => p[1])), lo1 = Math.max(...pts.map(p => p[1]));
  const mnLa = o.garis ? .006 : .003, mnLo = o.garis ? .008 : .004; if (la1 - la0 < mnLa) { const c = (la0 + la1) / 2; la0 = c - mnLa / 2; la1 = c + mnLa / 2; } if (lo1 - lo0 < mnLo) { const c = (lo0 + lo1) / 2; lo0 = c - mnLo / 2; lo1 = c + mnLo / 2; }
  const mLat = 110574, mLng = 111320 * Math.cos(Math.abs((la0 + la1) / 2) * Math.PI / 180);
  const sc = Math.min((W - 2 * pad) / ((lo1 - lo0) * mLng), (H - 2 * pad - 20) / ((la1 - la0) * mLat));
  const ox = (W - (lo1 - lo0) * mLng * sc) / 2, oy = (H - (la1 - la0) * mLat * sc) / 2 + 14;
  const P = (la, lo) => [ox + (lo - lo0) * mLng * sc, oy + (la1 - la) * mLat * sc];
  let g = `<rect width="${W}" height="${H}" fill="#eef1f7"/>`;
  for (let x = 0; x < W; x += 50) g += `<path d="M${x} 0V${H}" stroke="#e1e6f0" stroke-width="1"/>`; for (let y = 0; y < H; y += 50) g += `<path d="M0 ${y}H${W}" stroke="#e1e6f0" stroke-width="1"/>`;
  camp.forEach(c => { const [x, y] = P(...KAMPUS_POS[c]); g += `<circle cx="${x}" cy="${y}" r="${500 * sc}" fill="#ff5a00" fill-opacity=".05" stroke="#ff5a00" stroke-opacity=".35" stroke-dasharray="5 5"/><circle cx="${x}" cy="${y}" r="${1000 * sc}" fill="none" stroke="#ff5a00" stroke-opacity=".18" stroke-dasharray="3 6"/>`; });
  camp.forEach(c => { const [x, y] = P(...KAMPUS_POS[c]); g += `<g><rect x="${x - 6}" y="${y - 6}" width="12" height="12" rx="3" fill="#070b1c" stroke="#fff" stroke-width="2"/><text x="${x}" y="${o.garis ? y - 14 : y + 24}" text-anchor="middle" font-size="12" font-weight="700" fill="#070b1c" stroke="#eef1f7" stroke-width="4" paint-order="stroke">${c}</text></g>`; });
  if (o.garis) list.filter(k => k.lat).forEach(k => { const [x, y] = P(k.lat, k.lng), [cx, cy] = P(...KAMPUS_POS[k.kampus]); g += `<path d="M${x} ${y}L${cx} ${cy}" stroke="#070b1c" stroke-width="2" stroke-dasharray="4 4" opacity=".55"/><text x="${(x + cx) / 2}" y="${(y + cy) / 2 - 8}" text-anchor="middle" font-size="12" font-weight="700" fill="#070b1c" stroke="#eef1f7" stroke-width="4" paint-order="stroke">±${jarak(k.jarakM)}</text>`; });
  const placed = [];
  list.filter(k => k.lat).map(k => { const [x, y] = P(k.lat, k.lng), t = hargaSingkat(k.harga); return { k, x, y, t, w: t.length * 7.4 + 18 }; }).sort((a, b) => a.y - b.y).forEach(q => {
    let lift = 0; while (placed.some(r => Math.abs(r.x - q.x) < (r.w + q.w) / 2 + 3 && Math.abs((r.y - r.lift) - (q.y - lift)) < 30) && lift < 150) lift += 32;
    placed.push({ ...q, lift }); const { k, x, y, t, w } = q, on = o.sel === k.id, col = on ? '#ff5a00' : TCOL[k.tipe] || '#333';
    g += `<g class="pin ${on ? 'on' : ''}" data-pin="${k.id}" tabindex="0" role="button" aria-label="${esc(k.nama)} ${rp(k.harga)}" transform="translate(${x} ${y})">${lift ? `<path d="M0 0V${-lift}" stroke="${col}" stroke-width="2"/>` : ''}<g transform="translate(0 ${-lift})"><path d="M0 0l-6-9h12z" fill="${col}"/><rect x="${-w / 2}" y="-35" width="${w}" height="26" rx="13" fill="${col}" stroke="#fff" stroke-width="2"/><text y="-17.5" text-anchor="middle" font-size="12" font-weight="800" fill="#fff">${t}</text></g><circle r="4" fill="${col}" stroke="#fff" stroke-width="2"/></g>`;
  });
  g += `<g transform="translate(24 ${H - 26})"><path d="M0 0h${500 * sc}" stroke="#070b1c" stroke-width="3"/><path d="M0 -5v10M${500 * sc} -5v10" stroke="#070b1c" stroke-width="2"/><text x="${500 * sc + 8}" y="4" font-size="11" font-weight="700" fill="#070b1c">500 m</text></g>`;
  return `<svg viewBox="0 0 ${W} ${H}" class="msvg" role="img" aria-label="Peta lokasi kost dan kampus UNPAM">${g}</svg>`;
}

// ---------- Listing ----------
S.routes.push([/^\/kost$/, async () => {
  const qp = new URLSearchParams(location.search);
  const F = { kampus: qp.get('kampus') || '', tipe: qp.get('tipe') || '', fas: (qp.get('fas') || '').split(',').filter(Boolean), min: qp.get('min') || '', max: qp.get('max') || '', urut: qp.get('urut') || 'terbaru', q: qp.get('q') || '', periode: qp.get('periode') || '', pilihan: qp.get('pilihan') || '', rating: qp.get('rating') || '', tampil: qp.get('tampil') || 'daftar' };
  const html = `<section class="wrap page"><h1 id="jud">Cari Kost</h1><p class="sub" id="cnt">Memuat…</p>
  <div class="list-l" id="ll"><aside class="filter"><div class="f-top"><b>Filter Pencarian</b><button id="rst">Reset</button></div>
  <h4>Kampus UNPAM</h4><div id="fk"></div><h4>Tipe kost</h4><div class="fc" id="ft"></div><h4>Periode sewa</h4><div class="fc" id="fp"></div><h4>Kepercayaan</h4><div class="fc" id="fq"></div><h4>Fasilitas</h4><div class="fc" id="ff"></div>
  <h4>Rentang harga (/bulan)</h4><div class="price-in"><input class="inp" id="min" type="number" step="50000" min="0" placeholder="Min"><input class="inp" id="max" type="number" step="50000" min="0" placeholder="Maks"></div></aside>
  <div><div class="res-h"><input class="inp" id="qq" placeholder="Cari nama kost atau jalan…" style="max-width:280px"><button class="btn sm fbtn" id="fbtn">Filter</button><div class="vt" role="tablist"><button data-v="daftar">${ic('list', 15)} Daftar</button><button data-v="peta">${ic('map', 15)} Peta</button></div>
  <select class="inp" id="urut" style="width:auto"><option value="terbaru">Terbaru</option><option value="rating">Rating tertinggi</option><option value="termurah">Harga terendah</option><option value="termahal">Harga tertinggi</option><option value="terdekat">Terdekat ke kampus</option></select></div><div id="res"></div></div></div></section>`;
  return { html, title: 'Cari Kost Dekat Kampus UNPAM Pamulang', mount() {
    let data = [], sel = null;
    const draw = () => {
      $('#fk').innerHTML = ['', ...KAMPUS].map(k => `<button class="opt ${F.kampus === k ? 'on' : ''}" data-k="${k}">${k || 'Semua kampus'}</button>`).join('');
      $('#ft').innerHTML = ['', ...TIPE].map(t => `<button class="${F.tipe === t ? 'on' : ''}" data-t="${t}">${t || 'Semua tipe'}</button>`).join('');
      $('#fp').innerHTML = ['', 'harian', 'mingguan', 'bulanan', 'tigabulan', 'enambulan', 'tahunan'].map(p => `<button class="${F.periode === p ? 'on' : ''}" data-p="${p}">${p ? PERIODE[p] : 'Semua'}</button>`).join('');
      $('#fq').innerHTML = `<button class="${F.pilihan ? 'on' : ''}" data-q="pilihan">${ic('star', 11)} Kost Pilihan</button><button class="${F.rating ? 'on' : ''}" data-q="rating">Rating 4,5+</button>`;
      $('#ff').innerHTML = FAS.map(f => `<button class="${F.fas.includes(f) ? 'on' : ''}" data-f="${f}">${f}</button>`).join('');
      $('#min').value = F.min; $('#max').value = F.max; $('#urut').value = F.urut; $('#qq').value = F.q;
      $$('.vt button').forEach(b => b.classList.toggle('on', b.dataset.v === F.tampil)); $('#ll').classList.toggle('map-mode', F.tampil === 'peta');
      $('#jud').textContent = 'Cari Kost' + (F.kampus ? ' ' + F.kampus : ' Semua Kampus UNPAM');
    };
    const show = () => {
      $('#cnt').textContent = `${data.length} kost ditemukan di area UNPAM Pamulang · nama & lokasi dari Google Maps, harga & fasilitas data contoh`;
      const empty = `<div class="empty">${ic('search', 28)}<h3>Belum ada kost yang cocok</h3><p>Coba longgarkan filter atau naikkan batas harga.</p></div>`;
      if (F.tampil === 'peta') {
        $('#res').innerHTML = !data.length ? empty : `<div class="mapw"><div class="mlist">${data.map(k => `<button class="mini ${sel === k.id ? 'on' : ''}" data-sel="${k.id}"><img src="${photos(k)[0]}" alt=""><div><b>${esc(k.nama)}</b><span>${stars(k.ratingAvg, k.ratingN)} · ${esc(k.tipe)}</span><span class="price" style="font-size:13px">${rp(k.harga)}<small>/bln</small> · ${jarak(k.jarakM)}</span></div></button>`).join('')}</div>
        <div class="mapc">${mapSvg(data, { sel })}<div class="mpop" id="mp"></div><a class="btn sm gm" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=kost+dekat+UNPAM+Pamulang">${ic('ext', 13)} Buka di Google Maps</a><div class="legend"><span><i style="background:#2563eb"></i>Putra</span><span><i style="background:#d6336c"></i>Putri</span><span><i style="background:#7048e8"></i>Campur</span><span><i class="sq"></i>Kampus</span></div></div></div>`;
        popup();
      } else $('#res').innerHTML = data.length ? `<div class="grid2">${data.map(card).join('')}</div>` : empty;
    };
    const popup = () => { const k = data.find(x => x.id === sel), el = $('#mp'); if (!el) return; el.innerHTML = k ? `<a data-link href="/kost/${k.id}"><img src="${photos(k)[0]}" alt=""><div><div class="bgs">${badgeHtml(k, 1)}</div><b>${esc(k.nama)}</b><span>${stars(k.ratingAvg, k.ratingN)} · ${esc(k.kampus)} · ${jarak(k.jarakM)}</span><span class="price" style="font-size:15px">${rp(k.harga)}<small>/bulan</small></span></div></a>` : ''; el.hidden = !k; };
    let seq = 0;
    const load = async () => {
      const p = new URLSearchParams(); Object.entries(F).forEach(([k, v]) => { v = Array.isArray(v) ? v.join(',') : v; if (v && !(k === 'urut' && v === 'terbaru') && !(k === 'tampil' && v === 'daftar')) p.set(k, v); });
      history.replaceState({}, '', '/kost' + (p.toString() ? '?' + p : '')); const my = ++seq;
      const r = await api('/kost?' + p); if (my !== seq) return; data = r.kost; if (!data.some(k => k.id === sel)) sel = null; show();
    };
    const upd = () => { draw(); load(); };
    $('.filter').onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.id === 'rst') { Object.assign(F, { kampus: '', tipe: '', fas: [], min: '', max: '', q: '', urut: 'terbaru', periode: '', pilihan: '', rating: '' }); return upd(); }
      if ('k' in b.dataset) F.kampus = b.dataset.k; if ('t' in b.dataset) F.tipe = b.dataset.t; if ('p' in b.dataset) F.periode = b.dataset.p;
      if (b.dataset.q === 'pilihan') F.pilihan = F.pilihan ? '' : '1'; if (b.dataset.q === 'rating') F.rating = F.rating ? '' : '4.5';
      if (b.dataset.f) F.fas = F.fas.includes(b.dataset.f) ? F.fas.filter(x => x !== b.dataset.f) : [...F.fas, b.dataset.f];
      upd();
    };
    $('.vt').onclick = e => { const b = e.target.closest('button'); if (b) { F.tampil = b.dataset.v; draw(); load(); } };
    $('#res').onclick = e => { const p = e.target.closest('[data-pin],[data-sel]'); if (p) { sel = p.dataset.pin || p.dataset.sel; show(); } };
    $('#res').onkeydown = e => { const p = e.target.closest('[data-pin]'); if (p && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); sel = p.dataset.pin; show(); } };
    $('#fbtn').onclick = () => $('#ll').classList.toggle('fo');
    const dl = debounce(load, 350);
    $('#min').oninput = e => { F.min = e.target.value; dl(); }; $('#max').oninput = e => { F.max = e.target.value; dl(); }; $('#qq').oninput = e => { F.q = e.target.value; dl(); };
    $('#urut').onchange = e => { F.urut = e.target.value; load(); };
    upd();
  } };
}]);

// ---------- Lightbox ----------
function lightbox(ph, i, meta = []) {
  const o = document.createElement('div'); o.className = 'lb'; let idx = i;
  const draw = () => { o.innerHTML = `<button class="x" aria-label="Tutup">${ic('x', 20)}</button><button class="pv" aria-label="Sebelumnya">${ic('prev', 22)}</button><img src="${ph[idx]}" alt=""><button class="nx" aria-label="Berikutnya">${ic('next', 22)}</button><div class="ct">${meta[idx] ? esc(meta[idx].label) + (meta[idx].asli ? '' : ' (ilustrasi)') + ' · ' : ''}${idx + 1} / ${ph.length}</div>`;
    $('.x', o).onclick = close; $('.pv', o).onclick = () => { idx = (idx - 1 + ph.length) % ph.length; draw(); }; $('.nx', o).onclick = () => { idx = (idx + 1) % ph.length; draw(); }; };
  const key = e => { if (e.key === 'Escape') close(); if (e.key === 'ArrowLeft') $('.pv', o).click(); if (e.key === 'ArrowRight') $('.nx', o).click(); };
  function close() { o.remove(); document.removeEventListener('keydown', key); }
  o.onclick = e => e.target === o && close(); document.addEventListener('keydown', key); draw(); document.body.append(o);
}
const bintang = n => [1, 2, 3, 4, 5].map(i => `<span class="${i <= n ? 'f' : ''}">${ic('star', 14)}</span>`).join('');
const responTxt = m => m == null ? '' : m < 60 ? `Biasanya membalas dalam ±${Math.max(5, Math.round(m / 5) * 5)} menit` : `Biasanya membalas dalam ±${Math.round(m / 60)} jam`;
function perluProfil(e) { if (e.status === 422 && e.kode !== undefined || /Lengkapi profil/.test(e.message)) { toast('Lengkapi profil Anda dulu', 1); go('/profil?next=' + here()); return true; } return false; }

// ---------- Chat ala Shopee di halaman detail ----------
function chatDock(k) {
  const el = document.createElement('div'); el.id = 'dock'; document.body.append(el);
  let isOpen = false, ruang = null, msgs = [], loaded = false;
  const msgHtml = () => msgs.map(m => m.tipe === 'sistem' ? `<div class="sys">${esc(m.teks)}</div>` : `<div class="bub ${m.saya ? 'me' : ''}">${esc(m.teks)}<time>${jam(m.at)}</time></div>`).join('') || `<div class="sys">Tanyakan apa saja soal kost ini sebelum mengajukan sewa.</div>`;
  const draw = () => {
    const login = !S.me;
    el.innerHTML = `<div class="dk-p" ${isOpen ? '' : 'hidden'}><div class="dk-h"><div class="av">${esc(k.pemilik.nama[0])}</div><div class="t"><b>${esc(k.pemilik.nama)}</b><small>${ic('checkc', 11)} ${k.verifikasi ? 'Pemilik terverifikasi' : 'Pemilik'}${k.responMenit != null ? ' · ' + responTxt(k.responMenit) : ''}</small></div><button class="dk-x" aria-label="Tutup chat">${ic('x', 16)}</button></div>
    <a data-link class="dk-ctx" href="/kost/${k.id}"><img src="${photos(k)[0]}" alt=""><div><b>${esc(k.nama)}</b><span class="price" style="font-size:13px">${rp(k.harga)}<small>/bulan</small></span><small>${k.sisa} kamar tersedia</small></div></a>
    ${login ? `<div class="dk-login"><p>Masuk dulu untuk chat dengan pemilik kost.</p><a data-link class="btn pri sm" href="/masuk?next=${encodeURIComponent('/kost/' + k.id + '#chat')}">Masuk</a><a data-link class="btn sm" href="/daftar?next=${encodeURIComponent('/kost/' + k.id + '#chat')}">Daftar</a></div>` :
    `<div class="msgs dk-m" id="dkm">${msgHtml()}</div><div class="qr dk-q">${['Kamar masih tersedia?', 'Listrik sudah termasuk?', 'Boleh survei hari ini?', 'Bisa bayar mingguan?'].map(q => `<button type="button">${q}</button>`).join('')}</div><form class="send dk-f" id="dkf"><input class="inp" id="dkt" maxlength="1000" placeholder="Tulis pesan ke pemilik…" autocomplete="off"><button class="btn pri sm" aria-label="Kirim">${ic('send', 15)}</button></form>`}</div>
    <button class="dk-btn" id="dkb">${ic('msg', 18)} Chat pemilik</button>`;
    $('#dkb', el).onclick = () => (isOpen ? close() : open()); const x = $('.dk-x', el); if (x) x.onclick = close;
    const m = $('#dkm', el); if (m) m.scrollTop = m.scrollHeight;
    $$('.dk-q button', el).forEach(b => b.onclick = () => { const t = $('#dkt', el); t.value = b.textContent; t.focus(); });
    const f = $('#dkf', el); if (f) f.onsubmit = async e => { e.preventDefault(); const t = $('#dkt', el).value.trim(); if (!t) return; $('#dkt', el).value = '';
      try { if (!ruang) { const d = await api('/tanya', { method: 'POST', body: { kostId: k.id, teks: t } }); ruang = d.ruangId; } else await api(`/crm/${ruang}/pesan`, { method: 'POST', body: { teks: t } }); await load(); } catch (er) { toast(er.message, 1); } };
  };
  async function load() {
    if (!S.me) return draw();
    try { if (!loaded) { const r = await api('/tanya/kost/' + k.id); ruang = r.ruangId; loaded = true; } if (ruang) msgs = (await api('/crm/' + ruang)).pesan; } catch { }
    const keep = $('#dkt', el)?.value; draw(); if (keep) $('#dkt', el).value = keep;
  }
  function open() { isOpen = true; load(); } function close() { isOpen = false; draw(); }
  S.timers.push(setInterval(() => { if (isOpen && !document.hidden) { const n = msgs.length; load(); } }, 5000));
  draw(); return { open };
}

// ---------- Detail kost ----------
S.routes.push([/^\/kost\/([\w-]+)$/, async id => {
  const [{ kost: k }, ul, bs, ss] = await Promise.all([api('/kost/' + id), api(`/kost/${id}/ulasan`), S.me ? api('/booking/saya').catch(() => ({ booking: [] })) : { booking: [] }, S.me ? api('/survei/saya').catch(() => ({ survei: [] })) : { survei: [] }]);
  const aktifB = bs.booking.find(b => b.kost.id === k.id && ['menunggu', 'disetujui', 'menghuni'].includes(b.status)), aktifS = ss.survei.find(s => s.kost.id === k.id && ['menunggu', 'disetujui'].includes(s.status));
  const ph = photos(k), pm5 = photoMeta(k), nAsli = pm5.filter(x => x.asli).length, mili = S.me && S.me.id === k.ownerId, opts = periodeOpts(k), fav = S.me && (S.me.favorit || []).includes(k.id), cmp = cmpList().some(x => x.id === k.id);
  const B = k.biaya || {}, rows = [['Deposit', k.deposit ? rp(k.deposit) + ' (sekali bayar, dikembalikan saat selesai sewa)' : 'Tanpa deposit'], ['Listrik', B.listrik], ['Air', B.air], ['Kebersihan', B.kebersihan], ['Denda keterlambatan', B.denda]].filter(r => r[1]);
  const total = ul.ulasan.length;
  const html = `<div class="wrap"><a data-link class="back" href="/kost">${ic('back', 14)} Kembali ke hasil pencarian</a>
  <div class="gal">${ph.slice(0, 5).map((s, i) => `<button data-i="${i}" aria-label="Foto ${i + 1}"><img src="${s}" alt="${esc(pm5[i].label)} ${esc(k.nama)}"><i class="cap">${esc(pm5[i].label)}${pm5[i].asli ? '' : ' · ilustrasi'}</i></button>`).join('')}<span class="all">${ic('gal', 14)} Lihat Galeri</span>${nAsli === 5 ? '' : `<span class="ill">${nAsli} dari 5 foto asli · sisanya ilustrasi</span>`}</div>
  <div class="d-grid"><div class="d-main"><div class="badges"><span class="bd t-${k.tipe.toLowerCase()}">${k.tipe}</span>${badgeHtml(k)}<span class="bd" style="color:var(--ok)">Tersedia ${k.sisa} dari ${k.kamarTotal} kamar</span></div>
  <div class="ttl"><h1>${esc(k.nama)}</h1><div class="acts2"><button class="btn sm heartb ${fav ? 'on' : ''}" data-fav="${k.id}">${ic('heart', 15)} Favorit</button><label class="btn sm cmpl2 ${cmp ? 'on' : ''}"><input type="checkbox" data-cmp="${k.id}" data-nama="${esc(k.nama)}" ${cmp ? 'checked' : ''}> ${ic('cmp', 14)} Bandingkan</label></div></div>
  <p class="addr">${stars(k.ratingAvg, k.ratingN)} · ${ic('pin', 14)} ${esc(k.alamat)} · dekat <b>${esc(k.kampus)}</b></p>
  <div class="blk"><h3>Tentang kost ini</h3><p>${esc(k.deskripsi)}</p></div>
  <div class="blk"><h3>Fasilitas</h3><div class="fgrid">${k.fasilitas.map(f => `<div>${ic(FIC[f] || 'dot', 15)} ${esc(f)}</div>`).join('')}</div></div>
  <div class="blk"><h3>${ic('clip', 16)} Aturan kost</h3><ul class="rules">${k.aturan.map(a => `<li>${ic('check', 15)}<span>${esc(a)}</span></li>`).join('') || '<li>Belum ada aturan khusus.</li>'}</ul></div>
  <div class="blk"><h3>${ic('bolt', 16)} Rincian biaya</h3><div class="biaya"><div class="bh">Harga sewa per periode</div>${opts.map(o => `<div class="br"><span>${o.label}</span><b>${rp(o.harga)}</b><small>/ ${periodeUnit(o.key)}</small></div>`).join('')}<div class="bh">Biaya lain</div>${rows.map(r => `<div class="br"><span>${r[0]}</span><b>${esc(r[1])}</b></div>`).join('')}</div></div>
  <div class="blk"><h3>Lokasi & sekitar</h3><div class="loc"><i>${ic('pin', 20)}</i><div><b>${esc(k.kampus)}</b><span>${esc(KAMPUS_INFO[k.kampus])}</span></div><em>±${jarakLong(k.jarakM)} (garis lurus)</em></div>
  ${k.lat ? `<div class="minimap">${mapSvg([k], { w: 700, h: 280, pad: 50, camp: [k.kampus], garis: true })}</div><div class="mm-a"><a class="btn sm" target="_blank" rel="noopener" href="${gmaps(k)}">${ic('ext', 13)} Buka di Google Maps</a><button class="btn sm" id="osm">${ic('map', 13)} Tampilkan peta online</button></div><div id="osmw"></div>` : ''}</div>
  <div class="blk" id="ulasan"><h3>${ic('star', 16)} Ulasan penghuni ${total ? `(${total})` : ''}</h3>${ulasanHtml(k, ul)}</div></div>
  <aside><div class="bk"><div class="price" id="pr">${rp(k.harga)}<small>/bulan</small></div><div class="pchips" id="pc">${opts.map(o => `<button class="${o.key === 'bulanan' ? 'on' : ''}" data-pk="${o.key}">${o.label}</button>`).join('')}</div>
  <p class="note">${ic('shield', 13)} Deposit ${k.deposit ? rp(k.deposit) : 'tidak ada'} · tanpa biaya agen</p>
  <div class="own"><div class="av">${esc(k.pemilik.nama[0])}</div><div><b>${esc(k.pemilik.nama)}</b><span>${ic('checkc', 12)} ${k.verifikasi ? 'Pemilik terverifikasi' : 'Pemilik'}</span>${k.responMenit != null ? `<span class="rs">${ic('clock', 12)} ${responTxt(k.responMenit)}</span>` : ''}</div></div>
  ${mili ? `<a data-link class="btn block" href="/kelola">${ic('building', 15)} Kelola kost ini</a>` : S.me && S.me.peran === 'pemilik' ? `<div class="info" style="margin:0">${ic('info', 14)}<span>Akun pemilik tidak dapat menyewa atau survei kost. Gunakan akun pencari untuk menyewa.</span></div>` : `<button class="btn block" id="tny">${ic('msg', 15)} Chat pemilik</button>
  ${aktifS ? `<a data-link class="btn block" style="margin-top:8px" href="/riwayat-sewa?tab=status">${ic('cal', 15)} Survei ${esc(aktifS.status)} · ${tgl(aktifS.tanggal)} ${aktifS.jam}</a>` : `<button class="btn block" id="svy" style="margin-top:8px">${ic('cal', 15)} Jadwalkan survei</button>`}
  ${aktifB ? `<a data-link class="btn block pri" style="margin-top:8px" href="/riwayat-sewa?tab=status">Pengajuan Anda: ${esc(aktifB.status)}</a>` : k.sisa < 1 ? `<button class="btn block" disabled style="margin-top:8px">Kamar penuh</button>` : `<button class="btn block pri" id="aju" style="margin-top:8px">Ajukan sewa</button>`}`}
  <p class="fine">Chat pemilik dulu, lalu survei, baru ajukan sewa. Pengajuan gratis dan dikonfirmasi pemilik.</p></div>
  <div class="data-contoh">${ic('info', 13)} Nama & lokasi mengacu ke Google Maps. Harga, fasilitas, biaya, dan ulasan adalah data contoh.</div></aside></div></div>`;
  return { html, title: k.nama, mount() {
    $$('.gal button').forEach(b => b.onclick = () => lightbox(ph, +b.dataset.i, pm5)); $('.gal .all').onclick = () => lightbox(ph, 0, pm5);
    const pr = $('#pc'); pr.onclick = e => { const b = e.target.closest('[data-pk]'); if (!b) return; $$('#pc button').forEach(x => x.classList.toggle('on', x === b)); const o = opts.find(x => x.key === b.dataset.pk); $('#pr').innerHTML = `${rp(o.harga)}<small>/${periodeUnit(o.key)}</small>`; };
    const osm = $('#osm'); if (osm) osm.onclick = () => { $('#osmw').innerHTML = `<iframe class="osm" loading="lazy" title="Peta online" src="https://www.openstreetmap.org/export/embed.html?bbox=${k.lng - .004},${k.lat - .0028},${k.lng + .004},${k.lat + .0028}&layer=mapnik&marker=${k.lat},${k.lng}"></iframe>`; osm.remove(); };
    ulasanMount(k, ul);
    const needLogin = () => { if (!S.me) { go('/masuk?next=' + here()); return true; } return false; };
    if (!mili && !(S.me && S.me.peran === 'pemilik')) { const dock = chatDock(k); const tny = $('#tny'); if (tny) tny.onclick = () => dock.open(); if (location.hash === '#chat') dock.open(); }
    const svy = $('#svy'); if (svy) svy.onclick = () => { if (needLogin()) return;
      const slot = []; for (let h = 9; h <= 17; h++) { slot.push(String(h).padStart(2, '0') + ':00'); if (h < 17) slot.push(String(h).padStart(2, '0') + ':30'); }
      modal(`<h3>Jadwalkan survei</h3><p class="sub">Lihat kamar langsung sebelum menyewa — ${esc(k.nama)}</p><div id="e"></div><div class="row2"><label class="fld">Tanggal<input class="inp" type="date" id="sd" min="${todayWib()}" value="${todayWib()}"></label><label class="fld">Jam<select class="inp" id="sj">${slot.map(s => `<option ${s === '10:00' ? 'selected' : ''}>${s}</option>`).join('')}</select></label></div><label class="fld">Catatan untuk pemilik (opsional)<textarea class="inp" id="sc" rows="2" maxlength="300" placeholder="Mis. datang bersama orang tua"></textarea></label><div class="info">${ic('info', 14)}<span>Pemilik akan mengonfirmasi jadwal. Profil Anda (kampus & status) dikirim agar pemilik mengenal Anda.</span></div><div class="acts"><button class="btn" data-close>Batal</button><button class="btn pri" id="ok">Kirim jadwal</button></div>`, (o, close) => {
        $('#ok', o).onclick = async ev => { ev.target.disabled = true;
          try { await api('/survei', { method: 'POST', body: { kostId: k.id, tanggal: $('#sd', o).value, jam: $('#sj', o).value, catatan: $('#sc', o).value } }); close(); toast('Jadwal survei terkirim'); go('/riwayat-sewa?tab=survei'); }
          catch (er) { if (perluProfil(er)) return close(); $('#e', o).innerHTML = `<div class="err">${esc(er.message)}</div>`; ev.target.disabled = false; } };
      }); };
    const aju = $('#aju'); if (aju) aju.onclick = () => { if (needLogin()) return;
      modal(`<h3>Ajukan sewa</h3><p class="sub">${esc(k.nama)}</p><div id="e"></div><label class="fld">Periode sewa<select class="inp" id="pp">${opts.map(o => `<option value="${o.key}" ${o.key === 'bulanan' ? 'selected' : ''}>${o.label} — ${rp(o.harga)} / ${periodeUnit(o.key)}</option>`).join('')}</select></label>
      <div class="row2"><label class="fld">Jumlah <span id="un" style="font-weight:500;color:var(--mut)"></span><select class="inp" id="jm"></select></label><label class="fld">Tanggal masuk<input class="inp" type="date" id="tm" min="${todayWib()}" value="${todayWib()}"></label></div>
      <label class="fld">Catatan untuk pemilik (opsional)<textarea class="inp" id="ct" rows="2" maxlength="300"></textarea></label><div class="rinci" id="rn"></div><div class="acts"><button class="btn" data-close>Batal</button><button class="btn pri" id="ok">Kirim pengajuan</button></div>`, (o, close) => {
        const upd = () => { const p = $('#pp', o).value, op = opts.find(x => x.key === p), cur = $('#jm', o).value || 1; $('#un', o).textContent = '(' + periodeUnit(p) + ')';
          if ($('#jm', o).dataset.p !== p) { $('#jm', o).innerHTML = Array.from({ length: op.max }, (_, i) => `<option value="${i + 1}">${i + 1} (${periodeText(p, i + 1)})</option>`).join(''); $('#jm', o).dataset.p = p; }
          const n = +$('#jm', o).value || 1, sewa = op.harga * n, dep = k.deposit || 0;
          $('#rn', o).innerHTML = `<div><span>Sewa ${periodeText(p, n)}</span><b>${rp(sewa)}</b></div><div><span>Deposit</span><b>${dep ? rp(dep) : '–'}</b></div><div class="t"><span>Total bayar di awal</span><b>${rp(sewa + dep)}</b></div><small>Masa sewa: ${tgl($('#tm', o).value)} s/d ${tgl(akhirTgl($('#tm', o).value, p, n))}</small>`; };
        ['pp', 'jm', 'tm'].forEach(i => $('#' + i, o).onchange = upd); upd();
        $('#ok', o).onclick = async ev => { ev.target.disabled = true;
          try { await api('/booking', { method: 'POST', body: { kostId: k.id, periode: $('#pp', o).value, jumlah: $('#jm', o).value, tanggalMasuk: $('#tm', o).value, catatan: $('#ct', o).value } }); close(); toast('Pengajuan terkirim ke pemilik'); go('/riwayat-sewa'); }
          catch (er) { if (perluProfil(er)) return close(); $('#e', o).innerHTML = `<div class="err">${esc(er.message)}</div>`; ev.target.disabled = false; } };
      }); };
    if (location.hash === '#ulasan') $('#ulasan').scrollIntoView();
  } };
}]);
function ulasanHtml(k, ul) {
  const n = ul.ulasan.length, avg = k.ratingAvg;
  const sum = n ? `<div class="rsum"><div class="big"><b>${avg.toFixed(1)}</b><div class="stars-l">${bintang(Math.round(avg))}</div><small>${n} ulasan</small></div><div class="bars">${ul.dist.map((c, i) => `<div><span>${5 - i}</span><i><u style="width:${n ? c / n * 100 : 0}%"></u></i><span>${c}</span></div>`).join('')}</div></div>` : '<p class="sub">Belum ada ulasan.</p>';
  const form = ul.boleh ? `<form class="rform" id="rf"><h4>Tulis ulasan Anda</h4><div class="rpick" id="rp">${[1, 2, 3, 4, 5].map(i => `<button type="button" data-r="${i}" aria-label="${i} bintang">${ic('star', 22)}</button>`).join('')}</div><textarea class="inp" id="rt" rows="3" maxlength="600" placeholder="Ceritakan pengalaman Anda: kebersihan, keamanan, pemilik, lokasi…"></textarea><div id="re"></div><button class="btn pri sm" style="margin-top:8px">Kirim ulasan</button></form>` : `<p class="sub" style="margin-top:10px">${esc(ul.alasan)}</p>`;
  const list = ul.ulasan.map(r => `<div class="rv"><div class="rv-h"><div class="av">${esc(r.nama[0])}</div><div><b>${esc(r.nama)}</b><span class="jns">${esc(r.jenis)}</span><div class="stars-l">${bintang(r.rating)}</div></div><small>${tgl(r.at)}</small></div><p>${esc(r.teks)}</p>${r.balasan ? `<div class="bal"><b>Balasan pemilik</b>${esc(r.balasan.teks)}</div>` : ''}</div>`).join('');
  return sum + list + form;
}
function ulasanMount(k, ul) {
  const f = $('#rf'); if (!f) return; let r = 0;
  $('#rp').onclick = e => { const b = e.target.closest('[data-r]'); if (!b) return; r = +b.dataset.r; $$('#rp button').forEach(x => x.classList.toggle('f', +x.dataset.r <= r)); };
  f.onsubmit = async e => { e.preventDefault(); try { await api(`/kost/${k.id}/ulasan`, { method: 'POST', body: { rating: r, teks: $('#rt').value } }); toast('Terima kasih, ulasan Anda tayang'); window.KH.route(); } catch (er) { $('#re').innerHTML = `<div class="err">${esc(er.message)}</div>`; } };
}

// ---------- Riwayat sewa (pencari): status, pembayaran, riwayat ----------
const TGL_ST = { belum: ['Belum dibayar', 'st-menunggu'], menunggu: ['Menunggu konfirmasi', 's-baru st'], lunas: ['Lunas', 'st-disetujui'], dibatalkan: ['Dibatalkan', 'st-dibatalkan'] };
const tgStatus = t => t.terlambat ? [`Terlambat ${t.hariTelat} hari`, 'st-ditolak'] : TGL_ST[t.status] || [t.status, 'st-selesai'];
S.routes.push([/^\/riwayat-sewa$/, async () => {
  if (!S.me) return { title: 'Riwayat Sewa Belum Masuk', html: gate('cal', 'Masuk untuk melihat riwayat sewa', 'Status pengajuan, pembayaran, dan riwayat sewa Anda tercatat di halaman ini.', `<a data-link class="btn pri" href="/masuk?next=${here()}">Masuk</a><a data-link class="btn" href="/kost">Cari Kost Dulu</a>`) };
  if (S.me.peran === 'pemilik') return { title: 'Riwayat Sewa', html: gate('building', 'Halaman ini untuk pencari kost', 'Sebagai pemilik, Anda mengelola penyewa dan pembayaran dari menu Penghuni.', `<a data-link class="btn pri" href="/penghuni">Buka Penghuni</a><a data-link class="btn" href="/kelola">Dashboard</a>`) };
  const [{ booking }, { survei }, { tagihan }] = await Promise.all([api('/booking/saya'), api('/survei/saya'), api('/tagihan/saya')]);
  let tab = ['status', 'bayar', 'riwayat'].includes(new URLSearchParams(location.search).get('tab')) ? new URLSearchParams(location.search).get('tab') : 'status', bf = 'perlu';
  const aktif = booking.filter(b => ['menunggu', 'disetujui', 'menghuni'].includes(b.status)), akhirB = booking.filter(b => !['menunggu', 'disetujui', 'menghuni'].includes(b.status));
  const sAktif = survei.filter(s => ['menunggu', 'disetujui'].includes(s.status)), sAkhir = survei.filter(s => !['menunggu', 'disetujui'].includes(s.status));
  const perlu = tagihan.filter(t => t.status === 'belum'), nPerlu = perlu.filter(t => t.terlambat || t.sisaHari <= 7).length;
  const SL = { menunggu: 'Menunggu konfirmasi', disetujui: 'Disetujui · belum masuk', menghuni: 'Sedang menghuni', ditolak: 'Ditolak', dibatalkan: 'Dibatalkan', selesai: 'Sewa selesai' };
  const html = `<section class="wrap page"><h1>Riwayat Sewa</h1><p class="sub">Pantau pengajuan, bayar tagihan, dan lihat riwayat sewa Anda.</p>
  <div class="tabs"><button data-t="status">Status Pengajuan${aktif.length + sAktif.length ? ` <b class="dot-badge">${aktif.length + sAktif.length}</b>` : ''}</button><button data-t="bayar">Pembayaran${nPerlu ? ` <b class="dot-badge">${nPerlu}</b>` : ''}</button><button data-t="riwayat">Riwayat</button></div><div id="tc"></div></section>`;
  return { html, title: 'Riwayat Sewa', mount() {
    const steps = b => { const i = { menunggu: 0, disetujui: 1, menghuni: 2, selesai: 3 }[b.status] ?? 0; return `<div class="stp">${['Diajukan', 'Disetujui', 'Menghuni', 'Selesai'].map((l, n) => `<div class="${n < i ? 'done' : n === i ? 'cur' : ''}"><i>${n < i ? ic('check', 12) : n + 1}</i><span>${l}</span></div>`).join('')}</div>`; };
    const pjUi = b => { const pj = b.perpanjangan, sisa = Math.round((new Date(b.tanggalAkhir) - Date.now()) / 864e5);
      return `${pj && pj.status === 'menunggu' ? `<div class="pj"><span>${ic('refresh', 14)} Perpanjangan ${periodeText(pj.periode, pj.jumlah)} sampai <b>${tgl(pj.akhirBaru)}</b> (${rp(pj.total)}) menunggu konfirmasi pemilik.</span></div>` : ''}${pj && pj.status === 'disetujui' && Date.now() - new Date(pj.diprosesAt) < 7 * 864e5 ? `<div class="pj ok"><span>${ic('checkc', 14)} Perpanjangan disetujui — sewa kini sampai <b>${tgl(b.tanggalAkhir)}</b>.</span></div>` : ''}${pj && pj.status === 'ditolak' && Date.now() - new Date(pj.diprosesAt) < 7 * 864e5 ? `<div class="pj no"><span>Perpanjangan ditolak${pj.alasan ? ': ' + esc(pj.alasan) : ''}.</span></div>` : ''}${sisa <= 30 && sisa >= 0 && !(pj && pj.status === 'menunggu') ? `<div class="pj"><span>${ic('clock', 14)} Sewa berakhir ${sisa} hari lagi. Ingin lanjut?</span></div>` : ''}`; };
    const bCard = (b, fin) => `<div class="rc2"><div class="m"><span class="st st-${b.status}">${SL[b.status]}</span><h3 style="margin-top:8px"><a data-link href="/kost/${b.kost.id}">${esc(b.kost.nama)}</a></h3>
      <div class="meta"><span>${ic('pin', 13)} ${esc(b.kost.kampus)}</span><span>${ic('cal', 13)} ${tgl(b.tanggalMasuk)} – ${tgl(b.tanggalAkhir)} (${periodeText(b.periode, b.jumlah)})</span><span>${ic('user', 13)} ${esc(b.pemilik.nama)}</span></div>
      ${fin ? '' : ['ditolak', 'dibatalkan'].includes(b.status) ? '' : steps(b)}${b.catatan ? `<div class="q">Catatan Anda: ${esc(b.catatan)}</div>` : ''}${b.status === 'ditolak' && b.alasan ? `<div class="q">Alasan pemilik: ${esc(b.alasan)}</div>` : ''}
      ${(() => { const t = tagihan.find(x => x.bookingId === b.id && ['belum', 'menunggu'].includes(x.status)); if (fin || !t) return ''; const [l, c] = tgStatus(t); return `<div class="nx"><div><small>Tagihan berikutnya</small><b>${esc(t.ket)} · ${rp(t.jumlah)}</b><small>Jatuh tempo ${tgl(t.jatuhTempo)}</small></div><span class="st ${c}">${l}</span>${t.status === 'belum' ? `<button class="btn pri sm" data-pay="${t.id}">Bayar</button>` : ''}</div>`; })()}
      ${b.status === 'menghuni' ? pjUi(b) : ''}<div class="tl2" style="flex-wrap:wrap">${(b.log || []).map(l => `<span>${ic('check', 13)} ${esc(l.ket)} · ${tgl(l.at)}</span>`).join('')}</div></div>
      <div class="act">${b.status === 'menghuni' && !(b.perpanjangan && b.perpanjangan.status === 'menunggu') ? `<button class="btn pri sm" data-ext="${b.id}">${ic('refresh', 14)} Perpanjang sewa</button>` : ''}${b.status === 'menunggu' ? `<button class="btn bad sm" data-batal="${b.id}">Batalkan</button>` : ''}${['disetujui', 'menghuni', 'selesai'].includes(b.status) ? `<a data-link class="btn pri sm" href="/pesan?b=${b.id}">${ic('msg', 14)} Pesan pemilik</a><a data-link class="btn sm" href="/kost/${b.kost.id}#ulasan">${ic('star', 14)} Beri ulasan</a>` : ''}</div></div>`;
    const sCard = s => `<div class="rc2"><div class="m"><span class="st st-${s.status}">${s.status === 'selesai' ? 'Sudah survei' : SL[s.status] || s.status}</span><h3 style="margin-top:8px"><a data-link href="/kost/${s.kost.id}">Survei · ${esc(s.kost.nama)}</a></h3><div class="meta"><span>${ic('cal', 13)} ${tgl(s.tanggal)} · ${s.jam} WIB</span><span>${ic('pin', 13)} ${esc(s.kost.alamat)}</span></div>${s.alasan ? `<div class="q">Alasan pemilik: ${esc(s.alasan)}</div>` : ''}</div>
      <div class="act">${['menunggu', 'disetujui'].includes(s.status) ? `<button class="btn bad sm" data-sb="${s.id}">Batalkan</button>` : ''}${s.status === 'selesai' ? `<a data-link class="btn sm" href="/kost/${s.kost.id}#ulasan">${ic('star', 14)} ${s.sudahUlas ? 'Lihat ulasan' : 'Beri ulasan'}</a><a data-link class="btn pri sm" href="/kost/${s.kost.id}">Ajukan sewa</a>` : ''}</div></div>`;
    const tRow = t => { const [l, c] = tgStatus(t); return `<div class="tg ${t.terlambat ? 'late' : ''}"><div class="m"><b>${esc(t.ket)}</b><small>${esc(t.kost.nama)} · jatuh tempo ${tgl(t.jatuhTempo)}</small>${t.alasanTolak ? `<small class="rej">Ditolak pemilik: ${esc(t.alasanTolak)}</small>` : ''}${t.bukti && t.status !== 'belum' ? `<small>${esc(t.bukti.metode)}${t.bukti.referensi ? ' · ' + esc(t.bukti.referensi) : ''}</small>` : ''}</div><b class="amt">${rp(t.jumlah)}</b><span class="st ${c}">${l}</span>${t.status === 'belum' ? `<button class="btn ${t.terlambat || t.sisaHari <= 7 ? 'pri' : ''} sm" data-pay="${t.id}">${t.terlambat || t.sisaHari <= 7 ? 'Bayar' : 'Bayar di muka'}</button>` : ''}</div>`; };
    const draw = () => {
      $$('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === tab)); const c = $('#tc');
      if (tab === 'status') c.innerHTML = (aktif.length ? aktif.map(b => bCard(b)).join('') : `<div class="empty" style="margin-top:20px">${ic('cal', 28)}<h3>Tidak ada pengajuan aktif</h3><p>Mulai cari kost, chat pemilik, lalu ajukan sewa.</p><a data-link class="btn pri" style="margin-top:12px" href="/kost">Cari Kost</a></div>`) + (sAktif.length ? `<h3 class="sech">Jadwal survei</h3>${sAktif.map(sCard).join('')}` : '');
      if (tab === 'bayar') { const tot = perlu.reduce((s, t) => s + t.jumlah, 0), mnt = tagihan.filter(t => t.status === 'menunggu').length, lun = tagihan.filter(t => t.status === 'lunas').reduce((s, t) => s + t.jumlah, 0), L = tagihan.filter(t => bf === 'semua' ? true : bf === 'lunas' ? t.status === 'lunas' : ['belum', 'menunggu'].includes(t.status));
        c.innerHTML = `<div class="kpis"><div class="kpi ${tot ? 'hl' : ''}"><b>${rp(tot)}</b><span>Perlu dibayar (${nPerlu} tagihan)</span></div><div class="kpi"><b>${mnt}</b><span>Menunggu konfirmasi pemilik</span></div><div class="kpi"><b>${rp(lun)}</b><span>Sudah dibayar</span></div></div><div class="seg">${[['perlu', 'Perlu dibayar'], ['lunas', 'Lunas'], ['semua', 'Semua']].map(([k, l]) => `<button data-bf="${k}" class="${bf === k ? 'on' : ''}">${l}</button>`).join('')}</div><div class="tgs">${L.length ? L.map(tRow).join('') : `<div class="empty">Tidak ada tagihan di kategori ini.</div>`}</div>`; }
      if (tab === 'riwayat') c.innerHTML = (akhirB.length || sAkhir.length) ? akhirB.map(b => bCard(b, true)).join('') + (sAkhir.length ? `<h3 class="sech">Survei sebelumnya</h3>${sAkhir.map(sCard).join('')}` : '') : `<div class="empty" style="margin-top:20px">${ic('clip', 28)}<h3>Belum ada riwayat</h3><p>Sewa yang selesai, ditolak, atau dibatalkan akan tercatat di sini.</p></div>`;
    };
    $('.tabs').onclick = e => { const b = e.target.closest('button'); if (b) { tab = b.dataset.t; history.replaceState({}, '', '/riwayat-sewa?tab=' + tab); draw(); } };
    $('#tc').onclick = e => {
      const f = e.target.closest('[data-bf]'); if (f) { bf = f.dataset.bf; return draw(); }
      const ex = e.target.closest('[data-ext]'); if (ex) return perpanjang(booking.find(x => x.id === ex.dataset.ext));
      const py = e.target.closest('[data-pay]'); if (py) { const t = tagihan.find(x => x.id === py.dataset.pay); return bayar(t); }
      const bt = e.target.closest('[data-batal]'), sb = e.target.closest('[data-sb]'); if (!bt && !sb) return;
      modal(`<h3>Batalkan ${bt ? 'pengajuan' : 'jadwal survei'}?</h3><p class="sub">Pemilik akan diberi tahu.</p><div class="acts"><button class="btn" data-close>Kembali</button><button class="btn bad" id="y">Ya, batalkan</button></div>`, (o, close) => {
        $('#y', o).onclick = async () => { try { await api(bt ? `/booking/${bt.dataset.batal}/batal` : `/survei/${sb.dataset.sb}/batal`, { method: 'POST', body: {} }); close(); toast('Dibatalkan'); window.KH.route(); } catch (er) { toast(er.message, 1); } };
      });
    };
    async function perpanjang(b) {
      let k; try { k = (await api('/kost/' + b.kost.id)).kost; } catch (er) { return toast(er.message, 1); } const opts = periodeOpts(k);
      modal(`<h3>Perpanjang sewa</h3><p class="sub">${esc(b.kost.nama)} · sewa saat ini sampai ${tgl(b.tanggalAkhir)}</p><div id="e"></div><label class="fld">Periode perpanjangan<select class="inp" id="pp">${opts.map(o => `<option value="${o.key}" ${o.key === 'bulanan' ? 'selected' : ''}>${o.label} — ${rp(o.harga)} / ${periodeUnit(o.key)}</option>`).join('')}</select></label><label class="fld">Jumlah <span id="un" style="font-weight:500;color:var(--mut)"></span><select class="inp" id="jm"></select></label><div class="rinci" id="rn"></div>
      <div class="info">${ic('info', 14)}<span>Permintaan dikirim ke pemilik. Setelah disetujui, tagihan perpanjangan dibuat otomatis (tanpa deposit baru).</span></div><div class="acts"><button class="btn" data-close>Batal</button><button class="btn pri" id="ok">Kirim permintaan</button></div>`, (o, close) => {
        const upd = () => { const pk = $('#pp', o).value, op = opts.find(x => x.key === pk); $('#un', o).textContent = '(' + periodeUnit(pk) + ')'; if ($('#jm', o).dataset.p !== pk) { $('#jm', o).innerHTML = Array.from({ length: op.max }, (_, i) => `<option value="${i + 1}">${i + 1} (${periodeText(pk, i + 1)})</option>`).join(''); $('#jm', o).dataset.p = pk; } const n = +$('#jm', o).value || 1; $('#rn', o).innerHTML = `<div><span>Biaya ${periodeText(pk, n)}</span><b>${rp(op.harga * n)}</b></div><div class="t"><span>Sewa baru berakhir</span><b>${tgl(akhirTgl(b.tanggalAkhir, pk, n))}</b></div>`; };
        ['pp', 'jm'].forEach(i => $('#' + i, o).onchange = upd); upd();
        $('#ok', o).onclick = async ev => { ev.target.disabled = true; try { await api(`/booking/${b.id}/perpanjang`, { method: 'POST', body: { periode: $('#pp', o).value, jumlah: $('#jm', o).value } }); close(); toast('Permintaan perpanjangan terkirim ke pemilik'); window.KH.route(); } catch (er) { $('#e', o).innerHTML = `<div class="err">${esc(er.message)}</div>`; ev.target.disabled = false; } };
      });
    }
    async function bayar(t) {
      const pn = await api('/poin').catch(() => ({ voucher: [] })), vs = pn.voucher.filter(v => !v.terpakai);
      modal(`<h3>Bayar tagihan</h3><p class="sub">${esc(t.kost.nama)} · ${esc(t.ket)}</p><div id="e"></div><div class="rinci" style="margin:0 0 12px"><div><span>Tagihan</span><b>${rp(t.jumlah)}</b></div><div id="vr" hidden><span>Voucher KostHub</span><b id="vn"></b></div><div class="t"><span>Total yang dibayar</span><b id="tt">${rp(t.jumlah)}</b></div><small>Jatuh tempo ${tgl(t.jatuhTempo)}${t.terlambat ? ` · terlambat ${t.hariTelat} hari` : ''}</small></div>
      ${vs.length ? `<label class="fld">Pakai voucher<select class="inp" id="vc"><option value="">Tanpa voucher</option>${vs.map(v => `<option value="${v.id}" data-n="${v.nominal}">${v.kode} — potongan ${rp(v.nominal)}</option>`).join('')}</select></label>` : ''}
      <div class="mtd" id="mt">${['Transfer Bank', 'E-Wallet', 'QRIS', 'Tunai ke pemilik'].map((m, i) => `<button type="button" class="${i === 0 ? 'on' : ''}" data-m="${m}">${m}</button>`).join('')}</div>
      <label class="fld">Nomor referensi / keterangan bukti<input class="inp" id="rf" maxlength="60" placeholder="Mis. TRX-12345 atau nama pengirim"></label><label class="fld">Catatan untuk pemilik (opsional)<textarea class="inp" id="cn" rows="2" maxlength="200"></textarea></label>
      <div class="info">${ic('info', 14)}<span>Ini simulasi pembayaran: lakukan pembayaran ke pemilik (${esc(t.pemilik.nama)}), lalu kirim bukti di sini. Status menjadi <b>lunas</b> setelah pemilik mengonfirmasi.</span></div><div class="acts"><button class="btn" data-close>Batal</button><button class="btn pri" id="ok">Kirim bukti pembayaran</button></div>`, (o, close) => {
        let metode = 'Transfer Bank'; $('#mt', o).onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; metode = b.dataset.m; $$('#mt button', o).forEach(x => x.classList.toggle('on', x === b)); };
        const vc = $('#vc', o); if (vc) vc.onchange = () => { const n = +(vc.selectedOptions[0].dataset.n || 0), pot = Math.min(n, t.jumlah); $('#vr', o).hidden = !pot; $('#vn', o).textContent = '−' + rp(pot); $('#tt', o).textContent = rp(t.jumlah - pot); };
        $('#ok', o).onclick = async ev => { ev.target.disabled = true; try { await api(`/tagihan/${t.id}/bayar`, { method: 'POST', body: { metode, referensi: $('#rf', o).value, catatan: $('#cn', o).value, voucherId: vc ? vc.value : '' } }); close(); toast('Bukti pembayaran terkirim, menunggu konfirmasi pemilik'); window.KH.route(); } catch (er) { $('#e', o).innerHTML = `<div class="err">${esc(er.message)}</div>`; ev.target.disabled = false; } };
      });
    }
    draw();
  } };
}]);

// ---------- Akun: profil, keamanan, KostPoin / pengaturan ----------
S.routes.push([/^\/profil$/, async () => {
  if (!S.me) return { title: 'Akun', html: gate('user', 'Masuk untuk membuka akun', 'Profil, keamanan, dan pengaturan akun Anda ada di sini.', `<a data-link class="btn pri" href="/masuk?next=${here()}">Masuk</a>`) };
  const u = S.me, pm = u.peran === 'pemilik', qp = new URLSearchParams(location.search), next = qp.get('next'); let tab = qp.get('tab') || 'profil';
  const tabs = [['profil', 'Profil'], ['keamanan', 'Keamanan'], pm ? ['pengaturan', 'Pengaturan'] : ['poin', 'KostPoin']];
  const html = `<section class="wrap page"><h1>Akun Saya</h1><p class="sub">${esc(u.email)} · <span class="role-tag ${u.peran}" style="display:inline-block">${pm ? 'Pemilik kost' : 'Pencari kost'}</span></p><div class="tabs">${tabs.map(([k, l]) => `<button data-t="${k}">${l}</button>`).join('')}</div><div id="tc"></div></section>`;
  return { html, title: 'Akun Saya', mount() {
    const c = $('#tc'); const draw = async () => {
      $$('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
      if (tab === 'profil') {
        c.innerHTML = `<form class="box" id="f" style="width:min(640px,100%);margin-top:18px">${pm || u.profilLengkap ? '' : `<div class="info">${ic('info', 14)}<span>Lengkapi <b>status</b> dan <b>kampus</b> Anda agar bisa survei dan mengajukan sewa.</span></div>`}<div id="e"></div>
        <div class="row2"><label class="fld">Nama lengkap<input class="inp" name="nama" required value="${esc(u.nama)}"></label><label class="fld">Nomor HP / WhatsApp<input class="inp" name="hp" required value="${esc(u.hp)}"></label></div>
        ${pm ? '' : `<div class="row2"><label class="fld">Saya adalah<select class="inp" name="status"><option value="">Pilih…</option>${['Mahasiswa', 'Karyawan', 'Lainnya'].map(s => `<option ${u.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select></label><label class="fld">Kampus / instansi<input class="inp" name="kampus" list="kl" required placeholder="Mis. Universitas Pamulang" value="${esc(u.kampus)}"><datalist id="kl"><option>Universitas Pamulang</option></datalist></label></div>
        <div class="row2"><label class="fld">Jurusan / posisi<input class="inp" name="jurusan" value="${esc(u.jurusan)}" placeholder="Mis. Teknik Informatika"></label><label class="fld">Semester (opsional)<input class="inp" name="semester" value="${esc(u.semester)}" placeholder="Mis. 5"></label></div>
        <label class="fld">Tentang saya (opsional)<textarea class="inp" name="tentang" rows="3" maxlength="300" placeholder="Mis. tidak merokok, biasa pulang sebelum jam 10 malam">${esc(u.tentang)}</textarea></label>`}
        <button class="btn pri">Simpan profil</button></form>`;
        $('#f').onsubmit = async e => { e.preventDefault(); try { const d = await api('/profil', { method: 'PUT', body: Object.fromEntries(new FormData(e.target)) }); S.me = d.user; window.KH.refreshHeader(); toast('Profil disimpan'); if (next && next.startsWith('/')) go(next); } catch (er) { $('#e').innerHTML = `<div class="err">${esc(er.message)}</div>`; } };
      }
      if (tab === 'keamanan') {
        c.innerHTML = `<form class="box" id="f" style="width:min(520px,100%);margin-top:18px"><h2 style="font-size:18px;margin-bottom:10px">${ic('lock', 16)} Ganti kata sandi</h2><div id="e"></div><label class="fld">Kata sandi lama<input class="inp" type="password" name="lama" required autocomplete="current-password"></label><label class="fld">Kata sandi baru (min. 6 karakter)<input class="inp" type="password" name="baru" required minlength="6" autocomplete="new-password"></label><label class="fld">Ulangi kata sandi baru<input class="inp" type="password" name="ulang" required autocomplete="new-password"></label><button class="btn pri">Simpan kata sandi</button><p class="fine" style="text-align:left;margin-top:10px">Perangkat lain yang sedang masuk akan keluar otomatis.</p></form><div style="margin-top:16px"><button class="btn bad" id="lo">Keluar dari akun</button></div>`;
        $('#f').onsubmit = async e => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); if (f.baru !== f.ulang) return $('#e').innerHTML = `<div class="err">Kata sandi baru tidak sama</div>`; try { await api('/akun/sandi', { method: 'POST', body: { lama: f.lama, baru: f.baru } }); toast('Kata sandi diperbarui'); e.target.reset(); $('#e').innerHTML = ''; } catch (er) { $('#e').innerHTML = `<div class="err">${esc(er.message)}</div>`; } };
        $('#lo').onclick = async () => { await api('/keluar', { method: 'POST', body: {} }); S.me = null; S.unread = 0; S.badge = {}; toast('Anda sudah keluar'); go('/'); };
      }
      if (tab === 'pengaturan') {
        const d = await api('/penghuni'); c.innerHTML = `<div style="width:min(680px,100%);margin-top:18px"><div class="set"><div><b>Pengingat pembayaran otomatis</b><small>Chat pengingat dikirim ke penghuni 3 hari sebelum jatuh tempo, lalu tiap 3 hari selama terlambat. Penghuni juga diberi tahu 14 hari sebelum sewa berakhir.</small></div><label class="sw"><input type="checkbox" id="ap" ${d.autoPengingat ? 'checked' : ''}><i></i></label></div><p class="sub">Pengingat manual tetap bisa dikirim kapan saja dari menu Penghuni.</p></div>`;
        $('#ap').onchange = async e => { try { const r = await api('/pengaturan', { method: 'PUT', body: { autoPengingat: e.target.checked } }); toast(e.target.checked ? `Pengingat otomatis aktif${r.terkirim ? ` — ${r.terkirim} pengingat langsung terkirim` : ''}` : 'Pengingat otomatis dimatikan'); } catch (er) { toast(er.message, 1); e.target.checked = !e.target.checked; } };
      }
      if (tab === 'poin') {
        const d = await api('/poin'); const cost = { 25000: 50, 50000: 100 };
        c.innerHTML = `<div style="width:min(760px,100%);margin-top:18px"><div class="poin"><div><p>KostPoin Anda</p><b class="n">${d.poin}</b></div><div style="flex:1;min-width:220px"><p>Dapatkan poin dari: lengkapi profil (+10), survei kost selesai (+20), tulis ulasan (+10), bayar tepat waktu (+10). Tukar poin dengan voucher potongan tagihan.</p></div></div>
        <h3 class="sech">Tukar voucher</h3><div class="set" style="margin-top:10px">${Object.entries(cost).map(([n, c2]) => `<div><b>Potongan ${rp(n)}</b><small>${c2} poin</small></div><button class="btn ${d.poin >= c2 ? 'pri' : ''} sm" data-tk="${n}" ${d.poin >= c2 ? '' : 'disabled'}>${ic('gift', 14)} Tukar</button>`).join('<span style="width:20px"></span>')}</div>
        <h3 class="sech">Voucher saya</h3>${d.voucher.length ? d.voucher.slice().reverse().map(v => `<div class="vc ${v.terpakai ? 'pakai' : ''}">${ic('gift', 20)}<div><b>${rp(v.nominal)}</b><br><small>Kode ${esc(v.kode)} · ${v.terpakai ? 'sudah dipakai' : 'bisa dipakai saat bayar tagihan'}</small></div></div>`).join('') : '<p class="sub">Belum ada voucher.</p>'}
        <h3 class="sech">Riwayat poin</h3><div class="tgs">${d.riwayat.length ? d.riwayat.map(r => `<div class="tg"><div class="m"><b>${esc(r.ket)}</b><small>${tgl(r.at)}</small></div><b class="amt" style="color:var(--ok)">+${r.poin}</b></div>`).join('') : '<p class="sub">Belum ada poin.</p>'}</div></div>`;
        $$('[data-tk]').forEach(b => b.onclick = async () => { try { await api('/poin/tukar', { method: 'POST', body: { nominal: b.dataset.tk } }); toast('Voucher berhasil ditukar'); draw(); } catch (er) { toast(er.message, 1); } });
      }
    };
    $('.tabs').onclick = e => { const b = e.target.closest('button'); if (b) { tab = b.dataset.t; history.replaceState({}, '', '/profil?tab=' + tab); draw(); } };
    draw();
  } };
}]);

// ---------- Bantuan & FAQ ----------
S.routes.push([/^\/bantuan$/, async () => {
  const Q = (q, a) => `<details><summary>${q}</summary>${a.startsWith('<ul') ? a : `<p>${a}</p>`}</details>`;
  const html = `<section class="wrap page"><h1>Bantuan & FAQ</h1><p class="sub">Panduan singkat mencari kost dengan aman dan mengelola sewa di KostHub.</p>
  <div class="tips"><div class="tip"><i>${ic('msg', 18)}</i><div><b>1. Chat dulu</b><p>Tanyakan ketersediaan, biaya listrik, dan aturan lewat tombol Chat pemilik sebelum datang.</p></div></div><div class="tip"><i>${ic('cal', 18)}</i><div><b>2. Survei langsung</b><p>Jadwalkan survei, cek kamar, kamar mandi, air, dan keamanan lingkungan sebelum membayar.</p></div></div><div class="tip"><i>${ic('shield', 18)}</i><div><b>3. Bayar lewat KostHub</b><p>Kirim bukti dan pantau status di Riwayat Sewa › Pembayaran. Hindari transfer ke rekening yang tidak jelas.</p></div></div></div>
  <h3 class="sech">Untuk pencari kost</h3><div class="faq">
  ${Q('Bagaimana cara menyewa kost?', '<ul><li>Cari kost dan bandingkan.</li><li>Chat pemilik, lalu jadwalkan survei (disarankan).</li><li>Ajukan sewa dengan memilih periode dan tanggal masuk.</li><li>Setelah pemilik menyetujui, tagihan pertama muncul di Riwayat Sewa › Pembayaran.</li></ul>')}
  ${Q('Kenapa saya diminta melengkapi profil?', 'Pemilik melihat status, kampus, dan jurusan Anda saat survei atau pengajuan sewa agar bisa mengenal calon penghuni. Isi sekali di menu Akun.')}
  ${Q('Bagaimana cara membayar tagihan?', 'Buka Riwayat Sewa › Pembayaran, pilih tagihan, pilih metode, dan kirim bukti. Pembayaran di KostHub bersifat simulasi: Anda membayar langsung ke pemilik, lalu pemilik mengonfirmasi bukti Anda hingga statusnya lunas.')}
  ${Q('Apa itu KostPoin dan voucher?', 'Poin didapat dari melengkapi profil, survei, ulasan, dan membayar tepat waktu. Tukar poin dengan voucher yang memotong tagihan saat Anda membayar. Lihat di Akun › KostPoin.')}
  ${Q('Bagaimana memperpanjang sewa?', 'Di Riwayat Sewa › Status Pengajuan, tekan Perpanjang sewa pada sewa yang sedang berjalan. Pemilik mengonfirmasi, lalu tagihan perpanjangan dibuat otomatis.')}
  ${Q('Siapa yang bisa menulis ulasan?', 'Penghuni dan pencari yang sudah survei ke kost tersebut, satu ulasan per kost, agar ulasan tetap dapat dipercaya.')}</div>
  <h3 class="sech">Untuk pemilik kost</h3><div class="faq">
  ${Q('Bagaimana menyetujui pengajuan sewa?', 'Di Dashboard › Pengajuan Sewa, tekan Setujui dan pilih nomor kamar. Kamar langsung berstatus terisi dan tagihan pertama dibuat otomatis.')}
  ${Q('Bagaimana mengelola kamar per unit?', 'Dashboard › Kamar: setiap kamar punya status Kosong, Terisi, atau Perbaikan. Untuk penghuni di luar KostHub, tandai kamar sebagai Terisi dan isi nama penghuninya.')}
  ${Q('Bagaimana menagih penghuni?', 'Menu Penghuni menampilkan status tagihan tiap penghuni. Tekan Ingatkan bayar untuk mengirim chat pengingat, atau aktifkan pengingat otomatis di Akun › Pengaturan.')}
  ${Q('Bagaimana mengonfirmasi pembayaran?', 'Jika penghuni mengirim bukti, tombol Konfirmasi muncul di Penghuni. Anda juga bisa menolak bukti dengan alasan atau mencatat pembayaran tunai.')}
  ${Q('Di mana melihat laporan?', 'Menu Laporan berisi okupansi, pendapatan 6 bulan, tunggakan, proyeksi, dan performa tiap listing. Data pembayaran bisa diunduh sebagai CSV.')}</div>
  <h3 class="sech">Keamanan</h3><div class="faq">
  ${Q('Tips menghindari penipuan kost', '<ul><li>Jangan transfer sebelum survei atau melihat kamar secara langsung.</li><li>Pastikan nama pemilik di KostHub sama dengan yang Anda temui.</li><li>Waspadai harga jauh di bawah pasaran.</li><li>Simpan bukti pembayaran dan tagihan.</li></ul>')}
  ${Q('Apakah data saya aman?', 'Kata sandi disimpan dalam bentuk hash dan sesi memakai cookie HttpOnly. Ini adalah proyek demo; jangan memasukkan data sensitif asli.')}</div></section>`;
  return { html, title: 'Bantuan & FAQ' };
}]);

// ---------- Favorit ----------
S.routes.push([/^\/favorit$/, async () => {
  if (!S.me) return { title: 'Favorit', html: gate('heart', 'Masuk untuk melihat kost favorit', 'Simpan kost yang Anda taksir dan bandingkan nanti.', `<a data-link class="btn pri" href="/masuk?next=${here()}">Masuk</a>`) };
  if (S.me.peran === 'pemilik') return { title: 'Favorit', html: gate('heart', 'Favorit untuk pencari kost', 'Akun pemilik tidak menyimpan favorit.', `<a data-link class="btn pri" href="/kelola">Dashboard</a>`) };
  const { kost } = await api('/favorit');
  return { title: 'Kost Favorit', html: `<section class="wrap page"><h1>Kost Favorit</h1><p class="sub">${kost.length} kost tersimpan.</p>${kost.length ? `<div class="grid2" style="margin-top:20px">${kost.map(card).join('')}</div>` : `<div class="empty" style="margin-top:20px">${ic('heart', 28)}<h3>Belum ada favorit</h3><p>Tekan ikon hati di kartu kost untuk menyimpannya.</p><a data-link class="btn pri" style="margin-top:12px" href="/kost">Cari Kost</a></div>`}</section>` };
}]);

// ---------- Bandingkan ----------
S.routes.push([/^\/bandingkan$/, async () => {
  const ids = (new URLSearchParams(location.search).get('ids') || '').split(',').filter(Boolean).slice(0, 3);
  if (ids.length < 2) return { title: 'Bandingkan', html: `<section class="wrap page"><h1>Bandingkan Kost</h1><div class="empty" style="margin-top:20px">${ic('cmp', 28)}<h3>Pilih minimal 2 kost</h3><p>Centang "Bandingkan" di kartu kost, lalu buka halaman ini.</p><a data-link class="btn pri" style="margin-top:12px" href="/kost">Cari Kost</a></div></section>` };
  const { kost: all } = await api('/kost?ids=' + ids.join(',')), L = ids.map(i => all.find(k => k.id === i)).filter(Boolean);
  const minH = Math.min(...L.map(k => k.harga)), minJ = Math.min(...L.map(k => k.jarakM)), maxR = Math.max(...L.map(k => k.ratingAvg));
  const fasAll = [...new Set(L.flatMap(k => k.fasilitas))], tr = (lab, f) => `<tr><th>${lab}</th>${L.map(k => `<td>${f(k)}</td>`).join('')}</tr>`;
  const html = `<section class="wrap page"><h1>Bandingkan Kost</h1><p class="sub">Keunggulan tiap kolom ditandai warna oranye.</p><div class="cmpw"><table class="cmpt"><thead><tr><th></th>${L.map(k => `<td><a data-link href="/kost/${k.id}"><img src="${photos(k)[0]}" alt=""><b>${esc(k.nama)}</b></a><div class="bgs">${badgeHtml(k, 1)}</div></td>`).join('')}</tr></thead><tbody>
  ${tr('Rating', k => `<span class="${k.ratingAvg === maxR && maxR ? 'best' : ''}">${stars(k.ratingAvg, k.ratingN)}</span>`)}${tr('Tipe', k => k.tipe)}${tr('Kampus', k => esc(k.kampus))}
  ${tr('Harga bulanan', k => `<b class="${k.harga === minH ? 'best' : ''}">${rp(k.harga)}</b>`)}${tr('Periode tersedia', k => periodeOpts(k).map(o => `<div>${o.label}: ${rp(o.harga)}</div>`).join(''))}${tr('Deposit', k => k.deposit ? rp(k.deposit) : 'Tanpa deposit')}
  ${tr('Jarak ke kampus', k => `<span class="${k.jarakM === minJ ? 'best' : ''}">${jarak(k.jarakM)}</span>`)}${tr('Kamar tersedia', k => `${k.sisa} dari ${k.kamarTotal}`)}${tr('Listrik', k => esc(k.biaya?.listrik || '–'))}${tr('Air', k => esc(k.biaya?.air || '–'))}
  ${fasAll.map(f => tr(f, k => k.fasilitas.includes(f) ? `<span class="yes">${ic('check', 16)}</span>` : '<span class="no">–</span>')).join('')}${tr('Aturan', k => `<ul class="rl">${k.aturan.map(a => `<li>${esc(a)}</li>`).join('')}</ul>`)}
  </tbody></table></div></section>`;
  return { html, title: 'Bandingkan Kost' };
}]);
})();
