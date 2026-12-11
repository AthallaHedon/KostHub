/* KostHub — dashboard pemilik (/kelola) dan CRM pemilik ↔ calon penyewa/penghuni (/pesan) */
(() => {
'use strict';
const { S, $, $$, esc, rp, tgl, jam, tambahBulan, SLOTS, photoMeta, photos, ic, api, toast, modal, KAMPUS, TIPE, FAS, go, gate, PERIODE, periodeText, profilChips, wa, stars } = window.KH;
const here = () => encodeURIComponent(location.pathname + location.search);
const bintang = n => [1, 2, 3, 4, 5].map(i => `<span class="${i <= n ? 'f' : ''}">${ic('star', 14)}</span>`).join('');

// ================= /kelola =================
S.routes.push([/^\/kelola$/, async () => {
  if (!S.me) return { title: 'Kelola Kost Belum Masuk', html: gate('building', 'Masuk untuk mengelola kost Anda', 'Dashboard pemilik dipakai untuk memasang listing, mengatur ketersediaan kamar, dan menyetujui pengajuan sewa dari mahasiswa.', `<a data-link class="btn pri" href="/masuk?next=${here()}">Masuk</a><a data-link class="btn" href="/daftar?peran=pemilik">Daftar Pemilik Kost</a>`) };
  if (S.me.peran !== 'pemilik') return { title: 'Kelola Kost', html: gate('building', 'Dashboard ini khusus pemilik kost', 'Akun Anda terdaftar sebagai pencari kost. Untuk memasang dan mengelola kost, daftar akun pemilik dengan email lain.', `<a data-link class="btn pri" href="/kost">Cari Kost</a><a data-link class="btn" href="/riwayat-sewa">Riwayat Sewa</a>`) };
  let kk = '', D = await api('/kelola'), tab = new URLSearchParams(location.search).get('tab') || 'pengajuan', filt = 'menunggu', sfilt = 'menunggu';
  const SL = { menunggu: 'Menunggu', disetujui: 'Disetujui', ditolak: 'Ditolak', dibatalkan: 'Dibatalkan', selesai: 'Selesai' };
  const html = `<section class="wrap page"><div class="bar" style="margin-top:0"><div><h1>Dashboard Pemilik</h1><p class="sub">Kelola listing, survei, pengajuan sewa, dan ulasan. Penghuni & pembayaran ada di menu <a data-link href="/penghuni" style="color:var(--or);font-weight:700">Penghuni</a>.</p></div><button class="btn pri" id="new">${ic('plus', 15)} Pasang Kost</button></div>
  <div class="kpis" id="kp"></div><div class="tabs" id="tb"></div><div id="tc"></div></section>`;
  return { html, title: 'Kelola Kost', mount() {
    const reload = async () => { D = await api('/kelola'); draw(); };
    const kpis = () => { const s = D.stats; $('#kp').innerHTML = [['Kost terpasang', s.totalKost], ['Kamar tersedia', s.kamarTersedia], ['Pengajuan menunggu', s.menunggu, s.menunggu], ['Survei menunggu', s.surveiMenunggu, s.surveiMenunggu], ['Penghuni aktif', s.penghuni], ['Tagihan terlambat', s.tagihanTerlambat, s.tagihanTerlambat], ['Bayar perlu konfirmasi', s.tagihanMenunggu, s.tagihanMenunggu], ['Pesan belum dibaca', s.pesanBaru, s.pesanBaru], ['Ulasan belum dibalas', s.ulasanBaru, s.ulasanBaru]].map(([l, v, h]) => `<div class="kpi ${h ? 'hl' : ''}"><b>${v}</b><span>${l}</span></div>`).join(''); };
    const draw = () => {
      kpis(); const s = D.stats;
      $('#tb').innerHTML = [['pengajuan', 'Pengajuan Sewa', s.menunggu], ['survei', 'Jadwal Survei', s.surveiMenunggu], ['kost', 'Kost Saya'], ['kamar', 'Kamar'], ['ulasan', 'Ulasan', s.ulasanBaru], ['info', 'Pengumuman']].map(([k, l, n]) => `<button data-t="${k}" class="${tab === k ? 'on' : ''}">${l}${n ? ` <b class="dot-badge">${n}</b>` : ''}</button>`).join('');
      ({ pengajuan: vPengajuan, survei: vSurvei, kost: vKost, kamar: vKamar, ulasan: vUlasan, info: vInfo })[tab]();
    };
    $('#tb').onclick = e => { const b = e.target.closest('button'); if (b) { tab = b.dataset.t; draw(); } };
    $('#new').onclick = () => formKost(null, reload);
    const alasanModal = (judul, url, okTxt) => modal(`<h3>${judul}</h3><p class="sub">Beri alasan singkat agar pencari paham (opsional).</p><textarea class="inp" id="al" rows="3" maxlength="200"></textarea><div class="acts"><button class="btn" data-close>Batal</button><button class="btn bad" id="y">${okTxt}</button></div>`, (o, close) => {
      $('#y', o).onclick = async () => { try { await api(url, { method: 'POST', body: { alasan: $('#al', o).value } }); close(); toast('Berhasil'); reload(); } catch (er) { toast(er.message, 1); } };
    });
    const post = async (url, msg, body = {}) => { try { await api(url, { method: 'POST', body }); toast(msg); reload(); } catch (er) { toast(er.message, 1); } };

    function vPengajuan() {
      const L = D.pengajuan.filter(b => filt === 'semua' || b.status === filt);
      $('#tc').innerHTML = `<div class="bar"><div class="seg">${['menunggu', 'disetujui', 'ditolak', 'semua'].map(f => `<button data-f="${f}" class="${filt === f ? 'on' : ''}">${f === 'semua' ? 'Semua' : SL[f]} (${f === 'semua' ? D.pengajuan.length : D.pengajuan.filter(b => b.status === f).length})</button>`).join('')}</div></div>
      ${L.length ? L.map(b => `<div class="rc2"><div class="m"><span class="st st-${b.status}">${SL[b.status]}</span><h3 style="margin-top:8px">${esc(b.pencari.nama)} <span style="font-weight:500;color:var(--mut)">→ ${esc(b.kost.nama)}</span></h3>
      <div class="pchip">${profilChips(b.pencari.profil)}</div>
      <div class="meta"><span>${ic('cal', 13)} ${tgl(b.tanggalMasuk)} – ${tgl(b.tanggalAkhir)} (${periodeText(b.periode, b.jumlah)})</span><span>Total awal ${rp(b.rincian.total)}</span><a href="${wa(b.pencari.hp)}" target="_blank" rel="noopener">${ic('msg', 13)} ${esc(b.pencari.hp)}</a></div>
      ${b.pencari.profil.tentang ? `<div class="q">Tentang pencari: ${esc(b.pencari.profil.tentang)}</div>` : ''}${b.catatan ? `<div class="q">“${esc(b.catatan)}”</div>` : ''}${b.alasan ? `<div class="q">Alasan penolakan: ${esc(b.alasan)}</div>` : ''}</div>
      <div class="act">${b.status === 'menunggu' ? `<button class="btn ok sm" data-ok="${b.id}" ${b.kost.kamarTersedia < 1 ? 'disabled title="Kamar penuh"' : ''}>${ic('check', 14)} Setujui</button><button class="btn bad sm" data-no="${b.id}">Tolak</button>` : ''}
      ${b.status === 'disetujui' ? `<a data-link class="btn pri sm" href="/pesan?b=${b.id}">${ic('msg', 14)} Hubungi</a><button class="btn bad sm" data-end="${b.id}">Akhiri sewa</button>` : ''}</div></div>`).join('')
      : `<div class="empty" style="margin-top:16px">${ic('clip', 28)}<h3>Tidak ada pengajuan ${filt === 'semua' ? '' : SL[filt].toLowerCase()}</h3><p>Pengajuan baru dari mahasiswa akan muncul di sini.</p></div>`}`;
      $('#tc').onclick = e => {
        const f = e.target.closest('[data-f]'); if (f) { filt = f.dataset.f; return vPengajuan(); }
        const ok = e.target.closest('[data-ok]'), no = e.target.closest('[data-no]'), en = e.target.closest('[data-end]');
        if (ok) { const bk = D.pengajuan.find(x => x.id === ok.dataset.ok), ks = D.kost.find(x => x.id === bk.kost.id), kosong = ks.unit.filter(x => x.status === 'kosong');
          modal(`<h3>Setujui pengajuan</h3><p class="sub">${esc(bk.pencari.nama)} → ${esc(bk.kost.nama)} · mulai ${tgl(bk.tanggalMasuk)}</p><label class="fld">Tempatkan di kamar<select class="inp" id="un">${kosong.map(x => `<option value="${esc(x.no)}">Kamar ${esc(x.no)}${x.catatan ? ' — ' + esc(x.catatan) : ''}</option>`).join('')}</select></label><div class="info">${ic('info', 14)}<span>Kamar langsung berstatus terisi dan tagihan pertama dibuat otomatis.</span></div><div class="acts"><button class="btn" data-close>Batal</button><button class="btn ok" id="y">${ic('check', 14)} Setujui</button></div>`, (o, close) => { $('#y', o).onclick = () => { close(); post(`/booking/${bk.id}/setujui`, 'Pengajuan disetujui, kamar ditetapkan', { unitNo: $('#un', o).value }); }; }); }
        if (no) alasanModal('Tolak pengajuan', `/booking/${no.dataset.no}/tolak`, 'Tolak pengajuan');
        if (en) modal(`<h3>Akhiri masa sewa?</h3><p class="sub">Kamar akan kembali tersedia dan percakapan menjadi hanya-baca.</p><div class="acts"><button class="btn" data-close>Batal</button><button class="btn bad" id="y">Akhiri sewa</button></div>`, (o, close) => { $('#y', o).onclick = () => { close(); post(`/booking/${en.dataset.end}/akhiri`, 'Sewa diakhiri, kamar kembali tersedia'); }; });
      };
    }
    function vSurvei() {
      const L = D.survei.filter(s => sfilt === 'semua' || s.status === sfilt);
      $('#tc').innerHTML = `<div class="bar"><div class="seg">${['menunggu', 'disetujui', 'selesai', 'semua'].map(f => `<button data-f="${f}" class="${sfilt === f ? 'on' : ''}">${f === 'semua' ? 'Semua' : f === 'selesai' ? 'Sudah survei' : SL[f]} (${f === 'semua' ? D.survei.length : D.survei.filter(s => s.status === f).length})</button>`).join('')}</div></div>
      ${L.length ? L.map(s => `<div class="rc2"><div class="m"><span class="st st-${s.status}">${s.status === 'selesai' ? 'Sudah survei' : SL[s.status]}</span><h3 style="margin-top:8px">${esc(s.pencari.nama)} <span style="font-weight:500;color:var(--mut)">→ ${esc(s.kost.nama)}</span></h3><div class="pchip">${profilChips(s.pencari.profil)}</div>
      <div class="meta"><span>${ic('cal', 13)} ${tgl(s.tanggal)} · ${s.jam} WIB</span><a href="${wa(s.pencari.hp)}" target="_blank" rel="noopener">${ic('msg', 13)} ${esc(s.pencari.hp)}</a></div>${s.catatan ? `<div class="q">“${esc(s.catatan)}”</div>` : ''}${s.alasan ? `<div class="q">Alasan penolakan: ${esc(s.alasan)}</div>` : ''}</div>
      <div class="act">${s.status === 'menunggu' ? `<button class="btn ok sm" data-sok="${s.id}">${ic('check', 14)} Setujui jadwal</button><button class="btn bad sm" data-sno="${s.id}">Tolak</button>` : ''}${s.status === 'disetujui' ? `<button class="btn pri sm" data-sdone="${s.id}">${ic('check', 14)} Tandai sudah survei</button>` : ''}</div></div>`).join('')
      : `<div class="empty" style="margin-top:16px">${ic('cal', 28)}<h3>Belum ada jadwal survei</h3><p>Calon penyewa menjadwalkan survei dari halaman detail kost Anda.</p></div>`}`;
      $('#tc').onclick = e => {
        const f = e.target.closest('[data-f]'); if (f) { sfilt = f.dataset.f; return vSurvei(); }
        const a = e.target.closest('[data-sok]'), n = e.target.closest('[data-sno]'), d = e.target.closest('[data-sdone]');
        if (a) post(`/survei/${a.dataset.sok}/setujui`, 'Jadwal survei disetujui'); if (d) post(`/survei/${d.dataset.sdone}/selesai`, 'Ditandai sudah survei — penyewa kini bisa memberi ulasan');
        if (n) alasanModal('Tolak jadwal survei', `/survei/${n.dataset.sno}/tolak`, 'Tolak jadwal');
      };
    }
    function vKamar() {
      if (!D.kost.length) { $('#tc').innerHTML = `<div class="empty" style="margin-top:16px">${ic('building', 28)}<h3>Pasang kost dulu</h3></div>`; return; }
      if (!D.kost.some(x => x.id === kk)) kk = D.kost[0].id; const k = D.kost.find(x => x.id === kk), cnt = s => k.unit.filter(x => x.status === s).length;
      $('#tc').innerHTML = `<div class="bar"><select class="inp" id="ksel" style="width:auto;max-width:100%">${D.kost.map(x => `<option value="${x.id}" ${x.id === kk ? 'selected' : ''}>${esc(x.nama)}</option>`).join('')}</select><div class="leg"><span><i style="background:#3d9a63"></i>Kosong ${cnt('kosong')}</span><span><i style="background:#2f5fe0"></i>Terisi ${cnt('terisi')}</span><span><i style="background:#d9a100"></i>Perbaikan ${cnt('perbaikan')}</span></div></div>
      <div class="ugrid">${k.unit.map(x => `<button class="ut ${x.status}" data-u="${esc(x.no)}"><b>${esc(x.no)}</b><small>${x.status === 'kosong' ? 'Kosong' : x.status === 'perbaikan' ? 'Perbaikan' : esc(x.bookingId ? (D.pengajuan.find(p => p.id === x.bookingId) || { pencari: { nama: 'Penghuni' } }).pencari.nama : x.penghuni || 'Terisi')}</small>${x.bookingId ? '<small style="color:var(--or)">via KostHub</small>' : x.catatan ? `<small>${esc(x.catatan)}</small>` : ''}</button>`).join('')}<button class="ut tambah" id="addu">${ic('plus', 18)}<small>Tambah kamar</small></button></div>`;
      $('#ksel').onchange = e => { kk = e.target.value; vKamar(); };
      $('#addu').onclick = () => modal(`<h3>Tambah kamar</h3><p class="sub">${esc(k.nama)}</p><div id="e"></div><label class="fld">Nomor / nama kamar<input class="inp" id="no" maxlength="12" placeholder="Mis. C1"></label><div class="acts"><button class="btn" data-close>Batal</button><button class="btn pri" id="y">Tambah</button></div>`, (o, close) => { $('#y', o).onclick = async () => { try { await api(`/kost/${k.id}/unit`, { method: 'POST', body: { no: $('#no', o).value } }); close(); toast('Kamar ditambahkan'); reload(); } catch (er) { $('#e', o).innerHTML = `<div class="err">${esc(er.message)}</div>`; } }; });
      $('#tc').onclick = e => { const ub = e.target.closest('[data-u]'); if (!ub) return; const x = k.unit.find(z => z.no === ub.dataset.u), pg = x.bookingId && D.pengajuan.find(p => p.id === x.bookingId);
        modal(`<h3>Kamar ${esc(x.no)}</h3><p class="sub">${esc(k.nama)}</p><div id="e"></div><label class="fld">Nomor / nama kamar<input class="inp" id="nb" maxlength="12" value="${esc(x.no)}"></label>
        ${x.bookingId ? `<div class="info">${ic('info', 14)}<span>Dihuni <b>${esc(pg ? pg.pencari.nama : 'penghuni KostHub')}</b>. Untuk mengosongkan kamar, akhiri sewa di menu <a data-link href="/penghuni" data-close style="color:var(--or);font-weight:700">Penghuni</a>.</span></div>` : `<label class="fld">Status<select class="inp" id="st"><option value="kosong" ${x.status === 'kosong' ? 'selected' : ''}>Kosong</option><option value="terisi" ${x.status === 'terisi' ? 'selected' : ''}>Terisi (penghuni di luar KostHub)</option><option value="perbaikan" ${x.status === 'perbaikan' ? 'selected' : ''}>Perbaikan</option></select></label><label class="fld" id="pw">Nama penghuni<input class="inp" id="ph" maxlength="60" value="${esc(x.penghuni || '')}"></label>`}
        <label class="fld">Catatan (opsional)<input class="inp" id="ct" maxlength="100" value="${esc(x.catatan || '')}" placeholder="Mis. AC rusak, menunggu teknisi"></label><div class="acts">${x.status === 'kosong' ? `<button class="btn bad" id="dl" style="margin-right:auto">Hapus kamar</button>` : ''}<button class="btn" data-close>Batal</button><button class="btn pri" id="y">Simpan</button></div>`, (o, close) => {
          const st = $('#st', o), pw = $('#pw', o), sync = () => { if (pw) pw.hidden = st.value !== 'terisi'; }; if (st) { st.onchange = sync; sync(); }
          $('#y', o).onclick = async () => { const body = { noBaru: $('#nb', o).value, catatan: $('#ct', o).value }; if (st) { body.status = st.value; body.penghuni = $('#ph', o).value; } try { await api(`/kost/${k.id}/unit/${encodeURIComponent(x.no)}`, { method: 'PUT', body }); close(); toast('Kamar diperbarui'); reload(); } catch (er) { $('#e', o).innerHTML = `<div class="err">${esc(er.message)}</div>`; } };
          const dl = $('#dl', o); if (dl) dl.onclick = async () => { try { await api(`/kost/${k.id}/unit/${encodeURIComponent(x.no)}`, { method: 'DELETE' }); close(); toast('Kamar dihapus'); reload(); } catch (er) { $('#e', o).innerHTML = `<div class="err">${esc(er.message)}</div>`; } };
        }); };
    }
    function vKost() {
      $('#tc').innerHTML = D.kost.length ? D.kost.map(k => `<div class="rc2"><img src="${window.KH.photos(k)[0]}" alt="" style="width:110px;height:84px;object-fit:cover;border-radius:12px"><div class="m"><span class="st ${k.aktif ? 'st-disetujui' : 'st-selesai'}">${k.aktif ? 'Tayang' : 'Disembunyikan'}</span> ${window.KH.badgeHtml(k)}
      <h3 style="margin-top:6px"><a data-link href="/kost/${k.id}">${esc(k.nama)}</a></h3><div class="meta"><span>${k.tipe}</span><span>${esc(k.kampus)}</span><span>${rp(k.harga)}/bulan</span><span>${stars(k.ratingAvg, k.ratingN)}</span></div>
      <div class="meta" style="align-items:center"><span><b>${k.unit.filter(x => x.status === 'terisi').length}</b> terisi</span><span><b style="color:var(--ok)">${k.kamarTersedia}</b> kosong</span><span><b>${k.unit.filter(x => x.status === 'perbaikan').length}</b> perbaikan</span><span>dari ${k.kamarTotal} kamar</span><button class="btn sm" data-kmr="${k.id}">Kelola kamar</button></div></div>
      <div class="act"><button class="btn sm" data-ft="${k.id}">${ic('gal', 14)} Atur foto (${photoMeta(k).filter(x => x.asli).length}/5)</button><button class="btn sm" data-e="${k.id}">Edit</button><button class="btn sm" data-h="${k.id}">${k.aktif ? 'Sembunyikan' : 'Tayangkan'}</button></div></div>`).join('')
        : `<div class="empty" style="margin-top:16px">${ic('building', 28)}<h3>Anda belum memasang kost</h3><p>Pasang listing pertama Anda — gratis dan langsung tayang.</p><button class="btn pri" id="n2" style="margin-top:12px">${ic('plus', 15)} Pasang Kost</button></div>`;
      const n2 = $('#n2'); if (n2) n2.onclick = () => formKost(null, reload);
      $('#tc').onclick = async e => {
        const m = null, km = e.target.closest('[data-kmr]'), ed = e.target.closest('[data-e]'), h = e.target.closest('[data-h]'), ft = e.target.closest('[data-ft]');
        if (km) { kk = km.dataset.kmr; tab = 'kamar'; return draw(); }
        if (ft) return fotoModal(D.kost.find(x => x.id === ft.dataset.ft), reload);
        try {
          if (m) { const k = D.kost.find(x => x.id === m.dataset.m); await api('/kost/' + k.id, { method: 'PUT', body: { kamarTersedia: k.kamarTersedia + +m.dataset.d } }); reload(); }
          if (h) { const k = D.kost.find(x => x.id === h.dataset.h); await api('/kost/' + k.id, { method: 'PUT', body: { aktif: !k.aktif } }); reload(); }
        } catch (er) { toast(er.message, 1); }
        if (ed) formKost(D.kost.find(x => x.id === ed.dataset.e), reload);
      };
    }
    function vPenghuni() {
      const L = D.pengajuan.filter(b => b.status === 'disetujui');
      $('#tc').innerHTML = L.length ? L.map(b => `<div class="rc2"><div class="av" style="width:42px;height:42px">${esc(b.pencari.nama[0])}</div><div class="m"><h3>${esc(b.pencari.nama)}</h3><div class="pchip">${profilChips(b.pencari.profil)}</div><div class="meta"><span>${esc(b.kost.nama)}</span><span>${ic('cal', 13)} Sewa sampai ${tgl(b.tanggalAkhir)}</span>${b.catatanPemilik?.tag ? `<span class="st st-selesai">${esc(b.catatanPemilik.tag)}</span>` : ''}</div></div>
      <div class="act"><a class="btn sm" target="_blank" rel="noopener" href="${wa(b.pencari.hp)}">WhatsApp</a><a data-link class="btn pri sm" href="/pesan?b=${b.id}">${ic('msg', 14)} Buka percakapan</a></div></div>`).join('')
        : `<div class="empty" style="margin-top:16px">${ic('user', 28)}<h3>Belum ada penghuni aktif</h3><p>Setujui pengajuan sewa untuk mulai terhubung dengan penghuni.</p></div>`;
    }
    function vUlasan() {
      $('#tc').innerHTML = D.ulasan.length ? D.ulasan.map(r => `<div class="rc2" style="flex-direction:column;align-items:stretch"><div class="rv-h"><div class="av">${esc((r.nama || '?')[0])}</div><div><b>${esc(r.nama)}</b> <span class="jns">${esc(r.jenis)}</span><div class="stars-l">${bintang(r.rating)}</div></div><small>${esc(r.kost.nama)} · ${tgl(r.at)}</small></div><p style="margin:6px 0">${esc(r.teks)}</p>
      ${r.balasan ? `<div class="bal"><b>Balasan Anda</b>${esc(r.balasan.teks)}</div>` : `<div class="send"><input class="inp" data-bt="${r.id}" maxlength="400" placeholder="Tulis balasan untuk ${esc(r.nama)}…"><button class="btn pri sm" data-bs="${r.id}">Balas</button></div>`}</div>`).join('')
        : `<div class="empty" style="margin-top:16px">${ic('star', 28)}<h3>Belum ada ulasan</h3><p>Penghuni dan calon penyewa yang sudah survei dapat menulis ulasan.</p></div>`;
      $('#tc').onclick = async e => { const b = e.target.closest('[data-bs]'); if (!b) return; const t = $(`[data-bt="${b.dataset.bs}"]`).value; try { await api(`/ulasan/${b.dataset.bs}/balas`, { method: 'POST', body: { teks: t } }); toast('Balasan terkirim'); reload(); } catch (er) { toast(er.message, 1); } };
    }
    async function vInfo() {
      if (!D.kost.length) { $('#tc').innerHTML = `<div class="empty" style="margin-top:16px"><h3>Pasang kost dulu</h3><p>Pengumuman dikirim ke penghuni kost Anda.</p></div>`; return; }
      const ann = (await api('/pengumuman')).pengumuman.filter(a => a.milikSaya);
      $('#tc').innerHTML = `<form class="rc2" id="af" style="flex-direction:column;align-items:stretch"><h3>${ic('mega', 16)} Kirim pengumuman ke penghuni</h3><div class="row2"><label class="fld">Kost<select class="inp" name="kostId">${D.kost.map(k => `<option value="${k.id}">${esc(k.nama)}</option>`).join('')}</select></label><label class="fld">Judul<input class="inp" name="judul" required maxlength="80" placeholder="Mis. Air mati Sabtu pagi"></label></div><label class="fld">Isi pengumuman<textarea class="inp" name="isi" rows="3" required maxlength="600"></textarea></label><div><button class="btn pri">Kirim pengumuman</button></div></form>
      ${ann.map(a => `<div class="ann"><h4>${esc(a.judul)}<button class="btn bad sm" data-del="${a.id}">Hapus</button></h4><small>${esc(a.kost.nama)} · ${jam(a.at)}</small><p>${esc(a.isi)}</p></div>`).join('')}`;
      $('#af').onsubmit = async e => { e.preventDefault(); try { await api('/pengumuman', { method: 'POST', body: Object.fromEntries(new FormData(e.target)) }); toast('Pengumuman terkirim ke penghuni'); vInfo(); } catch (er) { toast(er.message, 1); } };
      $$('[data-del]').forEach(b => b.onclick = async () => { await api('/pengumuman/' + b.dataset.del, { method: 'DELETE' }); vInfo(); });
    }
    draw();
  } };
}]);

function formKost(k, done) {
  const v = k || { nama: '', tipe: 'Putra', kampus: KAMPUS[0], alamat: '', jarakM: 300, harga: 900000, kamarTotal: 10, kamarTersedia: 10, deskripsi: '', fasilitas: ['WiFi', 'Kasur', 'Lemari'], aturan: [], foto: [], deposit: 0, biaya: {}, hargaPeriode: {}, placeId: '', lat: '', lng: '' };
  const hp = v.hargaPeriode || {}, bi = v.biaya || {};
  modal(`<h3>${k ? 'Edit kost' : 'Pasang kost baru'}</h3><p class="sub">Informasi akurat membantu mahasiswa memutuskan lebih cepat.</p><div id="e"></div>
  <label class="fld">Nama kost<input class="inp" id="nama" value="${esc(v.nama)}" placeholder="Sesuai nama di Google Maps"></label>
  <div class="row2"><label class="fld">Tipe<select class="inp" id="tipe">${TIPE.map(t => `<option ${v.tipe === t ? 'selected' : ''}>${t}</option>`).join('')}</select></label><label class="fld">Kampus terdekat<select class="inp" id="kampus">${KAMPUS.map(t => `<option ${v.kampus === t ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>
  <label class="fld">Alamat<input class="inp" id="alamat" value="${esc(v.alamat)}" placeholder="Jl. …, Pamulang"></label>
  <div class="row2"><label class="fld">Harga bulanan (Rp)<input class="inp" id="harga" type="number" step="10000" value="${v.harga}"></label><label class="fld">Jarak ke kampus (meter)<input class="inp" id="jarakM" type="number" value="${v.jarakM}"></label></div>
  <div class="row2"><label class="fld">Total kamar<input class="inp" id="kamarTotal" type="number" min="1" value="${v.kamarTotal}"></label><div class="fld" style="align-self:end;font-weight:500;color:var(--mut);font-size:12px">Status tiap kamar (kosong / terisi / perbaikan) diatur di tab <b>Kamar</b>.</div></div>
  <h4 style="margin:14px 0 4px">Harga periode lain <small style="font-weight:500;color:var(--mut)">(kosongkan bila tidak tersedia)</small></h4>
  <div class="row2">${[['harian', 'Per hari'], ['mingguan', 'Per minggu'], ['tigabulan', 'Per 3 bulan'], ['enambulan', 'Per 6 bulan'], ['tahunan', 'Per tahun']].map(([p, l]) => `<label class="fld">${l} (Rp)<input class="inp" id="hp_${p}" type="number" step="1000" value="${hp[p] || ''}"></label>`).join('')}</div>
  <h4 style="margin:14px 0 4px">Rincian biaya</h4>
  <div class="row2"><label class="fld">Deposit (Rp)<input class="inp" id="deposit" type="number" step="10000" value="${v.deposit || 0}"></label><label class="fld">Listrik<input class="inp" id="b_listrik" value="${esc(bi.listrik || '')}" placeholder="Termasuk / Token sendiri"></label><label class="fld">Air<input class="inp" id="b_air" value="${esc(bi.air || '')}" placeholder="Termasuk"></label><label class="fld">Kebersihan<input class="inp" id="b_kebersihan" value="${esc(bi.kebersihan || '')}" placeholder="Rp 25.000 / bulan"></label></div>
  <label class="fld">Denda keterlambatan<input class="inp" id="b_denda" value="${esc(bi.denda || '')}" placeholder="Rp 10.000 / hari"></label>
  <label class="fld">Deskripsi<textarea class="inp" id="deskripsi" rows="3" maxlength="800">${esc(v.deskripsi)}</textarea></label>
  <div class="fld">Fasilitas<div class="chk" style="margin-top:6px">${FAS.map(f => `<label><input type="checkbox" value="${f}" ${v.fasilitas.includes(f) ? 'checked' : ''}><span>${f}</span></label>`).join('')}</div></div>
  <label class="fld">Aturan kost (satu per baris)<textarea class="inp" id="aturan" rows="3">${esc(v.aturan.join('\n'))}</textarea></label>
  <h4 style="margin:14px 0 4px">Lokasi (opsional)</h4>
  <div class="row2"><label class="fld">Latitude<input class="inp" id="lat" value="${v.lat ?? ''}" placeholder="-6.3443"></label><label class="fld">Longitude<input class="inp" id="lng" value="${v.lng ?? ''}" placeholder="106.7386"></label></div>
  <label class="fld">Google Place ID (untuk tombol "Buka di Google Maps")<input class="inp" id="placeId" value="${esc(v.placeId || '')}"></label>
  <div class="acts"><button class="btn" data-close>Batal</button><button class="btn pri" id="sv">${k ? 'Simpan perubahan' : 'Tayangkan kost'}</button></div>`, (o, close) => {
    $('#sv', o).onclick = async e => {
      const g = id => $('#' + id, o).value, lines = id => g(id).split('\n').map(s => s.trim()).filter(Boolean);
      const body = { nama: g('nama'), tipe: g('tipe'), kampus: g('kampus'), alamat: g('alamat'), harga: g('harga'), jarakM: g('jarakM'), kamarTotal: g('kamarTotal'), deskripsi: g('deskripsi'), fasilitas: $$('.chk input:checked', o).map(i => i.value), aturan: lines('aturan'), deposit: g('deposit'), placeId: g('placeId'), lat: g('lat'), lng: g('lng'),
        hargaPeriode: Object.fromEntries(['harian', 'mingguan', 'tigabulan', 'enambulan', 'tahunan'].map(p => [p, g('hp_' + p)])), biaya: { listrik: g('b_listrik'), air: g('b_air'), kebersihan: g('b_kebersihan'), denda: g('b_denda') } };
      e.target.disabled = true;
      try { await api(k ? '/kost/' + k.id : '/kost', { method: k ? 'PUT' : 'POST', body }); close(); toast(k ? 'Perubahan disimpan' : 'Kost berhasil ditayangkan'); done(); }
      catch (er) { $('#e', o).innerHTML = `<div class="err">${esc(er.message)}</div>`; e.target.disabled = false; o.querySelector('.md').scrollTo(0, 0); }
    };
  });
}

// ---------- Atur foto: 5 slot, unggah file atau ambil dari tautan gambar ----------
function kecilkan(file) {
  return new Promise((ok, no) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { const r = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * r); c.height = Math.round(img.height * r); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.88)); };
    img.onerror = () => { URL.revokeObjectURL(url); no(new Error('File bukan gambar yang bisa dibaca')); }; img.src = url;
  });
}
function fotoModal(k0, done) {
  let k = k0;
  modal(`<h3>Atur foto kost</h3><p class="sub">${esc(k.nama)} — 5 foto: 1 tampilan depan dan 4 foto kondisi kost. Slot kosong memakai ilustrasi.</p><div id="e"></div><div id="fs"></div><div class="acts"><button class="btn pri" data-close>Selesai</button></div>`, (o, close) => {
    const draw = () => { const ph = photos(k), pm = photoMeta(k);
      $('#fs', o).innerHTML = pm.map((x, i) => `<div class="fslot" data-s="${x.slot}"><img src="${ph[i]}" alt=""><div class="fb"><b>${x.label}</b><span class="${x.asli ? 'ok' : ''}">${x.asli ? 'Foto asli' : 'Ilustrasi'}</span>
        <div class="fa"><label class="btn sm">${ic('plus', 13)} Unggah<input type="file" accept="image/*" hidden data-up></label>${x.asli ? `<button class="btn sm bad" data-del>Hapus</button>` : ''}</div>
        <div class="fu"><input class="inp" placeholder="…atau tempel alamat gambar (https://…)" data-url><button class="btn sm" data-get>Ambil</button></div></div></div>`).join(''); };
    const simpan = async (slot, body, btn) => { if (btn) btn.disabled = true; try { const r = await api(`/kost/${k.id}/foto/${slot}`, { method: 'POST', body }); k = r.kost; $('#e', o).innerHTML = ''; toast('Foto tersimpan'); draw(); } catch (er) { $('#e', o).innerHTML = `<div class="err">${esc(er.message)}</div>`; if (btn) btn.disabled = false; } };
    $('#fs', o).onchange = async e => { const f = e.target.files && e.target.files[0], row = e.target.closest('.fslot'); if (!f || !e.target.matches('[data-up]')) return;
      try { await simpan(row.dataset.s, { data: await kecilkan(f) }); } catch (er) { $('#e', o).innerHTML = `<div class="err">${esc(er.message)}</div>`; } };
    $('#fs', o).onclick = async e => { const row = e.target.closest('.fslot'); if (!row) return; const slot = row.dataset.s;
      if (e.target.closest('[data-get]')) { const u = $('[data-url]', row).value.trim(); if (u) simpan(slot, { url: u }, e.target.closest('[data-get]')); }
      if (e.target.closest('[data-del]')) { try { k = (await api(`/kost/${k.id}/foto/${slot}`, { method: 'DELETE' })).kost; toast('Foto dihapus'); draw(); } catch (er) { toast(er.message, 1); } } };
    o.addEventListener('remove', () => 0); const obs = new MutationObserver(() => { if (!document.body.contains(o)) { obs.disconnect(); done(); } }); obs.observe(document.body, { childList: true });
    draw();
  });
}

// ================= /pesan (CRM) =================
S.routes.push([/^\/pesan$/, async () => {
  if (!S.me) return { title: 'Pesan Belum Masuk', html: gate('msg', 'Masuk untuk membuka pesan', 'Percakapan dengan pemilik, calon penyewa, atau penghuni kost tersimpan di sini.', `<a data-link class="btn pri" href="/masuk?next=${here()}">Masuk</a>`) };
  const qp = new URLSearchParams(location.search); let sel = qp.get('b'), top = 'chat', sub = 'chat', last = 0, cur = null, fj = 'semua', fk = '';
  const html = `<section class="wrap page"><h1>Pesan & Penghuni</h1><p class="sub">Tanya jawab calon penyewa, chat penghuni, laporan kerusakan, dan pengumuman — semua dalam satu tempat.</p>
  <div class="tabs"><button data-p="chat">Percakapan</button><button data-p="info">Pengumuman</button></div><div id="pv"></div></section>`;
  return { html, title: 'Pesan & Penghuni', mount() {
    const tabs = () => $$('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.p === top));
    $('.tabs').onclick = e => { const b = e.target.closest('button'); if (b) { top = b.dataset.p; tabs(); top === 'chat' ? chat() : info(); } };
    const T = { baru: 'Baru', diproses: 'Diproses', selesai: 'Selesai' };
    const lbl = r => r.peran === 'pemilik' ? (r.jenis === 'sewa' ? 'Penghuni Anda' : 'Calon penyewa') : r.jenis === 'sewa' ? 'Pemilik kost' : 'Pemilik kost · pertanyaan';
    const SV = { menunggu: 'menunggu konfirmasi', disetujui: 'disetujui', ditolak: 'ditolak', selesai: 'sudah survei', dibatalkan: 'dibatalkan' };

    async function chat() {
      S.timers.forEach(clearInterval); S.timers = [];
      const { ruang: semua } = await api('/crm'); const ruang = semua.filter(r => (fj === 'semua' || r.jenis === fj) && (!fk || r.kost.id === fk)); let ruangAll = semua;
      if (!semua.length) { $('#pv').innerHTML = `<div class="empty" style="margin-top:16px">${ic('msg', 28)}<h3>Belum ada percakapan</h3><p>Mulai dengan menekan "Tanya pemilik dulu" di halaman detail kost, atau tunggu pengajuan sewa disetujui.</p><a data-link class="btn pri" style="margin-top:12px" href="/kost">Cari Kost</a></div>`; return; }
      if (!ruang.some(r => r.id === sel) && ruang.length) sel = ruang[0].id;
      const pm = S.me.peran === 'pemilik', kosts = [...new Map(ruangAll.map(r => [r.kost.id, r.kost.nama]))], cnt = j => ruangAll.filter(r => j === 'semua' || r.jenis === j).reduce((n, r) => n + r.belumDibaca, 0);
      const fl = `<div class="rf"><div class="seg">${[['semua', 'Semua'], ['tanya', pm ? 'Calon penyewa' : 'Bertanya'], ['sewa', pm ? 'Penghuni' : 'Sewa']].map(([k, l]) => `<button data-fj="${k}" class="${fj === k ? 'on' : ''}">${l}${cnt(k) ? ` <b class="dot-badge">${cnt(k)}</b>` : ''}</button>`).join('')}</div>${kosts.length > 1 ? `<select class="inp" id="fk"><option value="">Semua kost</option>${kosts.map(([id, n]) => `<option value="${id}" ${fk === id ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>` : ''}</div>`;
      $('#pv').innerHTML = `<div class="crm"><div class="rl">${fl}${!ruang.length ? '<div class="empty" style="margin:12px;border:0">Tidak ada percakapan di filter ini.</div>' : ''}${ruang.map(r => `<button class="ri ${r.id === sel ? 'on' : ''}" data-r="${r.id}"><div class="av">${esc((r.lawan.nama || '?')[0])}</div><div class="t"><b>${esc(r.lawan.nama)}${r.belumDibaca ? `<span class="dot-badge">${r.belumDibaca}</span>` : ''}</b><small>${esc(r.kost.nama)}</small><small class="pr ${r.jenis}">${lbl(r)}${r.tiketTerbuka ? ` · ${r.tiketTerbuka} tiket` : ''}</small></div></button>`).join('')}</div><div class="th" id="th"></div></div>`;
      const fkS = $('#fk'); if (fkS) fkS.onchange = () => { fk = fkS.value; chat(); };
      $('.rl').onclick = e => { const fb = e.target.closest('[data-fj]'); if (fb) { fj = fb.dataset.fj; return chat(); } const b = e.target.closest('[data-r]'); if (b) { sel = b.dataset.r; sub = 'chat'; history.replaceState({}, '', '/pesan?b=' + sel); chat(); } };
      if (ruang.length) await thread(); else $('#th').innerHTML = `<div class="empty" style="margin:20px;border:0">${ic('msg', 28)}<h3>Pilih filter lain</h3></div>`; S.timers.push(setInterval(poll, 5000));
    }
    async function load() { cur = await api('/crm/' + sel); return cur; }
    async function thread() {
      const d = await load(), r = d.ruang, pm = r.peran === 'pemilik', sw = r.jenis === 'sewa', nt = d.tiket.filter(t => t.status !== 'selesai').length;
      $('#th').innerHTML = `<div class="th-h"><div class="av">${esc((r.lawan.nama || '?')[0])}</div><div class="t"><b>${esc(r.lawan.nama)}</b><small>${esc(r.kost.nama)} · ${sw ? `${pm ? 'penghuni sejak' : 'masuk'} ${tgl(r.tanggalMasuk)}${r.status === 'selesai' ? ' · sewa selesai' : ''}` : pm ? 'menanyakan kost ini' : 'pertanyaan Anda'}</small>${pm && !sw && r.lawan.profil ? `<div class="pchip" style="margin-top:4px">${profilChips(r.lawan.profil)}</div>` : ''}${d.survei ? `<small class="svc">${ic('cal', 12)} Survei ${tgl(d.survei.tanggal)} ${d.survei.jam} · ${SV[d.survei.status]}</small>` : ''}</div>${pm && d.tagihanBerikut && d.tagihanBerikut.status === 'belum' ? `<button class="btn pri sm" id="ingat">${ic('clock', 14)} Ingatkan bayar</button>` : ''}<a class="btn sm" target="_blank" rel="noopener" href="${wa(r.lawan.hp)}">WhatsApp</a><a data-link class="btn sm" href="/kost/${r.kost.id}">Lihat kost</a></div>
      ${pm && d.tagihanBerikut ? `<div class="tgb ${d.tagihanBerikut.terlambat ? 'late' : ''}">${ic('bolt', 13)} Tagihan berikutnya: <b>${esc(d.tagihanBerikut.ket)} · ${rp(d.tagihanBerikut.jumlah)}</b> · jatuh tempo ${tgl(d.tagihanBerikut.jatuhTempo)}${d.tagihanBerikut.terlambat ? ` <b>(terlambat ${d.tagihanBerikut.hariTelat} hari)</b>` : d.tagihanBerikut.status === 'menunggu' ? ' <b>(menunggu konfirmasi Anda — buka menu Penghuni)</b>' : ''}</div>` : ''}
      <div class="tabs" style="padding:0 12px;margin:0" id="st"><button data-s="chat">Chat</button>${sw ? `<button data-s="tiket">Tiket${nt ? ` (${nt})` : ''}</button>` : ''}${pm ? '<button data-s="catatan">Info & Catatan</button>' : ''}</div><div class="th-b" id="tbd"></div>`;
      $('#st').onclick = e => { const b = e.target.closest('button'); if (b) { sub = b.dataset.s; body(); } };
      const ing = $('#ingat'); if (ing) ing.onclick = async () => { try { await api(`/tagihan/${d.tagihanBerikut.id}/ingatkan`, { method: 'POST', body: {} }); toast('Pengingat pembayaran terkirim ke penghuni'); await thread(); } catch (er) { toast(er.message, 1); } };
      if (!$(`[data-s="${sub}"]`)) sub = 'chat'; body();
    }
    const msgsHtml = d => d.pesan.map(m => m.tipe === 'sistem' ? `<div class="sys">${esc(m.teks)} · ${jam(m.at)}</div>` : `<div class="bub ${m.saya ? 'me' : ''}">${m.otomatis ? `<span class="oto">${ic('clock', 11)} Pengingat pembayaran</span>` : ''}${esc(m.teks)}<time>${jam(m.at)}</time></div>`).join('') || '<div class="sys">Mulai percakapan dengan menulis pesan.</div>';
    function body() {
      const d = cur, r = d.ruang, pm = r.peran === 'pemilik', b = $('#tbd'); $$('#st button').forEach(x => x.classList.toggle('on', x.dataset.s === sub));
      if (sub === 'chat') {
        const qr = pm ? (r.jenis === 'sewa' ? ['Mohon lakukan pembayaran kost bulan ini ya', 'Perbaikan sudah dijadwalkan, mohon ditunggu', 'Terima kasih sudah menjaga kebersihan kost'] : ['Kamar masih tersedia, silakan jadwalkan survei lewat halaman kost', 'Listrik token sendiri, air sudah termasuk', 'Kami tunggu kedatangannya, terima kasih']) : (r.jenis === 'sewa' ? ['Izin ada tamu keluarga berkunjung', 'Ada fasilitas yang perlu diperbaiki', 'Saya ingin memperpanjang sewa'] : ['Boleh survei hari ini?', 'Apakah bisa bayar mingguan?', 'Parkir motornya muat berapa?']);
        b.innerHTML = `<div class="msgs" id="ms">${msgsHtml(d)}</div>${r.status !== 'selesai' ? `<div class="qr">${qr.map(q => `<button type="button" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div><form class="send" id="sf"><input class="inp" id="tx" maxlength="1000" placeholder="Tulis pesan…" autocomplete="off"><button class="btn pri">${ic('send', 15)} Kirim</button></form>` : '<p class="sub" style="margin-top:10px">Sewa sudah berakhir — percakapan hanya bisa dibaca.</p>'}`;
        const ms = $('#ms'); ms.scrollTop = ms.scrollHeight; last = d.pesan.length;
        $$('[data-q]', b).forEach(x => x.onclick = () => { $('#tx').value = x.dataset.q; $('#tx').focus(); });
        const sf = $('#sf'); if (sf) sf.onsubmit = async e => { e.preventDefault(); const t = $('#tx').value.trim(); if (!t) return; $('#tx').value = '';
          try { await api(`/crm/${sel}/pesan`, { method: 'POST', body: { teks: t } }); await load(); const m = $('#ms'); m.innerHTML = msgsHtml(cur); m.scrollTop = m.scrollHeight; last = cur.pesan.length; } catch (er) { toast(er.message, 1); } };
      } else if (sub === 'tiket') {
        b.innerHTML = `${r.peran === 'penghuni' && r.status === 'disetujui' ? `<form id="tf" class="tk" style="margin:0 0 6px"><h4>${ic('wrench', 15)} Laporkan masalah / permintaan</h4><div class="row2" style="margin-top:8px"><input class="inp" name="judul" required minlength="3" maxlength="80" placeholder="Mis. Keran kamar mandi bocor"><select class="inp" name="kategori"><option>Perbaikan</option><option>Kebersihan</option><option>Pembayaran</option><option>Lainnya</option></select></div><textarea class="inp" name="deskripsi" rows="2" maxlength="500" placeholder="Jelaskan singkat (opsional)" style="margin:8px 0"></textarea><button class="btn pri sm">Kirim tiket</button></form>` : ''}
        ${d.tiket.length ? d.tiket.map(t => `<div class="tk"><h4><span>${esc(t.judul)} <small style="color:var(--mut);font-weight:500">· ${esc(t.kategori)} · ${jam(t.dibuat)}</small></span><span class="st s-${t.status}">${T[t.status]}</span></h4>${t.deskripsi ? `<p>${esc(t.deskripsi)}</p>` : ''}${t.tanggapan ? `<div class="resp">Tanggapan pemilik: ${esc(t.tanggapan)}</div>` : ''}
        ${pm ? `<div class="send" style="margin-top:10px"><select class="inp" style="width:auto" data-ts="${t.id}">${Object.entries(T).map(([k, v]) => `<option value="${k}" ${t.status === k ? 'selected' : ''}>${v}</option>`).join('')}</select><input class="inp" data-tt="${t.id}" placeholder="Tanggapan singkat (opsional)" value="${esc(t.tanggapan)}"><button class="btn sm" data-tsave="${t.id}">Simpan</button></div>` : ''}</div>`).join('') : '<div class="empty" style="margin-top:10px">Belum ada tiket. Gunakan tiket untuk melaporkan kerusakan atau permintaan layanan.</div>'}`;
        const tf = $('#tf'); if (tf) tf.onsubmit = async e => { e.preventDefault(); try { await api(`/crm/${sel}/tiket`, { method: 'POST', body: Object.fromEntries(new FormData(tf)) }); toast('Tiket terkirim ke pemilik'); await load(); body(); } catch (er) { toast(er.message, 1); } };
        $$('[data-tsave]', b).forEach(x => x.onclick = async () => { const id = x.dataset.tsave; try { await api('/tiket/' + id, { method: 'POST', body: { status: $(`[data-ts="${id}"]`).value, tanggapan: $(`[data-tt="${id}"]`).value } }); toast('Tiket diperbarui'); await load(); body(); } catch (er) { toast(er.message, 1); } });
      } else {
        const c = d.catatan || { teks: '', tag: '' }, p = r.lawan.profil || {};
        b.innerHTML = `<div class="tk" style="margin:0"><h4>Profil ${r.jenis === 'sewa' ? 'penghuni' : 'calon penyewa'}</h4><div class="pchip" style="margin-top:6px">${profilChips(p)}</div><p>${esc(r.lawan.nama)} · ${esc(r.lawan.hp)}${p.tentang ? `<br>“${esc(p.tentang)}”` : ''}${r.jenis === 'sewa' ? `<br>${tgl(r.tanggalMasuk)} – ${tgl(r.tanggalAkhir)} (${periodeText(r.periode, r.jumlah)})` : ''}${d.survei ? `<br>Survei: ${tgl(d.survei.tanggal)} ${d.survei.jam} (${SV[d.survei.status]})` : ''}</p></div>
        <div class="tk"><h4>Catatan pribadi pemilik <small style="color:var(--mut);font-weight:500">(tidak terlihat oleh ${r.jenis === 'sewa' ? 'penghuni' : 'calon penyewa'})</small></h4><div class="row2" style="margin:8px 0"><select class="inp" id="tg">${['', 'Lancar', 'Perlu ditagih', 'Perlu perhatian'].map(t => `<option value="${t}" ${c.tag === t ? 'selected' : ''}>${t || 'Tanpa label'}</option>`).join('')}</select></div><textarea class="inp" id="cn" rows="4" maxlength="600" placeholder="Mis. pembayaran lancar, minta ganti lampu…">${esc(c.teks)}</textarea><button class="btn pri sm" id="cs" style="margin-top:8px">Simpan catatan</button></div>`;
        $('#cs').onclick = async () => { try { await api(`/crm/${sel}/catatan`, { method: 'PUT', body: { teks: $('#cn').value, tag: $('#tg').value } }); toast('Catatan disimpan'); await load(); } catch (er) { toast(er.message, 1); } };
      }
    }
    async function poll() {
      if (!sel || document.hidden) return;
      try { const d = await load(); if (sub === 'chat' && d.pesan.length !== last && $('#ms')) { const m = $('#ms'), end = m.scrollHeight - m.scrollTop - m.clientHeight < 60; m.innerHTML = msgsHtml(d); last = d.pesan.length; if (end) m.scrollTop = m.scrollHeight; } } catch { }
    }
    async function info() {
      S.timers.forEach(clearInterval); S.timers = [];
      const { pengumuman } = await api('/pengumuman');
      $('#pv').innerHTML = pengumuman.length ? pengumuman.map(a => `<div class="ann"><h4>${esc(a.judul)}</h4><small>${esc(a.kost.nama)} · ${jam(a.at)}</small><p>${esc(a.isi)}</p></div>`).join('') : `<div class="empty" style="margin-top:16px">${ic('mega', 28)}<h3>Belum ada pengumuman</h3><p>Pengumuman dari pemilik kost Anda akan muncul di sini. Pemilik dapat membuatnya di <a data-link href="/kelola?tab=info" style="color:var(--or);font-weight:700">Dashboard Kelola</a>.</p></div>`;
    }
    tabs(); chat();
  } };
}]);

// ================= /penghuni (pemilik): daftar penghuni, status sewa, pembayaran =================
S.routes.push([/^\/penghuni$/, async () => {
  if (!S.me) return { title: 'Penghuni', html: gate('user', 'Masuk untuk mengelola penghuni', 'Pantau status sewa, pembayaran, dan kirim pengingat tagihan ke penghuni.', `<a data-link class="btn pri" href="/masuk?next=${here()}">Masuk</a>`) };
  if (S.me.peran !== 'pemilik') return { title: 'Penghuni', html: gate('user', 'Menu ini khusus pemilik kost', 'Lihat pembayaran sewa Anda sendiri di Riwayat Sewa › Pembayaran.', `<a data-link class="btn pri" href="/riwayat-sewa?tab=bayar">Buka Pembayaran</a>`) };
  let D = await api('/penghuni'), fkost = '', fst = 'semua', fbayar = 'semua';
  const ST = { disetujui: ['Menunggu masuk', 'st-menunggu'], menghuni: ['Menghuni', 'st-disetujui'], selesai: ['Selesai', 'st-selesai'] };
  const TS = t => t.terlambat ? [`Terlambat ${t.hariTelat} hari`, 'st-ditolak'] : { belum: ['Belum dibayar', 'st-menunggu'], menunggu: ['Menunggu konfirmasi', 's-baru st'], lunas: ['Lunas', 'st-disetujui'], dibatalkan: ['Dibatalkan', 'st-dibatalkan'] }[t.status] || [t.status, 'st-selesai'];
  const html = `<section class="wrap page"><div class="bar" style="margin-top:0"><div><h1>Penghuni & Pembayaran</h1><p class="sub">Pantau status sewa tiap penghuni dari awal sampai selesai, cek pembayaran, dan kirim pengingat tagihan lewat chat.</p></div><button class="btn pri" id="all">${ic('clock', 15)} Ingatkan semua yang jatuh tempo</button></div>
  <div class="kpis" id="kp"></div><div class="set" id="apc"></div><div class="bar" style="margin-top:0"><div class="seg" id="s1"></div><div class="seg" id="s2"></div><select class="inp" id="fk" style="width:auto"></select></div><div id="ls"></div></section>`;
  return { html, title: 'Penghuni & Pembayaran', mount() {
    const reload = async () => { D = await api('/penghuni'); draw(); };
    const due = t => t && t.status === 'belum' && (t.terlambat || t.sisaHari <= 3);
    const draw = () => {
      const s = D.stats, all = D.penghuni, n = all.filter(x => due(x.tagihanBerikut)).length;
      $('#all').innerHTML = `${ic('clock', 15)} Ingatkan semua yang jatuh tempo${n ? ` (${n})` : ''}`;
      $('#kp').innerHTML = [['Penghuni aktif', s.aktif], ['Menunggu masuk', s.menungguMasuk, s.menungguMasuk], ['Tagihan terlambat', s.terlambat, s.terlambat], ['Perlu konfirmasi', s.menungguKonfirmasi, s.menungguKonfirmasi], ['Minta perpanjang', s.perpanjangan, s.perpanjangan], ['Jatuh tempo ≤ 7 hari', s.jatuhTempo], ['Terkumpul bulan ini', rp(s.terkumpul)]].map(([l, v, h]) => `<div class="kpi ${h ? 'hl' : ''}"><b>${v}</b><span>${l}</span></div>`).join('');
      $('#apc').innerHTML = `<div><b>${ic('clock', 15)} Pengingat pembayaran otomatis</b><small>Chat pengingat terkirim sendiri 3 hari sebelum jatuh tempo dan tiap 3 hari saat terlambat.</small></div><label class="sw"><input type="checkbox" id="apx" ${D.autoPengingat ? 'checked' : ''}><i></i></label>`;
      $('#apx').onchange = async e => { try { const r = await api('/pengaturan', { method: 'PUT', body: { autoPengingat: e.target.checked } }); toast(e.target.checked ? `Pengingat otomatis aktif${r.terkirim ? ` — ${r.terkirim} pengingat langsung terkirim` : ''}` : 'Pengingat otomatis dimatikan'); reload(); } catch (er) { toast(er.message, 1); e.target.checked = !e.target.checked; } };
      $('#s1').innerHTML = [['semua', 'Semua status'], ['disetujui', 'Menunggu masuk'], ['menghuni', 'Menghuni'], ['selesai', 'Selesai']].map(([k, l]) => `<button data-s1="${k}" class="${fst === k ? 'on' : ''}">${l}</button>`).join('');
      $('#s2').innerHTML = [['semua', 'Semua bayar'], ['terlambat', 'Terlambat'], ['menunggu', 'Perlu konfirmasi'], ['jatuh', 'Jatuh tempo']].map(([k, l]) => `<button data-s2="${k}" class="${fbayar === k ? 'on' : ''}">${l}</button>`).join('');
      const ks = [...new Map(all.map(x => [x.kost.id, x.kost.nama]))]; $('#fk').innerHTML = `<option value="">Semua kost</option>${ks.map(([id, nm]) => `<option value="${id}" ${fkost === id ? 'selected' : ''}>${esc(nm)}</option>`).join('')}`;
      const L = all.filter(x => (!fkost || x.kost.id === fkost) && (fst === 'semua' || x.status === fst) && (fbayar === 'semua' || (fbayar === 'terlambat' && x.tagihan.some(t => t.terlambat)) || (fbayar === 'menunggu' && x.tagihan.some(t => t.status === 'menunggu')) || (fbayar === 'jatuh' && due(x.tagihanBerikut))));
      $('#ls').innerHTML = L.length ? L.map(x => { const lun = x.tagihan.filter(t => t.status === 'lunas').length, tot = x.tagihan.filter(t => t.status !== 'dibatalkan').length, nx = x.tagihanBerikut, [sl, sc] = ST[x.status], [tl, tc] = nx ? TS(nx) : ['Semua lunas', 'st-disetujui'];
        return `<div class="rc2 ph"><div class="av" style="width:44px;height:44px">${esc(x.pencari.nama[0])}</div><div class="m"><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><h3>${esc(x.pencari.nama)}</h3><span class="st ${sc}">${sl}</span>${x.belumDibaca ? `<span class="dot-badge">${x.belumDibaca} pesan</span>` : ''}</div><div class="pchip">${profilChips(x.pencari.profil)}</div>
        <div class="meta"><span>${esc(x.kost.nama)}</span><span>${ic('cal', 13)} ${tgl(x.tanggalMasuk)} – ${tgl(x.tanggalAkhir)}</span><span>${periodeText(x.periode, x.jumlah)}</span><span>${ic('building', 13)} Kamar ${esc(x.unitNo || '–')}</span></div>
        <div class="pay"><div class="pbar" title="${lun} dari ${tot} tagihan lunas"><u style="width:${tot ? lun / tot * 100 : 0}%"></u></div><small>${lun}/${tot} tagihan lunas</small>${nx ? `<span class="nx2">${esc(nx.ket)} · ${rp(nx.jumlah)} · jatuh tempo ${tgl(nx.jatuhTempo)}</span>` : ''}<span class="st ${tc}">${tl}</span></div>${x.perpanjangan && x.perpanjangan.status === 'menunggu' ? `<div class="pj"><span>${ic('refresh', 14)} Minta perpanjang ${periodeText(x.perpanjangan.periode, x.perpanjangan.jumlah)} sampai <b>${tgl(x.perpanjangan.akhirBaru)}</b> (${rp(x.perpanjangan.total)})</span><button class="btn ok sm" data-pjok="${x.id}">Setujui</button><button class="btn bad sm" data-pjno="${x.id}">Tolak</button></div>` : ''}</div>
        <div class="act">${nx && nx.status === 'belum' ? `<button class="btn ${due(nx) ? 'pri' : ''} sm" data-ing="${nx.id}">${ic('clock', 14)} Ingatkan bayar</button>` : ''}${nx && nx.status === 'menunggu' ? `<button class="btn ok sm" data-kon="${nx.id}">${ic('check', 14)} Konfirmasi bayar</button>` : ''}<a data-link class="btn sm" href="/pesan?b=${x.id}">${ic('msg', 14)} Chat</a><button class="btn sm" data-det="${x.id}">Detail & status</button></div></div>`; }).join('')
        : `<div class="empty" style="margin-top:16px">${ic('user', 28)}<h3>Tidak ada penghuni di filter ini</h3><p>Penghuni muncul setelah Anda menyetujui pengajuan sewa di Dashboard.</p></div>`;
    };
    const act = async (url, msg, body = {}) => { try { await api(url, { method: 'POST', body }); toast(msg); await reload(); return true; } catch (er) { toast(er.message, 1); return false; } };
    $('#all').onclick = async () => { try { const r = await api('/penghuni/ingatkan-semua', { method: 'POST', body: {} }); toast(r.terkirim ? `${r.terkirim} pengingat terkirim lewat chat` : 'Tidak ada tagihan yang perlu diingatkan hari ini'); reload(); } catch (er) { toast(er.message, 1); } };
    $('#fk').onchange = e => { fkost = e.target.value; draw(); };
    $('.page').onclick = e => {
      const a = e.target.closest('[data-s1]'), b = e.target.closest('[data-s2]'); if (a) { fst = a.dataset.s1; return draw(); } if (b) { fbayar = b.dataset.s2; return draw(); }
      const pjo = e.target.closest('[data-pjok]'), pjn = e.target.closest('[data-pjno]'); if (pjo) return act(`/booking/${pjo.dataset.pjok}/perpanjang/setujui`, 'Perpanjangan disetujui, tagihan dibuat'); if (pjn) { const al = prompt('Alasan menolak perpanjangan? (opsional)', ''); if (al !== null) act(`/booking/${pjn.dataset.pjno}/perpanjang/tolak`, 'Perpanjangan ditolak', { alasan: al }); return; }
      const ing = e.target.closest('[data-ing]'), kon = e.target.closest('[data-kon]'), det = e.target.closest('[data-det]');
      if (ing) act(`/tagihan/${ing.dataset.ing}/ingatkan`, 'Pengingat pembayaran terkirim lewat chat'); if (kon) act(`/tagihan/${kon.dataset.kon}/konfirmasi`, 'Pembayaran dikonfirmasi lunas'); if (det) detail(det.dataset.det);
    };
    function detail(id) {
      const x = D.penghuni.find(p => p.id === id), [sl, sc] = ST[x.status], idx = { disetujui: 1, menghuni: 2, selesai: 3 }[x.status];
      modal(`<h3>${esc(x.pencari.nama)} <span class="st ${sc}" style="vertical-align:middle">${sl}</span></h3><p class="sub">${esc(x.kost.nama)} · ${tgl(x.tanggalMasuk)} – ${tgl(x.tanggalAkhir)} (${periodeText(x.periode, x.jumlah)}) · ${esc(x.pencari.hp)}</p>
      <div class="stp">${['Diajukan', 'Disetujui', 'Menghuni', 'Selesai'].map((l, n) => `<div class="${n < idx ? 'done' : n === idx ? 'cur' : ''}"><i>${n < idx ? ic('check', 12) : n + 1}</i><span>${l}</span></div>`).join('')}</div>
      <div class="acts" style="justify-content:flex-start;margin:10px 0 14px">${x.status === 'disetujui' ? `<button class="btn ok sm" data-ci>${ic('check', 14)} Check-in (mulai menghuni)</button>` : ''}${['disetujui', 'menghuni'].includes(x.status) ? `<button class="btn bad sm" data-end>${x.status === 'disetujui' ? 'Batalkan sebelum masuk' : 'Akhiri sewa (check-out)'}</button>` : ''}</div>
      <h4 style="margin:6px 0">Riwayat status</h4><div class="tlv">${(x.log || []).map(l => `<div><i></i><b>${esc(l.ket)}</b><small>${jam(l.at)}</small></div>`).join('')}</div>
      <h4 style="margin:14px 0 6px">Tagihan & pembayaran</h4><div class="tgs">${x.tagihan.map(t => { const [l, c] = TS(t); return `<div class="tg ${t.terlambat ? 'late' : ''}"><div class="m"><b>${esc(t.ket)}</b><small>Jatuh tempo ${tgl(t.jatuhTempo)}${t.pengingat ? ` · ${t.pengingat}x diingatkan` : ''}</small>${t.bukti && t.status !== 'belum' ? `<small>${esc(t.bukti.metode)}${t.bukti.referensi ? ' · ' + esc(t.bukti.referensi) : ''}${t.bukti.catatan ? ' · ' + esc(t.bukti.catatan) : ''}</small>` : ''}</div><b class="amt">${rp(t.jumlah)}</b><span class="st ${c}">${l}</span>
        ${t.status === 'menunggu' ? `<button class="btn ok sm" data-k="${t.id}">Konfirmasi</button><button class="btn bad sm" data-t="${t.id}">Tolak</button>` : ''}${t.status === 'belum' ? `<button class="btn sm" data-i="${t.id}">Ingatkan</button><button class="btn sm" data-c="${t.id}">Catat tunai</button>` : ''}</div>`; }).join('')}</div>
      <div class="acts"><a data-link class="btn pri" href="/pesan?b=${x.id}" data-close>${ic('msg', 14)} Buka chat</a><button class="btn" data-close>Tutup</button></div>`, (o, close) => {
        const again = async (ok) => { if (ok) { close(); detail(id); } };
        o.onclick = async e => {
          const t = e.target.closest('button'); if (!t) return;
          if (t.dataset.ci !== undefined) again(await act(`/booking/${id}/checkin`, 'Check-in dicatat')); if (t.dataset.end !== undefined) again(await act(`/booking/${id}/akhiri`, 'Sewa diakhiri, kamar kembali tersedia'));
          if (t.dataset.k) again(await act(`/tagihan/${t.dataset.k}/konfirmasi`, 'Pembayaran dikonfirmasi')); if (t.dataset.i) again(await act(`/tagihan/${t.dataset.i}/ingatkan`, 'Pengingat terkirim lewat chat')); if (t.dataset.c) again(await act(`/tagihan/${t.dataset.c}/tunai`, 'Dicatat lunas (tunai)'));
          if (t.dataset.t) { const al = prompt('Alasan menolak bukti pembayaran?', 'Nominal belum sesuai'); if (al !== null) again(await act(`/tagihan/${t.dataset.t}/tolak`, 'Bukti ditolak, penghuni diberi tahu', { alasan: al })); }
        };
      });
    }
    draw();
  } };
}]);

// ================= /laporan (pemilik) =================
S.routes.push([/^\/laporan$/, async () => {
  if (!S.me) return { title: 'Laporan', html: gate('chart', 'Masuk untuk melihat laporan', 'Okupansi, pendapatan, dan performa listing kost Anda.', `<a data-link class="btn pri" href="/masuk?next=${here()}">Masuk</a>`) };
  if (S.me.peran !== 'pemilik') return { title: 'Laporan', html: gate('chart', 'Laporan khusus pemilik kost', 'Pantau pembayaran sewa Anda di Riwayat Sewa › Pembayaran.', `<a data-link class="btn pri" href="/riwayat-sewa?tab=bayar">Buka Pembayaran</a>`) };
  const L = await api('/laporan'), R = L.ringkas, jt = n => n >= 1e6 ? (n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' jt' : n >= 1e3 ? Math.round(n / 1e3) + ' rb' : String(n);
  const delta = R.pendapatanBulanLalu ? Math.round((R.pendapatanBulanIni - R.pendapatanBulanLalu) / R.pendapatanBulanLalu * 100) : null;
  const mx = Math.max(1, ...L.pendapatan.map(x => x.jumlah)), W = 560, H = 230, bw = 52, gap = (W - 6 * bw) / 7;
  const chart = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Pendapatan 6 bulan terakhir">${[0, .5, 1].map(f => `<path d="M0 ${H - 40 - f * (H - 80)}H${W}" stroke="#e8ebf3"/>`).join('')}${L.pendapatan.map((x, i) => { const h = x.jumlah / mx * (H - 80), px = gap + i * (bw + gap); return `<rect x="${px}" y="${H - 40 - h}" width="${bw}" height="${Math.max(h, 2)}" rx="8" fill="${i === 5 ? '#ff5a00' : '#ffb27a'}"/><text x="${px + bw / 2}" y="${H - 46 - h}" text-anchor="middle" font-size="12" font-weight="700" fill="#0f1530">${x.jumlah ? jt(x.jumlah) : ''}</text><text x="${px + bw / 2}" y="${H - 18}" text-anchor="middle" font-size="12" fill="#66718c">${x.label}</text>`; }).join('')}</svg>`;
  const html = `<section class="wrap page"><div class="bar" style="margin-top:0"><div><h1>Laporan Pemilik</h1><p class="sub">Okupansi kamar, pendapatan, tunggakan, dan performa tiap listing.</p></div><button class="btn" id="csv">${ic('down', 15)} Unduh pembayaran (CSV)</button></div>
  <div class="kpis"><div class="kpi hl"><b>${R.okupansi}%</b><span>Okupansi (${R.terisi} dari ${R.total - R.perbaikan} kamar layak)</span></div><div class="kpi"><b>${rp(R.pendapatanBulanIni)}</b><span>Pendapatan bulan ini${delta === null ? '' : ` (${delta >= 0 ? '+' : ''}${delta}% vs bulan lalu)`}</span></div><div class="kpi ${R.tunggakan ? 'hl' : ''}"><b>${rp(R.tunggakan)}</b><span>Tunggakan (${R.nTunggakan} tagihan terlambat)</span></div><div class="kpi"><b>${rp(R.proyeksi)}</b><span>Proyeksi tagihan jatuh tempo sampai bulan depan</span></div><div class="kpi"><b>${R.ratingAvg ? R.ratingAvg.toFixed(1) : '–'}</b><span>Rating rata-rata semua kost</span></div></div>
  <div class="cols2"><div class="chartc"><h3>Pendapatan 6 bulan terakhir</h3><p class="sub" style="font-size:12px">Pembayaran berstatus lunas, per bulan dibayar.</p>${chart}</div>
  <div class="chartc"><h3>Okupansi per kost</h3><div class="okb">${L.kost.map(k => `<div><span><b>${esc(k.nama)}</b></span><div class="bar2" title="Terisi ${k.terisi}, kosong ${k.kosong}, perbaikan ${k.perbaikan}"><u style="width:${k.terisi / k.total * 100}%;background:#2f5fe0"></u><u style="width:${k.perbaikan / k.total * 100}%;background:#d9a100"></u><u style="width:${k.kosong / k.total * 100}%;background:#b7e6c9"></u></div><small>${k.terisi}/${k.total}</small></div>`).join('')}</div><div class="leg"><span><i style="background:#2f5fe0"></i>Terisi</span><span><i style="background:#d9a100"></i>Perbaikan</span><span><i style="background:#b7e6c9"></i>Kosong</span></div></div></div>
  <div class="chartc"><h3>Performa listing</h3><p class="sub" style="font-size:12px">Dari dilihat sampai disetujui. Jumlah dilihat dihitung sejak fitur ini aktif.</p><div class="cmpw" style="border:0;margin-top:8px"><table class="cmpt" style="min-width:640px"><thead><tr><th>Kost</th><td>Dilihat</td><td>Ditanya</td><td>Survei</td><td>Diajukan</td><td>Disetujui</td><td>Rating</td><td>Pendapatan</td></tr></thead><tbody>${L.kost.map(k => `<tr><th style="width:auto;background:#fff;color:var(--ink);font-size:14px">${esc(k.nama)}</th><td>${k.funnel.dilihat}</td><td>${k.funnel.ditanya}</td><td>${k.funnel.survei}</td><td>${k.funnel.diajukan}</td><td>${k.funnel.disetujui}</td><td>${k.nUlasan ? '★ ' + k.rating.toFixed(1) + ` (${k.nUlasan})` : '–'}</td><td><b>${rp(k.pendapatan)}</b></td></tr>`).join('')}</tbody></table></div></div></section>`;
  return { html, title: 'Laporan Pemilik', mount() {
    $('#csv').onclick = () => { const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"', rows = [['Tanggal', 'Kost', 'Penghuni', 'Keterangan', 'Jumlah', 'Metode'], ...L.baris.map(b => [b.tanggal, b.kost, b.penghuni, b.ket, b.jumlah, b.metode])];
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(q).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' })); a.download = 'pembayaran-kosthub.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); toast('CSV diunduh'); };
  } };
}]);
})();
