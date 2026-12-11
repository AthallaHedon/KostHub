// KostHub — server lokal tanpa dependensi (Node.js >= 18)
// Jalankan: node server.js  →  http://localhost:3000
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), dns = require('dns').promises, net = require('net');
const PORT = process.env.PORT || 3000;
const DATA = path.join(__dirname, 'data'), DB = path.join(DATA, 'db.json'), SEED = path.join(DATA, 'seed.json');
const PUB = path.join(__dirname, 'public');

const KAMPUS = ['UNPAM Viktor', 'UNPAM Witana', 'UNPAM Pusat'];
const TIPE = ['Putra', 'Putri', 'Campur'];
const FAS = ['AC', 'Kamar Mandi Dalam', 'WiFi', 'Kasur', 'Lemari', 'Meja Belajar', 'Parkir Motor', 'Parkir Mobil', 'Dapur Bersama', 'Bebas 24 jam', 'CCTV', 'Air Galon Gratis', 'Water Heater', 'TV', 'Laundry', 'Kulkas Bersama', 'Jemuran', 'Listrik Termasuk'];
const PERIODE = { harian: { label: 'Harian', max: 30 }, mingguan: { label: 'Mingguan', max: 4 }, bulanan: { label: 'Bulanan', max: 12 }, tigabulan: { label: '3 Bulanan', max: 4 }, enambulan: { label: '6 Bulanan', max: 2 }, tahunan: { label: 'Tahunan', max: 3 } };
const STATUS_PENCARI = ['Mahasiswa', 'Karyawan', 'Lainnya'];
const AKTIF = ['disetujui', 'menghuni'], SEMUA_SEWA = ['disetujui', 'menghuni', 'selesai'];
const SLOT = { depan: 'Tampilan depan', kamar: 'Kamar', 'kamar-mandi': 'Kamar mandi', fasilitas: 'Fasilitas', lingkungan: 'Lingkungan' };
const IMG_DIR = path.join(PUB, 'img'), ALLOW_PRIVATE = process.env.KH_ALLOW_PRIVATE === '1'; // ALLOW_PRIVATE hanya untuk pengujian
const METODE = ['Transfer Bank', 'E-Wallet', 'QRIS', 'Tunai ke pemilik'];

// ---------- Database (file JSON) ----------
if (!fs.existsSync(DB)) fs.copyFileSync(SEED, DB);
const db = JSON.parse(fs.readFileSync(DB, 'utf8'));
['users', 'kost', 'booking', 'pesan', 'tiket', 'pengumuman', 'tanya', 'survei', 'ulasan', 'tagihan'].forEach(k => db[k] = db[k] || []);
db.sessions = db.sessions || {};
const hash = (pw, salt = crypto.randomBytes(16).toString('hex')) => salt + ':' + crypto.scryptSync(pw, salt, 32).toString('hex');
const verify = (pw, h) => { const [s, k] = h.split(':'); const a = Buffer.from(k, 'hex'), b = crypto.scryptSync(pw, s, 32); return a.length === b.length && crypto.timingSafeEqual(a, b); };
db.users.forEach(u => { if (u.password) { u.hash = hash(u.password); delete u.password; } });
db.users.forEach(u => { if (!u.peran) u.peran = u.peranAwal === 'pemilik' ? 'pemilik' : 'pencari'; });
let _st; const saveSoon = () => { clearTimeout(_st); _st = setTimeout(() => save(), 2000); };
const save = () => { fs.writeFileSync(DB + '.tmp', JSON.stringify(db, null, 2)); fs.renameSync(DB + '.tmp', DB); };
save();

// ---------- Helper ----------
const now = () => new Date().toISOString();
const today = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10); // WIB
const uid = p => p + crypto.randomBytes(5).toString('hex');
const str = (v, max) => String(v ?? '').trim().slice(0, max);
const send = (res, code, obj, headers = {}) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers }); res.end(JSON.stringify(obj)); };
const fail = (res, code, msg, extra = {}) => send(res, code, { error: msg, ...extra });
const readBody = (req, max = 1e6) => new Promise((ok, no) => {
  let d = ''; req.on('data', c => { d += c; if (d.length > max) { no(new Error('Data terlalu besar')); req.destroy(); } });
  req.on('end', () => { try { ok(d ? JSON.parse(d) : {}); } catch { no(new Error('Format data tidak valid')); } });
});
const cookies = req => Object.fromEntries((req.headers.cookie || '').split(';').map(c => c.trim().split('=')).filter(a => a[0]).map(([k, ...v]) => [k, decodeURIComponent(v.join('='))]));
const getUser = req => { const t = cookies(req).kh_session; const s = t && db.sessions[t]; if (!s || s.exp < Date.now()) return null; return db.users.find(u => u.id === s.uid) || null; };
const pub = u => ({ id: u.id, nama: u.nama, email: u.email, hp: u.hp, peranAwal: u.peranAwal, peran: u.peran, kampus: u.kampus || '', jurusan: u.jurusan || '', semester: u.semester || '', status: u.status || '', tentang: u.tentang || '', favorit: u.favorit || [], profilLengkap: !!(u.kampus && u.status) });
const profilOf = u => u ? { kampus: u.kampus || '', jurusan: u.jurusan || '', semester: u.semester || '', status: u.status || '', tentang: u.tentang || '' } : {};
const cookie = (t, age) => `kh_session=${t}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${age}`;
const startSession = (res, u, extra) => {
  const t = crypto.randomBytes(32).toString('hex');
  db.sessions[t] = { uid: u.id, exp: Date.now() + 7 * 864e5 };
  for (const k in db.sessions) if (db.sessions[k].exp < Date.now()) delete db.sessions[k];
  save(); send(res, 200, { user: pub(u), badge: badgeOf(u), ...extra }, { 'Set-Cookie': cookie(t, 604800) });
};
const slug = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const owner = id => { const u = db.users.find(x => x.id === id); return u ? { id: u.id, nama: u.nama } : { nama: '-' }; };
const kostById = id => db.kost.find(k => k.id === id);
const tglOk = s => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s));
const akhir = (tgl, p, n) => {
  const d = new Date(tgl + 'T00:00:00Z');
  if (p === 'harian') d.setUTCDate(d.getUTCDate() + n); else if (p === 'mingguan') d.setUTCDate(d.getUTCDate() + 7 * n);
  else d.setUTCMonth(d.getUTCMonth() + { bulanan: 1, tigabulan: 3, enambulan: 6, tahunan: 12 }[p] * n);
  return d.toISOString().slice(0, 10);
};
const hargaUnit = (k, p) => p === 'bulanan' ? k.harga : (k.hargaPeriode || {})[p];

// rata-rata waktu balas pemilik (untuk badge "Respons Cepat")
function respon(ownerId) {
  const ids = new Set(db.kost.filter(k => k.ownerId === ownerId).map(k => k.id)), rooms = new Set();
  db.booking.forEach(b => ids.has(b.kostId) && rooms.add(b.id)); db.tanya.forEach(t => ids.has(t.kostId) && rooms.add(t.id));
  const d = [];
  rooms.forEach(rid => {
    let wait = null;
    db.pesan.filter(m => m.bookingId === rid && m.fromId).sort((a, b) => a.at.localeCompare(b.at)).forEach(m => {
      if (m.fromId === ownerId) { if (wait) { d.push((new Date(m.at) - new Date(wait)) / 6e4); wait = null; } } else if (!wait) wait = m.at;
    });
  });
  return d.length ? { menit: Math.round(d.reduce((a, b) => a + b, 0) / d.length), n: d.length } : null;
}
const kostOut = ({ unit, ...k }) => {
  const us = db.ulasan.filter(x => x.kostId === k.id), avg = us.length ? us.reduce((s, x) => s + x.rating, 0) / us.length : 0, r = respon(k.ownerId), badges = [];
  if (k.verifikasi) badges.push('Terverifikasi');
  if (k.pilihan || (avg >= 4.6 && us.length >= 3)) badges.push('Kost Pilihan');
  if (r && r.n >= 2 && r.menit <= 60) badges.push('Respons Cepat');
  return { ...k, sisa: k.kamarTersedia, pemilik: owner(k.ownerId), ratingAvg: Math.round(avg * 10) / 10, ratingN: us.length, responMenit: r ? r.menit : null, badges };
};

// --- ruang percakapan: sewa (booking) atau tanya (calon penyewa) ---
function roomRaw(id) {
  const b = db.booking.find(x => x.id === id); if (b) return { jenis: 'sewa', obj: b, b, kostId: b.kostId, pencariId: b.pencariId };
  const t = db.tanya.find(x => x.id === id); if (t) return { jenis: 'tanya', obj: t, t, kostId: t.kostId, pencariId: t.pencariId };
  return null;
}
function ruangOf(id, u) {
  const raw = roomRaw(id); if (!raw) return null;
  const k = kostById(raw.kostId); if (!k) return null;
  const peran = k.ownerId === u.id ? 'pemilik' : raw.pencariId === u.id ? (raw.jenis === 'sewa' ? 'penghuni' : 'calon') : null; if (!peran) return null;
  const lw = db.users.find(x => x.id === (peran === 'pemilik' ? raw.pencariId : k.ownerId));
  const l = lw || {}, msgs = db.pesan.filter(m => m.bookingId === id), last = msgs[msgs.length - 1];
  return {
    id, jenis: raw.jenis, peran, status: raw.jenis === 'sewa' ? raw.b.status : 'tanya', kost: { id: k.id, nama: k.nama, kampus: k.kampus },
    lawan: { nama: l.nama, hp: l.hp, profil: peran === 'pemilik' ? profilOf(lw) : null },
    tanggalMasuk: raw.b?.tanggalMasuk, tanggalAkhir: raw.b?.tanggalAkhir, periode: raw.b?.periode, jumlah: raw.b?.jumlah,
    belumDibaca: msgs.filter(m => m.fromId && m.fromId !== u.id && !m.dibaca.includes(u.id)).length,
    terakhir: last ? { teks: last.teks, at: last.at } : null,
    tiketTerbuka: raw.jenis === 'sewa' ? db.tiket.filter(t => t.bookingId === id && t.status !== 'selesai').length : 0,
  };
}
const ruangList = u => [...db.booking.filter(b => SEMUA_SEWA.includes(b.status)).map(b => b.id), ...db.tanya.map(t => t.id)]
  .map(id => ruangOf(id, u)).filter(Boolean).sort((a, b) => (b.terakhir?.at || '').localeCompare(a.terakhir?.at || ''));
const unreadTotal = u => ruangList(u).reduce((s, r) => s + r.belumDibaca, 0);
const sysMsg = (bookingId, teks) => db.pesan.push({ id: uid('m'), bookingId, fromId: null, tipe: 'sistem', teks, at: now(), dibaca: [] });


// ---------- Tagihan / pembayaran ----------
const rpS = n => 'Rp ' + Number(n).toLocaleString('id-ID');
const tglS = d => new Date(d + 'T00:00:00Z').toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const selisihHari = (a, b) => Math.round((new Date(a + 'T00:00:00Z') - new Date(b + 'T00:00:00Z')) / 864e5);
const tagihanOut = t => { const telat = t.status === 'belum' && t.jatuhTempo < today(); return { ...t, dibayar: t.jumlah - (t.potongan || 0), terlambat: telat, hariTelat: telat ? selisihHari(today(), t.jatuhTempo) : 0, sisaHari: selisihHari(t.jatuhTempo, today()) }; };
function buatTagihan(b, k) {
  const mulai = [today(), akhir(today(), 'harian', 2)][1], due0 = b.tanggalMasuk > mulai ? b.tanggalMasuk : mulai, list = [];
  if (b.periode === 'bulanan') for (let i = 0; i < b.jumlah; i++) list.push({ ket: i === 0 ? 'Sewa bulan ke-1 + deposit' : `Sewa bulan ke-${i + 1}`, jumlah: k.harga + (i === 0 ? (k.deposit || 0) : 0), jatuhTempo: i === 0 ? due0 : akhir(b.tanggalMasuk, 'bulanan', i) });
  else list.push({ ket: 'Sewa dibayar di muka + deposit', jumlah: b.rincian.total, jatuhTempo: due0 });
  list.forEach((x, i) => db.tagihan.push({ id: uid('g'), bookingId: b.id, kostId: k.id, pencariId: b.pencariId, urut: i + 1, ...x, status: 'belum', dibuat: now() }));
}
const tagihanBerikut = bid => db.tagihan.filter(t => t.bookingId === bid && ['belum', 'menunggu'].includes(t.status)).sort((a, b) => a.jatuhTempo.localeCompare(b.jatuhTempo))[0];
function kirimPengingat(t, pemilikId) {
  const b = db.booking.find(x => x.id === t.bookingId), k = kostById(t.kostId), c = db.users.find(x => x.id === b.pencariId), o = tagihanOut(t);
  const teks = `Halo ${c.nama.split(' ')[0]}, pengingat pembayaran dari ${k.nama}: tagihan "${t.ket}" sebesar ${rpS(t.jumlah)} ${o.terlambat ? `sudah lewat jatuh tempo ${o.hariTelat} hari (jatuh tempo ${tglS(t.jatuhTempo)})` : o.sisaHari <= 0 ? 'jatuh tempo hari ini' : `jatuh tempo ${tglS(t.jatuhTempo)} (${o.sisaHari} hari lagi)`}. Mohon segera dibayar lewat menu Riwayat Sewa › Pembayaran. Terima kasih.`;
  db.pesan.push({ id: uid('m'), bookingId: b.id, fromId: pemilikId, teks, at: now(), dibaca: [pemilikId], otomatis: true });
  t.pengingat = (t.pengingat || 0) + 1; t.pengingatAt = now();
}
function badgeOf(u) {
  if (u.peran === 'pemilik') {
    const ids = db.kost.filter(k => k.ownerId === u.id).map(k => k.id);
    const tg = db.tagihan.filter(t => ids.includes(t.kostId));
    return { kelola: db.booking.filter(b => ids.includes(b.kostId) && b.status === 'menunggu').length + db.survei.filter(s => ids.includes(s.kostId) && s.status === 'menunggu').length,
      penghuni: tg.filter(t => t.status === 'menunggu').length + tg.filter(t => tagihanOut(t).terlambat).length + db.booking.filter(b => ids.includes(b.kostId) && b.perpanjangan && b.perpanjangan.status === 'menunggu').length, notif: notifOf(u).length };
  }
  return { riwayat: db.tagihan.filter(t => t.pencariId === u.id && t.status === 'belum' && selisihHari(t.jatuhTempo, today()) <= 3).length, notif: notifOf(u).length };
}

// ---------- Foto kost: unggah file atau ambil dari tautan gambar (disimpan lokal) ----------
function sniff(buf) {
  if (buf[0] === 0xFF && buf[1] === 0xD8) return 'jpg';
  if (buf.length > 8 && buf.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]))) return 'png';
  if (buf.length > 12 && buf.slice(0, 4).toString() === 'RIFF' && buf.slice(8, 12).toString() === 'WEBP') return 'webp';
  return null;
}
function ipPrivat(ip) {
  if (net.isIPv4(ip)) { const [a, b] = ip.split('.').map(Number); return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127); }
  const x = ip.toLowerCase(); return x === '::1' || x === '::' || x.startsWith('fc') || x.startsWith('fd') || x.startsWith('fe80') || x.startsWith('::ffff:');
}
async function unduhGambar(url, depth = 0) {
  let u; try { u = new URL(url); } catch { throw new Error('Tautan tidak valid'); }
  if (u.protocol !== 'https:' && !(ALLOW_PRIVATE && u.protocol === 'http:')) throw new Error('Gunakan tautan gambar yang diawali https://');
  const addrs = await dns.lookup(u.hostname, { all: true }).catch(() => { throw new Error('Alamat tautan tidak ditemukan (cek koneksi internet)'); });
  if (!ALLOW_PRIVATE && addrs.some(a => ipPrivat(a.address))) throw new Error('Tautan ke alamat internal tidak diizinkan');
  const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 12000);
  try {
    const r = await fetch(u, { signal: ctrl.signal, redirect: 'manual', headers: { 'User-Agent': 'KostHub/1.0' } });
    if ([301, 302, 303, 307, 308].includes(r.status) && r.headers.get('location') && depth < 3) return await unduhGambar(new URL(r.headers.get('location'), u).href, depth + 1);
    if (!r.ok) throw new Error('Gagal mengunduh gambar (kode ' + r.status + ')');
    if (!(r.headers.get('content-type') || '').startsWith('image/')) throw new Error('Tautan itu halaman web, bukan gambar. Di Google Maps: klik kanan fotonya → "Salin alamat gambar" (bukan tombol Bagikan).');
    const buf = Buffer.from(await r.arrayBuffer()); if (buf.length > 8e6) throw new Error('Ukuran gambar maksimal 8 MB'); return buf;
  } catch (e) { if (e.name === 'AbortError') throw new Error('Pengunduhan terlalu lama, coba lagi'); throw e; } finally { clearTimeout(timer); }
}
function hapusFileSlot(k, slot) { const dir = path.join(IMG_DIR, k.id); try { fs.readdirSync(dir).filter(f => f.startsWith(slot + '.')).forEach(f => fs.unlinkSync(path.join(dir, f))); } catch { } }
function simpanFoto(k, slot, buf) {
  const ext = sniff(buf); if (!ext) throw new Error('File harus berupa gambar JPG, PNG, atau WebP');
  if (buf.length > 8e6) throw new Error('Ukuran gambar maksimal 8 MB');
  const dir = path.join(IMG_DIR, k.id); fs.mkdirSync(dir, { recursive: true }); hapusFileSlot(k, slot);
  fs.writeFileSync(path.join(dir, `${slot}.${ext}`), buf); k.fotos = k.fotos || {}; k.fotos[slot] = `/img/${k.id}/${slot}.${ext}?v=${Date.now()}`;
}

// ---------- Unit kamar ----------
function syncUnit(k) { k.kamarTotal = k.unit.length; k.kamarTersedia = k.unit.filter(x => x.status === 'kosong').length; }
function ensureUnit(k) { if (!Array.isArray(k.unit) || !k.unit.length) k.unit = Array.from({ length: k.kamarTotal || 1 }, (_, i) => ({ no: String(i + 1), status: 'kosong' })); syncUnit(k); }
function normalisasi() {
  db.kost.forEach(ensureUnit);
  db.booking.filter(b => AKTIF.includes(b.status) && !b.unitNo).forEach(b => { const k = kostById(b.kostId), un = k && k.unit.find(x => x.status === 'kosong'); if (un) { un.status = 'terisi'; un.bookingId = b.id; b.unitNo = un.no; syncUnit(k); } });
}
function resizeUnit(k, n) {
  if (n > k.unit.length) { let i = k.unit.length + 1; while (k.unit.length < n) { while (k.unit.some(x => x.no === String(i))) i++; k.unit.push({ no: String(i), status: 'kosong' }); i++; } }
  else if (n < k.unit.length) { const buang = k.unit.length - n, kosong = k.unit.filter(x => x.status === 'kosong'); if (kosong.length < buang) return `Tidak bisa mengurangi ke ${n} kamar: hanya ${kosong.length} kamar kosong yang bisa dihapus`; kosong.slice(-buang).forEach(x => k.unit.splice(k.unit.indexOf(x), 1)); }
  syncUnit(k); return null;
}

// ---------- Perpanjangan ----------
function buatTagihanPerpanjang(b, k, periode, n, start) {
  let urut = Math.max(0, ...db.tagihan.filter(t => t.bookingId === b.id).map(t => t.urut)); const add = (ket, jumlah, jatuhTempo) => db.tagihan.push({ id: uid('g'), bookingId: b.id, kostId: k.id, pencariId: b.pencariId, urut: ++urut, ket, jumlah, jatuhTempo, status: 'belum', dibuat: now() });
  if (periode === 'bulanan') for (let i = 0; i < n; i++) add(`Perpanjangan: sewa ${i + 1} dari ${n} bulan`, k.harga, akhir(start, 'bulanan', i));
  else add(`Perpanjangan ${PERIODE[periode].label.toLowerCase()} (${n}x)`, hargaUnit(k, periode) * n, start);
}

// ---------- Pengingat otomatis terjadwal ----------
function jalankanPengingat() {
  let n = 0;
  db.users.filter(u => u.peran === 'pemilik' && u.autoPengingat).forEach(o => {
    const ids = db.kost.filter(k => k.ownerId === o.id).map(k => k.id);
    db.tagihan.filter(t => ids.includes(t.kostId) && t.status === 'belum').forEach(t => {
      const b = db.booking.find(x => x.id === t.bookingId); if (!b || !AKTIF.includes(b.status)) return; const d = selisihHari(t.jatuhTempo, today());
      const sudah = t.pengingatAt ? selisihHari(today(), t.pengingatAt.slice(0, 10)) : 999;
      if ((d <= 3 && d >= 0 && sudah > 3) || (d < 0 && sudah >= 3)) { kirimPengingat(t, o.id); n++; }
    });
  });
  db.booking.filter(b => b.status === 'menghuni' && !b.notifBerakhir && selisihHari(b.tanggalAkhir, today()) <= 14 && selisihHari(b.tanggalAkhir, today()) >= 0).forEach(b => { sysMsg(b.id, `Masa sewa Anda berakhir ${tglS(b.tanggalAkhir)}. Ingin lanjut? Ajukan perpanjangan di Riwayat Sewa › Status Pengajuan.`); b.notifBerakhir = true; n++; });
  if (n) save(); return n;
}

// ---------- Notifikasi (dihitung dari kondisi terkini) ----------
function notifOf(u) {
  const L = [], add = o => L.push({ level: 'info', at: now(), ...o }), minggu = d => d && selisihHari(today(), String(d).slice(0, 10)) <= 7;
  const rl = ruangList(u).filter(r => r.belumDibaca);
  if (u.peran === 'pemilik') {
    const ids = db.kost.filter(k => k.ownerId === u.id).map(k => k.id), tg = db.tagihan.filter(t => ids.includes(t.kostId));
    const a = db.booking.filter(b => ids.includes(b.kostId) && b.status === 'menunggu').length, s = db.survei.filter(x => ids.includes(x.kostId) && x.status === 'menunggu').length;
    const pk = tg.filter(t => t.status === 'menunggu').length, tl = tg.filter(t => tagihanOut(t).terlambat).length, pp = db.booking.filter(b => ids.includes(b.kostId) && b.perpanjangan && b.perpanjangan.status === 'menunggu').length, ub = db.ulasan.filter(x => ids.includes(x.kostId) && !x.balasan).length;
    if (a) add({ jenis: 'pengajuan', judul: `${a} pengajuan sewa menunggu`, teks: 'Setujui atau tolak pengajuan penyewa.', href: '/kelola?tab=pengajuan', level: 'warn' });
    if (s) add({ jenis: 'survei', judul: `${s} jadwal survei menunggu`, teks: 'Konfirmasi jadwal kunjungan calon penyewa.', href: '/kelola?tab=survei', level: 'warn' });
    if (pk) add({ jenis: 'bayar', judul: `${pk} pembayaran perlu dikonfirmasi`, teks: 'Penghuni sudah mengirim bukti pembayaran.', href: '/penghuni', level: 'warn' });
    if (tl) add({ jenis: 'telat', judul: `${tl} tagihan terlambat`, teks: 'Kirim pengingat pembayaran ke penghuni.', href: '/penghuni', level: 'bad' });
    if (pp) add({ jenis: 'perpanjang', judul: `${pp} permintaan perpanjangan sewa`, teks: 'Penghuni ingin memperpanjang sewa.', href: '/penghuni', level: 'warn' });
    if (ub) add({ jenis: 'ulasan', judul: `${ub} ulasan belum dibalas`, teks: 'Balas ulasan untuk membangun kepercayaan.', href: '/kelola?tab=ulasan' });
  } else {
    db.tagihan.filter(t => t.pencariId === u.id && t.status === 'belum').forEach(t => { const o = tagihanOut(t), k = kostById(t.kostId); if (t.alasanTolak) add({ jenis: 'bayar', judul: 'Bukti pembayaran ditolak', teks: `${t.ket} — ${t.alasanTolak}`, href: '/riwayat-sewa?tab=bayar', level: 'bad' }); else if (o.terlambat) add({ jenis: 'bayar', judul: `Tagihan terlambat ${o.hariTelat} hari`, teks: `${t.ket} · ${k.nama} · ${rpS(t.jumlah)}`, href: '/riwayat-sewa?tab=bayar', level: 'bad' }); else if (o.sisaHari <= 3) add({ jenis: 'bayar', judul: o.sisaHari <= 0 ? 'Tagihan jatuh tempo hari ini' : `Tagihan jatuh tempo ${o.sisaHari} hari lagi`, teks: `${t.ket} · ${k.nama} · ${rpS(t.jumlah)}`, href: '/riwayat-sewa?tab=bayar', level: 'warn' }); });
    db.booking.filter(b => b.pencariId === u.id).forEach(b => {
      const k = kostById(b.kostId), lg = (b.log || [])[(b.log || []).length - 1];
      if (lg && ['disetujui', 'ditolak', 'menghuni', 'selesai'].includes(lg.status) && minggu(lg.at)) add({ jenis: 'status', judul: `Pengajuan ${k.nama}: ${{ disetujui: 'disetujui', ditolak: 'ditolak', menghuni: 'check-in dicatat', selesai: 'sewa selesai' }[lg.status]}`, teks: lg.ket, href: '/riwayat-sewa?tab=status', at: lg.at, level: lg.status === 'ditolak' ? 'bad' : 'ok' });
      if (b.perpanjangan && b.perpanjangan.status !== 'menunggu' && minggu(b.perpanjangan.diprosesAt)) add({ jenis: 'perpanjang', judul: `Perpanjangan ${k.nama} ${b.perpanjangan.status}`, teks: b.perpanjangan.status === 'disetujui' ? `Sewa diperpanjang sampai ${tglS(b.tanggalAkhir)}.` : (b.perpanjangan.alasan || ''), href: '/riwayat-sewa?tab=status', at: b.perpanjangan.diprosesAt, level: b.perpanjangan.status === 'ditolak' ? 'bad' : 'ok' });
      if (b.status === 'menghuni' && selisihHari(b.tanggalAkhir, today()) <= 14 && selisihHari(b.tanggalAkhir, today()) >= 0 && !(b.perpanjangan && b.perpanjangan.status === 'menunggu')) add({ jenis: 'perpanjang', judul: `Sewa ${k.nama} berakhir ${selisihHari(b.tanggalAkhir, today())} hari lagi`, teks: 'Ajukan perpanjangan sebelum masa sewa habis.', href: '/riwayat-sewa?tab=status', level: 'warn' });
    });
    db.survei.filter(x => x.pencariId === u.id && ['disetujui', 'ditolak'].includes(x.status) && minggu(x.diprosesAt)).forEach(x => add({ jenis: 'survei', judul: `Jadwal survei ${kostById(x.kostId).nama} ${x.status}`, teks: `${tglS(x.tanggal)} · ${x.jam} WIB`, href: '/riwayat-sewa?tab=status', at: x.diprosesAt, level: x.status === 'ditolak' ? 'bad' : 'ok' }));
    db.ulasan.filter(x => x.userId === u.id && x.balasan && minggu(x.balasan.at)).forEach(x => add({ jenis: 'ulasan', judul: 'Pemilik membalas ulasan Anda', teks: kostById(x.kostId).nama, href: `/kost/${x.kostId}#ulasan`, at: x.balasan.at }));
  }
  rl.forEach(r => add({ jenis: 'chat', judul: `${r.belumDibaca} pesan baru dari ${r.lawan.nama}`, teks: r.kost.nama, href: '/pesan?b=' + r.id, at: r.terakhir ? r.terakhir.at : now() }));
  const ord = { bad: 0, warn: 1, ok: 2, info: 3 }; return L.sort((a, b) => ord[a.level] - ord[b.level] || b.at.localeCompare(a.at));
}

// ---------- KostPoin ----------
function poinOf(u) {
  const r = [];
  db.ulasan.filter(x => x.userId === u.id).forEach(x => r.push({ ket: 'Menulis ulasan kost', poin: 10, at: x.at }));
  db.survei.filter(x => x.pencariId === u.id && x.status === 'selesai').forEach(x => r.push({ ket: 'Survei kost selesai', poin: 20, at: x.diprosesAt || x.dibuat }));
  db.tagihan.filter(t => t.pencariId === u.id && t.status === 'lunas' && t.dibayarAt && t.dibayarAt.slice(0, 10) <= t.jatuhTempo).forEach(t => r.push({ ket: 'Bayar tepat waktu: ' + t.ket, poin: 10, at: t.dibayarAt }));
  if (u.kampus && u.status) r.push({ ket: 'Melengkapi profil', poin: 10, at: u.dibuat || '2026-01-01T00:00:00.000Z' });
  return { poin: r.reduce((s, x) => s + x.poin, 0) - (u.poinTerpakai || 0), riwayat: r.sort((a, b) => b.at.localeCompare(a.at)), voucher: u.voucher || [] };
}

// ---------- Laporan pemilik ----------
function laporanOf(u) {
  const ks = db.kost.filter(k => k.ownerId === u.id), ids = ks.map(k => k.id), tg = db.tagihan.filter(t => ids.includes(t.kostId)).map(tagihanOut);
  const bln = []; for (let i = 5; i >= 0; i--) { const d = new Date(today() + 'T00:00:00Z'); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - i); bln.push(d.toISOString().slice(0, 7)); }
  const NM = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const pendapatan = bln.map(b => ({ bulan: b, label: NM[+b.slice(5) - 1] + ' ' + b.slice(2, 4), jumlah: tg.filter(t => t.status === 'lunas' && (t.dibayarAt || '').slice(0, 7) === b).reduce((s, t) => s + t.jumlah, 0) }));
  const total = ks.reduce((s, k) => s + k.unit.length, 0), terisi = ks.reduce((s, k) => s + k.unit.filter(x => x.status === 'terisi').length, 0), perbaikan = ks.reduce((s, k) => s + k.unit.filter(x => x.status === 'perbaikan').length, 0);
  const bulanIni = today().slice(0, 7), d2 = new Date(today() + 'T00:00:00Z'); d2.setUTCDate(1); d2.setUTCMonth(d2.getUTCMonth() + 1); const depan = d2.toISOString().slice(0, 7);
  const outs = ks.map(kostOut), rat = outs.filter(k => k.ratingN), ratingAvg = rat.length ? Math.round(rat.reduce((s, k) => s + k.ratingAvg * k.ratingN, 0) / rat.reduce((s, k) => s + k.ratingN, 0) * 10) / 10 : 0;
  return {
    ringkas: { okupansi: total ? Math.round(terisi / (total - perbaikan || 1) * 100) : 0, total, terisi, perbaikan, kosong: total - terisi - perbaikan, pendapatanBulanIni: pendapatan[5].jumlah, pendapatanBulanLalu: pendapatan[4].jumlah, tunggakan: tg.filter(t => t.terlambat).reduce((s, t) => s + t.jumlah, 0), nTunggakan: tg.filter(t => t.terlambat).length, proyeksi: tg.filter(t => ['belum', 'menunggu'].includes(t.status) && [bulanIni, depan].includes(t.jatuhTempo.slice(0, 7)) && t.jatuhTempo >= today()).reduce((s, t) => s + t.jumlah, 0), ratingAvg },
    pendapatan, kost: ks.map((k, i) => ({ id: k.id, nama: k.nama, total: k.unit.length, terisi: k.unit.filter(x => x.status === 'terisi').length, perbaikan: k.unit.filter(x => x.status === 'perbaikan').length, kosong: k.unit.filter(x => x.status === 'kosong').length, rating: outs[i].ratingAvg, nUlasan: outs[i].ratingN,
      funnel: { dilihat: k.dilihat || 0, ditanya: db.tanya.filter(t => t.kostId === k.id).length, survei: db.survei.filter(x => x.kostId === k.id).length, diajukan: db.booking.filter(b => b.kostId === k.id).length, disetujui: db.booking.filter(b => b.kostId === k.id && SEMUA_SEWA.includes(b.status)).length },
      pendapatan: tg.filter(t => t.kostId === k.id && t.status === 'lunas').reduce((s, t) => s + t.jumlah, 0) })),
    baris: tg.filter(t => t.status === 'lunas').sort((a, b) => (b.dibayarAt || '').localeCompare(a.dibayarAt || '')).map(t => ({ tanggal: (t.dibayarAt || '').slice(0, 10), kost: kostById(t.kostId).nama, penghuni: (db.users.find(x => x.id === t.pencariId) || {}).nama, ket: t.ket, jumlah: t.jumlah, metode: t.bukti ? t.bukti.metode : '' })),
  };
}

function validKost(b) {
  const num = v => (v === '' || v == null) ? undefined : Math.round(Number(v));
  const o = {
    nama: str(b.nama, 80), tipe: b.tipe, kampus: b.kampus, alamat: str(b.alamat, 160), deskripsi: str(b.deskripsi, 800),
    harga: num(b.harga), jarakM: num(b.jarakM), kamarTotal: num(b.kamarTotal),
    fasilitas: (Array.isArray(b.fasilitas) ? b.fasilitas : []).filter(f => FAS.includes(f)),
    aturan: (Array.isArray(b.aturan) ? b.aturan : []).map(a => str(a, 120)).filter(Boolean).slice(0, 8),
    aktif: b.aktif !== false, placeId: str(b.placeId, 80),
    deposit: num(b.deposit) || 0,
    biaya: { listrik: str(b.biaya?.listrik, 60), air: str(b.biaya?.air, 60), kebersihan: str(b.biaya?.kebersihan, 60), denda: str(b.biaya?.denda, 80) },
    hargaPeriode: {},
  };
  for (const p of ['harian', 'mingguan', 'tigabulan', 'enambulan', 'tahunan']) { const v = num(b.hargaPeriode?.[p]); if (v) { if (v < 10000 || v > 1e8) return `Harga ${PERIODE[p].label.toLowerCase()} tidak wajar`; o.hargaPeriode[p] = v; } }
  const lat = Number(b.lat), lng = Number(b.lng); if (b.lat !== '' && b.lat != null && isFinite(lat) && isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) { o.lat = lat; o.lng = lng; }
  if (o.nama.length < 3) return 'Nama kost minimal 3 karakter';
  if (!TIPE.includes(o.tipe)) return 'Tipe kost tidak valid';
  if (!KAMPUS.includes(o.kampus)) return 'Kampus tidak valid';
  if (!o.alamat) return 'Alamat wajib diisi';
  if (!(o.harga >= 100000 && o.harga <= 2e7)) return 'Harga bulanan tidak wajar';
  if (!(o.jarakM >= 10 && o.jarakM <= 20000)) return 'Jarak ke kampus (meter) tidak valid';
  if (!(o.kamarTotal >= 1 && o.kamarTotal <= 200)) return 'Jumlah kamar 1–200';
  if (o.deposit < 0 || o.deposit > 2e7) return 'Deposit tidak valid';
  return o;
}
const pernahMenginap = (uid_, kid) => db.booking.some(b => b.pencariId === uid_ && b.kostId === kid && SEMUA_SEWA.includes(b.status));
const pernahSurvei = (uid_, kid) => db.survei.some(s => s.pencariId === uid_ && s.kostId === kid && s.status === 'selesai');

// ---------- API ----------
async function api(req, res, p, q) {
  const M = req.method, u = getUser(req); let m;
  if (M !== 'GET' && req.headers.origin) { try { if (new URL(req.headers.origin).host !== req.headers.host) return fail(res, 403, 'Asal permintaan ditolak'); } catch { return fail(res, 403, 'Asal permintaan ditolak'); } }
  const body = M === 'GET' || M === 'DELETE' ? {} : await readBody(req, /\/foto\//.test(p) ? 9e6 : 1e6);
  const need = () => { if (!u) { fail(res, 401, 'Silakan masuk terlebih dahulu'); return false; } return true; };
  const peranIs = r => { if (!need()) return false; if (u.peran !== r) { fail(res, 403, r === 'pemilik' ? 'Fitur ini hanya untuk akun pemilik kost' : 'Fitur ini hanya untuk akun pencari kost'); return false; } return true; };
  const needProfil = () => { if (!u.kampus || !u.status) { fail(res, 422, 'Lengkapi profil Anda (kampus & status) agar pemilik bisa mengenal Anda', { kode: 'profil' }); return false; } return true; };

  // --- Auth & profil ---
  if (M === 'POST' && p === '/daftar') {
    const nama = str(body.nama, 60), email = str(body.email, 80).toLowerCase(), hp = str(body.hp, 20), pw = String(body.password || '');
    if (nama.length < 2) return fail(res, 400, 'Nama lengkap wajib diisi');
    if (!/^\S+@\S+\.\S+$/.test(email)) return fail(res, 400, 'Format email tidak valid');
    if (!/^[0-9+\-\s]{8,18}$/.test(hp)) return fail(res, 400, 'Nomor HP/WhatsApp tidak valid');
    if (pw.length < 6) return fail(res, 400, 'Kata sandi minimal 6 karakter');
    if (db.users.some(x => x.email === email)) return fail(res, 409, 'Email sudah terdaftar, silakan masuk');
    const peranBaru = body.peran === 'pemilik' ? 'pemilik' : 'pencari';
    const nu = { id: uid('u'), nama, email, hp, peranAwal: peranBaru, peran: peranBaru, hash: hash(pw), dibuat: now() };
    db.users.push(nu); return startSession(res, nu, { belumDibaca: 0 });
  }
  if (M === 'POST' && p === '/masuk') {
    const x = db.users.find(v => v.email === str(body.email, 80).toLowerCase());
    if (!x || !verify(String(body.password || ''), x.hash)) return fail(res, 401, 'Email atau kata sandi salah');
    return startSession(res, x, { belumDibaca: unreadTotal(x) });
  }
  if (M === 'POST' && p === '/keluar') {
    const t = cookies(req).kh_session; if (t) { delete db.sessions[t]; save(); }
    return send(res, 200, { ok: true }, { 'Set-Cookie': cookie('', 0) });
  }
  if (M === 'GET' && p === '/saya') return send(res, 200, u ? { user: pub(u), belumDibaca: unreadTotal(u), badge: badgeOf(u) } : { user: null, belumDibaca: 0, badge: {} });
  if (M === 'PUT' && p === '/profil') {
    if (!need()) return;
    const nama = str(body.nama, 60), hp = str(body.hp, 20);
    if (nama.length < 2) return fail(res, 400, 'Nama lengkap wajib diisi');
    if (!/^[0-9+\-\s]{8,18}$/.test(hp)) return fail(res, 400, 'Nomor HP/WhatsApp tidak valid');
    if (u.peran === 'pemilik') { Object.assign(u, { nama, hp }); save(); return send(res, 200, { user: pub(u) }); }
    if (!STATUS_PENCARI.includes(body.status)) return fail(res, 400, 'Pilih status Anda (mahasiswa / karyawan / lainnya)');
    const kampus = str(body.kampus, 60); if (!kampus) return fail(res, 400, 'Kampus / instansi wajib diisi');
    Object.assign(u, { nama, hp, status: body.status, kampus, jurusan: str(body.jurusan, 60), semester: str(body.semester, 20), tentang: str(body.tentang, 300) });
    save(); return send(res, 200, { user: pub(u) });
  }
  if (M === 'GET' && (m = p.match(/^\/tanya\/kost\/([\w-]+)$/))) { if (!need()) return; const t = db.tanya.find(x => x.kostId === m[1] && x.pencariId === u.id); return send(res, 200, { ruangId: t ? t.id : null }); }

  // --- Kost (publik) ---
  if (M === 'GET' && p === '/kost') {
    let r = db.kost.filter(k => k.aktif);
    if (q.ids) { const ids = q.ids.split(','); r = r.filter(k => ids.includes(k.id)); }
    if (q.kampus) r = r.filter(k => k.kampus === q.kampus);
    if (q.tipe) r = r.filter(k => k.tipe === q.tipe);
    if (q.fas) { const f = q.fas.split(','); r = r.filter(k => f.every(x => k.fasilitas.includes(x))); }
    if (q.periode && PERIODE[q.periode]) r = r.filter(k => hargaUnit(k, q.periode));
    if (q.min) r = r.filter(k => k.harga >= +q.min);
    if (q.max) r = r.filter(k => k.harga <= +q.max);
    if (q.q) { const s = q.q.toLowerCase(); r = r.filter(k => (k.nama + ' ' + k.alamat).toLowerCase().includes(s)); }
    if (q.tersedia === '1') r = r.filter(k => k.kamarTersedia > 0);
    let out = r.map(kostOut);
    if (q.pilihan === '1') out = out.filter(k => k.badges.includes('Kost Pilihan'));
    if (q.rating) out = out.filter(k => k.ratingAvg >= +q.rating);
    const sorter = { termurah: (a, b) => a.harga - b.harga, termahal: (a, b) => b.harga - a.harga, terdekat: (a, b) => a.jarakM - b.jarakM, rating: (a, b) => b.ratingAvg - a.ratingAvg || b.ratingN - a.ratingN }[q.urut] || ((a, b) => (b.dibuat || '').localeCompare(a.dibuat || ''));
    return send(res, 200, { kost: out.sort(sorter) });
  }
  if (M === 'GET' && (m = p.match(/^\/kost\/([\w-]+)$/))) {
    const k = kostById(m[1]); if (!k || (!k.aktif && k.ownerId !== u?.id)) return fail(res, 404, 'Kost tidak ditemukan');
    if (!u || u.id !== k.ownerId) { k.dilihat = (k.dilihat || 0) + 1; saveSoon(); }
    return send(res, 200, { kost: kostOut(k) });
  }

  // --- Kost (pemilik) ---
  if (M === 'POST' && p === '/kost') {
    if (!peranIs('pemilik')) return; const v = validKost(body); if (typeof v === 'string') return fail(res, 400, v);
    let id = slug(v.nama) || uid('k'); while (kostById(id)) id += '-' + crypto.randomBytes(2).toString('hex');
    const k = { id, ownerId: u.id, ...v, dibuat: now() }; k.unit = Array.from({ length: v.kamarTotal }, (_, i) => ({ no: String(i + 1), status: 'kosong' })); syncUnit(k); db.kost.push(k); save(); return send(res, 201, { kost: kostOut(k) });
  }
  if (M === 'PUT' && (m = p.match(/^\/kost\/([\w-]+)$/))) {
    if (!need()) return; const k = kostById(m[1]); if (!k || k.ownerId !== u.id) return fail(res, 404, 'Kost tidak ditemukan');
    const v = validKost({ ...k, ...body }); if (typeof v === 'string') return fail(res, 400, v);
    if (v.kamarTotal !== k.unit.length) { const er = resizeUnit(k, v.kamarTotal); if (er) return fail(res, 400, er); }
    Object.assign(k, v); syncUnit(k); save(); return send(res, 200, { kost: kostOut(k) });
  }
  if (M === 'POST' && (m = p.match(/^\/kost\/([\w-]+)\/foto\/([\w-]+)$/))) {
    if (!peranIs('pemilik')) return; const k = kostById(m[1]); if (!k || k.ownerId !== u.id) return fail(res, 404, 'Kost tidak ditemukan');
    if (!SLOT[m[2]]) return fail(res, 400, 'Slot foto tidak dikenal');
    let buf; if (body.data) { const mm = String(body.data).match(/^data:image\/(?:png|jpe?g|webp);base64,([A-Za-z0-9+/=]+)$/); if (!mm) return fail(res, 400, 'File harus berupa gambar JPG, PNG, atau WebP'); buf = Buffer.from(mm[1], 'base64'); }
    else if (body.url) { try { buf = await unduhGambar(str(body.url, 1000)); } catch (e) { return fail(res, 400, e.message); } } else return fail(res, 400, 'Pilih file atau isi tautan gambar');
    try { simpanFoto(k, m[2], buf); } catch (e) { return fail(res, 400, e.message); }
    save(); return send(res, 200, { kost: kostOut(k) });
  }
  if (M === 'DELETE' && (m = p.match(/^\/kost\/([\w-]+)\/foto\/([\w-]+)$/))) {
    if (!peranIs('pemilik')) return; const k = kostById(m[1]); if (!k || k.ownerId !== u.id) return fail(res, 404, 'Kost tidak ditemukan');
    if (!SLOT[m[2]]) return fail(res, 400, 'Slot foto tidak dikenal'); hapusFileSlot(k, m[2]); if (k.fotos) delete k.fotos[m[2]]; save(); return send(res, 200, { kost: kostOut(k) });
  }
  if (M === 'GET' && p === '/kelola') {
    if (!peranIs('pemilik')) return;
    const mine = db.kost.filter(k => k.ownerId === u.id), ids = mine.map(k => k.id);
    const pengajuan = db.booking.filter(b => ids.includes(b.kostId)).sort((a, b) => b.dibuat.localeCompare(a.dibuat)).map(b => {
      const k = kostById(b.kostId), c = db.users.find(x => x.id === b.pencariId) || {};
      return { ...b, kost: { id: k.id, nama: k.nama, kamarTersedia: k.kamarTersedia }, pencari: { nama: c.nama, email: c.email, hp: c.hp, profil: profilOf(c) } };
    });
    const survei = db.survei.filter(s => ids.includes(s.kostId)).sort((a, b) => b.dibuat.localeCompare(a.dibuat)).map(s => {
      const c = db.users.find(x => x.id === s.pencariId) || {};
      return { ...s, kost: { id: s.kostId, nama: kostById(s.kostId).nama }, pencari: { nama: c.nama, hp: c.hp, profil: profilOf(c) } };
    });
    const ulasan = db.ulasan.filter(x => ids.includes(x.kostId)).sort((a, b) => b.at.localeCompare(a.at)).map(x => ({ ...x, kost: { id: x.kostId, nama: kostById(x.kostId).nama }, nama: (db.users.find(c => c.id === x.userId) || {}).nama }));
    const rl = ruangList(u).filter(r => r.peran === 'pemilik');
    return send(res, 200, {
      kost: mine.map(k => ({ ...kostOut(k), unit: k.unit })), pengajuan, survei, ulasan,
      stats: {
        totalKost: mine.length, kamarTersedia: mine.reduce((s, k) => s + k.kamarTersedia, 0),
        menunggu: pengajuan.filter(b => b.status === 'menunggu').length, penghuni: pengajuan.filter(b => AKTIF.includes(b.status)).length, tagihanTerlambat: db.tagihan.filter(t => ids.includes(t.kostId) && tagihanOut(t).terlambat).length, tagihanMenunggu: db.tagihan.filter(t => ids.includes(t.kostId) && t.status === 'menunggu').length,
        surveiMenunggu: survei.filter(s => s.status === 'menunggu').length, ulasanBaru: ulasan.filter(x => !x.balasan).length,
        pesanBaru: rl.reduce((s, r) => s + r.belumDibaca, 0), tiketTerbuka: rl.reduce((s, r) => s + r.tiketTerbuka, 0),
      },
    });
  }

  // --- Favorit ---
  if (M === 'GET' && p === '/favorit') { if (!peranIs('pencari')) return; return send(res, 200, { kost: (u.favorit || []).map(kostById).filter(k => k && k.aktif).map(kostOut) }); }
  if (M === 'POST' && (m = p.match(/^\/favorit\/([\w-]+)$/))) {
    if (!peranIs('pencari')) return; if (!kostById(m[1])) return fail(res, 404, 'Kost tidak ditemukan');
    u.favorit = u.favorit || []; const i = u.favorit.indexOf(m[1]); if (i >= 0) u.favorit.splice(i, 1); else u.favorit.push(m[1]);
    save(); return send(res, 200, { favorit: u.favorit, aktif: i < 0 });
  }

  // --- Ulasan ---
  if (M === 'GET' && (m = p.match(/^\/kost\/([\w-]+)\/ulasan$/))) {
    const k = kostById(m[1]); if (!k) return fail(res, 404, 'Kost tidak ditemukan');
    const list = db.ulasan.filter(x => x.kostId === k.id).sort((a, b) => b.at.localeCompare(a.at));
    const dist = [5, 4, 3, 2, 1].map(n => list.filter(x => x.rating === n).length);
    let boleh = false, alasan = '';
    if (!u) alasan = 'Masuk dulu untuk menulis ulasan'; else if (k.ownerId === u.id) alasan = 'Pemilik tidak bisa mengulas kost sendiri';
    else if (list.some(x => x.userId === u.id)) alasan = 'Anda sudah mengulas kost ini';
    else if (pernahMenginap(u.id, k.id) || pernahSurvei(u.id, k.id)) boleh = true;
    else alasan = 'Ulasan hanya untuk penghuni atau yang sudah survei ke kost ini';
    return send(res, 200, { ulasan: list.map(x => ({ id: x.id, nama: (db.users.find(c => c.id === x.userId) || {}).nama || 'Pengguna', jenis: x.jenis, rating: x.rating, teks: x.teks, at: x.at, balasan: x.balasan || null, milikSaya: u ? x.userId === u.id : false })), dist, boleh, alasan, pemilikSaya: !!u && k.ownerId === u.id });
  }
  if (M === 'POST' && (m = p.match(/^\/kost\/([\w-]+)\/ulasan$/))) {
    if (!peranIs('pencari')) return; const k = kostById(m[1]); if (!k) return fail(res, 404, 'Kost tidak ditemukan');
    if (k.ownerId === u.id) return fail(res, 403, 'Pemilik tidak bisa mengulas kost sendiri');
    if (db.ulasan.some(x => x.kostId === k.id && x.userId === u.id)) return fail(res, 409, 'Anda sudah mengulas kost ini');
    const jenis = pernahMenginap(u.id, k.id) ? 'Penghuni' : pernahSurvei(u.id, k.id) ? 'Pernah survei' : null;
    if (!jenis) return fail(res, 403, 'Ulasan hanya untuk penghuni atau yang sudah survei ke kost ini');
    const rating = Math.round(Number(body.rating)), teks = str(body.teks, 600);
    if (!(rating >= 1 && rating <= 5)) return fail(res, 400, 'Beri rating 1–5 bintang');
    if (teks.length < 10) return fail(res, 400, 'Ulasan minimal 10 karakter');
    const x = { id: uid('r'), kostId: k.id, userId: u.id, jenis, rating, teks, at: now(), balasan: null }; db.ulasan.push(x); save(); return send(res, 201, { ulasan: x });
  }
  if (M === 'POST' && (m = p.match(/^\/ulasan\/(\w+)\/balas$/))) {
    if (!need()) return; const x = db.ulasan.find(r => r.id === m[1]), k = x && kostById(x.kostId);
    if (!k || k.ownerId !== u.id) return fail(res, 404, 'Ulasan tidak ditemukan');
    const teks = str(body.teks, 400); if (!teks) return fail(res, 400, 'Balasan tidak boleh kosong');
    x.balasan = { teks, at: now() }; save(); return send(res, 200, { ulasan: x });
  }

  // --- Tanya pemilik (calon penyewa) ---
  if (M === 'POST' && p === '/tanya') {
    if (!peranIs('pencari')) return; const k = kostById(body.kostId); if (!k || !k.aktif) return fail(res, 404, 'Kost tidak ditemukan');
    if (k.ownerId === u.id) return fail(res, 400, 'Ini kost milik Anda sendiri');
    const teks = str(body.teks, 1000); if (!teks) return fail(res, 400, 'Pesan tidak boleh kosong');
    let t = db.tanya.find(x => x.kostId === k.id && x.pencariId === u.id); if (!t) { t = { id: uid('q'), kostId: k.id, pencariId: u.id, dibuat: now() }; db.tanya.push(t); }
    db.pesan.push({ id: uid('m'), bookingId: t.id, fromId: u.id, teks, at: now(), dibaca: [u.id] }); save(); return send(res, 201, { ruangId: t.id });
  }

  // --- Survei kost ---
  if (M === 'POST' && p === '/survei') {
    if (!peranIs('pencari') || !needProfil()) return; const k = kostById(body.kostId); if (!k || !k.aktif) return fail(res, 404, 'Kost tidak ditemukan');
    if (k.ownerId === u.id) return fail(res, 400, 'Ini kost milik Anda sendiri');
    if (!tglOk(body.tanggal) || body.tanggal < today()) return fail(res, 400, 'Pilih tanggal survei yang valid');
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(body.jam || '') || body.jam < '08:00' || body.jam > '20:00') return fail(res, 400, 'Jam survei antara 08.00–20.00');
    if (db.survei.some(s => s.kostId === k.id && s.pencariId === u.id && ['menunggu', 'disetujui'].includes(s.status))) return fail(res, 409, 'Anda sudah punya jadwal survei aktif di kost ini');
    const s = { id: uid('s'), kostId: k.id, pencariId: u.id, tanggal: body.tanggal, jam: body.jam, catatan: str(body.catatan, 300), status: 'menunggu', dibuat: now() };
    db.survei.push(s); save(); return send(res, 201, { survei: s });
  }
  if (M === 'GET' && p === '/survei/saya') {
    if (!need()) return;
    return send(res, 200, { survei: db.survei.filter(s => s.pencariId === u.id).sort((a, b) => b.dibuat.localeCompare(a.dibuat)).map(s => { const k = kostById(s.kostId); return { ...s, kost: { id: k.id, nama: k.nama, kampus: k.kampus, alamat: k.alamat }, pemilik: owner(k.ownerId), sudahUlas: db.ulasan.some(x => x.kostId === k.id && x.userId === u.id) }; }) });
  }
  if (M === 'POST' && (m = p.match(/^\/survei\/(\w+)\/(setujui|tolak|batal|selesai)$/))) {
    if (!need()) return; const s = db.survei.find(x => x.id === m[1]); if (!s) return fail(res, 404, 'Jadwal survei tidak ditemukan');
    const k = kostById(s.kostId), aksi = m[2];
    if (aksi === 'batal') {
      if (s.pencariId !== u.id) return fail(res, 403, 'Bukan jadwal Anda');
      if (!['menunggu', 'disetujui'].includes(s.status)) return fail(res, 400, 'Jadwal ini sudah tidak bisa dibatalkan'); s.status = 'dibatalkan';
    } else {
      if (k.ownerId !== u.id) return fail(res, 403, 'Bukan kost Anda');
      if (aksi === 'setujui') { if (s.status !== 'menunggu') return fail(res, 400, 'Jadwal sudah diproses'); s.status = 'disetujui'; }
      if (aksi === 'tolak') { if (s.status !== 'menunggu') return fail(res, 400, 'Jadwal sudah diproses'); s.status = 'ditolak'; s.alasan = str(body.alasan, 200); }
      if (aksi === 'selesai') { if (s.status !== 'disetujui') return fail(res, 400, 'Hanya jadwal yang disetujui yang bisa ditandai selesai'); s.status = 'selesai'; }
    }
    s.diprosesAt = now(); save(); return send(res, 200, { survei: s });
  }

  // --- Pengajuan sewa ---
  if (M === 'POST' && p === '/booking') {
    if (!peranIs('pencari') || !needProfil()) return; const k = kostById(body.kostId);
    if (!k || !k.aktif) return fail(res, 404, 'Kost tidak ditemukan');
    if (k.ownerId === u.id) return fail(res, 400, 'Ini kost milik Anda sendiri');
    if (k.kamarTersedia < 1) return fail(res, 400, 'Maaf, kamar sudah penuh');
    if (db.booking.some(b => b.kostId === k.id && b.pencariId === u.id && ['menunggu', 'disetujui', 'menghuni'].includes(b.status))) return fail(res, 409, 'Anda sudah punya pengajuan aktif di kost ini');
    const periode = body.periode || 'bulanan', jumlah = Math.round(Number(body.jumlah));
    if (!PERIODE[periode] || !hargaUnit(k, periode)) return fail(res, 400, 'Periode sewa ini tidak tersedia di kost ini');
    if (!(jumlah >= 1 && jumlah <= PERIODE[periode].max)) return fail(res, 400, `Jumlah ${PERIODE[periode].label.toLowerCase()} maksimal ${PERIODE[periode].max}`);
    if (!tglOk(body.tanggalMasuk) || body.tanggalMasuk < today()) return fail(res, 400, 'Tanggal masuk tidak valid');
    const sewa = hargaUnit(k, periode) * jumlah, deposit = k.deposit || 0;
    const b = { id: uid('b'), kostId: k.id, pencariId: u.id, tanggalMasuk: body.tanggalMasuk, periode, jumlah, tanggalAkhir: akhir(body.tanggalMasuk, periode, jumlah), rincian: { sewa, deposit, total: sewa + deposit }, catatan: str(body.catatan, 300), status: 'menunggu', dibuat: now(), log: [{ status: 'menunggu', at: now(), ket: 'Pengajuan dikirim' }] };
    db.booking.push(b); save(); return send(res, 201, { booking: b });
  }
  if (M === 'GET' && p === '/booking/saya') {
    if (!need()) return;
    return send(res, 200, { booking: db.booking.filter(b => b.pencariId === u.id).sort((a, b) => b.dibuat.localeCompare(a.dibuat)).map(b => {
      const k = kostById(b.kostId); return { ...b, kost: { id: k.id, nama: k.nama, kampus: k.kampus, harga: k.harga, alamat: k.alamat, tipe: k.tipe }, pemilik: owner(k.ownerId) };
    }) });
  }
  if (M === 'POST' && (m = p.match(/^\/booking\/(\w+)\/(batal|setujui|tolak|checkin|akhiri)$/))) {
    if (!need()) return; const b = db.booking.find(x => x.id === m[1]); if (!b) return fail(res, 404, 'Pengajuan tidak ditemukan');
    const k = kostById(b.kostId), aksi = m[2], log = (status, ket) => { b.log = b.log || []; b.log.push({ status, at: now(), ket }); };
    if (aksi === 'batal') {
      if (b.pencariId !== u.id) return fail(res, 403, 'Bukan pengajuan Anda');
      if (b.status !== 'menunggu') return fail(res, 400, 'Hanya pengajuan yang menunggu yang bisa dibatalkan');
      b.status = 'dibatalkan'; log('dibatalkan', 'Dibatalkan oleh pencari');
    } else {
      if (k.ownerId !== u.id) return fail(res, 403, 'Bukan kost Anda');
      if (aksi === 'setujui') {
        if (b.status !== 'menunggu') return fail(res, 400, 'Pengajuan sudah diproses');
        const un = body.unitNo ? k.unit.find(x => x.no === String(body.unitNo)) : k.unit.find(x => x.status === 'kosong');
        if (!un || un.status !== 'kosong') return fail(res, 400, body.unitNo ? 'Kamar yang dipilih tidak kosong' : 'Tidak ada kamar kosong, tidak bisa menyetujui');
        un.status = 'terisi'; un.bookingId = b.id; delete un.penghuni; b.unitNo = un.no; syncUnit(k); b.status = 'disetujui'; b.diprosesAt = now(); log('disetujui', 'Pengajuan disetujui pemilik'); buatTagihan(b, k);
        sysMsg(b.id, `Pengajuan sewa untuk ${k.nama} disetujui. Tagihan pertama sudah dibuat di Riwayat Sewa › Pembayaran. Silakan hubungi pemilik lewat sini.`);
      } else if (aksi === 'tolak') {
        if (b.status !== 'menunggu') return fail(res, 400, 'Pengajuan sudah diproses');
        b.status = 'ditolak'; b.alasan = str(body.alasan, 200); b.diprosesAt = now(); log('ditolak', b.alasan || 'Ditolak pemilik');
      } else if (aksi === 'checkin') {
        if (b.status !== 'disetujui') return fail(res, 400, 'Hanya penyewa yang sudah disetujui yang bisa check-in');
        b.status = 'menghuni'; log('menghuni', 'Check-in: mulai menghuni kamar'); sysMsg(b.id, 'Check-in dicatat pemilik. Selamat menempati kamar!');
      } else {
        if (!AKTIF.includes(b.status)) return fail(res, 400, 'Hanya sewa aktif yang bisa diakhiri');
        const un2 = k.unit.find(x => x.bookingId === b.id); if (un2) { un2.status = 'kosong'; delete un2.bookingId; delete un2.penghuni; } syncUnit(k); b.status = 'selesai'; b.diprosesAt = now(); log('selesai', 'Sewa diakhiri oleh pemilik');
        db.tagihan.forEach(t => { if (t.bookingId === b.id && t.status === 'belum' && t.jatuhTempo > today()) t.status = 'dibatalkan'; });
        sysMsg(b.id, 'Masa sewa telah diakhiri oleh pemilik. Terima kasih sudah menjadi penghuni.');
      }
    }
    save(); return send(res, 200, { booking: b });
  }

  // --- Pembayaran ---
  if (M === 'GET' && p === '/tagihan/saya') {
    if (!need()) return;
    return send(res, 200, { tagihan: db.tagihan.filter(t => t.pencariId === u.id).sort((a, b) => a.jatuhTempo.localeCompare(b.jatuhTempo)).map(t => { const k = kostById(t.kostId), b = db.booking.find(x => x.id === t.bookingId); return { ...tagihanOut(t), kost: { id: k.id, nama: k.nama }, bookingStatus: b.status, pemilik: owner(k.ownerId) }; }) });
  }
  if (M === 'POST' && (m = p.match(/^\/tagihan\/(\w+)\/bayar$/))) {
    if (!need()) return; const t = db.tagihan.find(x => x.id === m[1]); if (!t || t.pencariId !== u.id) return fail(res, 404, 'Tagihan tidak ditemukan');
    if (t.status !== 'belum') return fail(res, 400, 'Tagihan ini sudah dibayar atau sedang dikonfirmasi');
    if (!METODE.includes(body.metode)) return fail(res, 400, 'Pilih metode pembayaran');
    let pot = 0; if (body.voucherId) { const v = (u.voucher || []).find(x => x.id === body.voucherId && !x.terpakai); if (!v) return fail(res, 400, 'Voucher tidak valid atau sudah dipakai'); pot = Math.min(v.nominal, t.jumlah); v.terpakai = true; v.tagihanId = t.id; t.voucherId = v.id; t.potongan = pot; }
    t.status = 'menunggu'; t.bukti = { metode: body.metode, referensi: str(body.referensi, 60), catatan: str(body.catatan, 200), at: now() }; delete t.alasanTolak;
    sysMsg(t.bookingId, `Pembayaran "${t.ket}" (${rpS(t.jumlah)}) dikirim via ${body.metode}${pot ? ` dengan voucher KostHub -${rpS(pot)}` : ''}, menunggu konfirmasi pemilik.`); save(); return send(res, 200, { tagihan: tagihanOut(t) });
  }
  if (M === 'GET' && p === '/penghuni') {
    if (!peranIs('pemilik')) return; const ids = db.kost.filter(k => k.ownerId === u.id).map(k => k.id), bulan = today().slice(0, 7);
    const list = db.booking.filter(b => ids.includes(b.kostId) && SEMUA_SEWA.includes(b.status)).sort((a, b) => (b.diprosesAt || '').localeCompare(a.diprosesAt || '')).map(b => {
      const k = kostById(b.kostId), c = db.users.find(x => x.id === b.pencariId) || {}, tg = db.tagihan.filter(t => t.bookingId === b.id).sort((x, y) => x.urut - y.urut).map(tagihanOut), nx = tagihanBerikut(b.id);
      return { ...b, kost: { id: k.id, nama: k.nama }, pencari: { nama: c.nama, hp: c.hp, email: c.email, profil: profilOf(c) }, tagihan: tg, tagihanBerikut: nx ? tagihanOut(nx) : null, belumDibaca: db.pesan.filter(m => m.bookingId === b.id && m.fromId && m.fromId !== u.id && !m.dibaca.includes(u.id)).length };
    });
    const all = list.flatMap(x => x.tagihan);
    return send(res, 200, { penghuni: list, autoPengingat: !!u.autoPengingat, stats: { perpanjangan: list.filter(x => x.perpanjangan && x.perpanjangan.status === 'menunggu').length, aktif: list.filter(x => x.status === 'menghuni').length, menungguMasuk: list.filter(x => x.status === 'disetujui').length, terlambat: all.filter(t => t.terlambat).length, menungguKonfirmasi: all.filter(t => t.status === 'menunggu').length, jatuhTempo: all.filter(t => t.status === 'belum' && !t.terlambat && t.sisaHari <= 7).length, terkumpul: all.filter(t => t.status === 'lunas' && (t.dibayarAt || '').slice(0, 7) === bulan).reduce((s, t) => s + t.jumlah, 0) } });
  }
  if (M === 'POST' && (m = p.match(/^\/tagihan\/(\w+)\/(konfirmasi|tolak|tunai|ingatkan)$/))) {
    if (!peranIs('pemilik')) return; const t = db.tagihan.find(x => x.id === m[1]), k = t && kostById(t.kostId);
    if (!k || k.ownerId !== u.id) return fail(res, 404, 'Tagihan tidak ditemukan'); const aksi = m[2];
    if (aksi === 'konfirmasi') { if (t.status !== 'menunggu') return fail(res, 400, 'Tidak ada pembayaran yang menunggu konfirmasi'); t.status = 'lunas'; t.dibayarAt = now(); sysMsg(t.bookingId, `Pembayaran "${t.ket}" dikonfirmasi lunas. Terima kasih!`); }
    if (aksi === 'tolak') { if (t.status !== 'menunggu') return fail(res, 400, 'Tidak ada pembayaran yang menunggu konfirmasi'); t.status = 'belum'; if (t.voucherId) { const pu = db.users.find(x => x.id === t.pencariId), v = pu && (pu.voucher || []).find(x => x.id === t.voucherId); if (v) { v.terpakai = false; delete v.tagihanId; } delete t.voucherId; delete t.potongan; } t.alasanTolak = str(body.alasan, 200) || 'Bukti pembayaran belum sesuai'; sysMsg(t.bookingId, `Pembayaran "${t.ket}" belum dapat dikonfirmasi: ${t.alasanTolak}. Silakan kirim ulang.`); }
    if (aksi === 'tunai') { if (!['belum', 'menunggu'].includes(t.status)) return fail(res, 400, 'Tagihan sudah lunas/dibatalkan'); t.status = 'lunas'; t.dibayarAt = now(); t.bukti = { metode: 'Tunai ke pemilik', referensi: '', catatan: 'Dicatat langsung oleh pemilik', at: now() }; sysMsg(t.bookingId, `Pembayaran "${t.ket}" dicatat lunas (tunai).`); }
    if (aksi === 'ingatkan') { if (t.status !== 'belum') return fail(res, 400, 'Hanya tagihan yang belum dibayar yang bisa diingatkan'); kirimPengingat(t, u.id); }
    save(); return send(res, 200, { tagihan: tagihanOut(t) });
  }
  if (M === 'POST' && p === '/penghuni/ingatkan-semua') {
    if (!peranIs('pemilik')) return; const ids = db.kost.filter(k => k.ownerId === u.id).map(k => k.id); let n = 0;
    db.tagihan.filter(t => ids.includes(t.kostId) && t.status === 'belum' && selisihHari(t.jatuhTempo, today()) <= 3 && (t.pengingatAt || '').slice(0, 10) !== today()).forEach(t => { const b = db.booking.find(x => x.id === t.bookingId); if (b && AKTIF.includes(b.status)) { kirimPengingat(t, u.id); n++; } });
    save(); return send(res, 200, { terkirim: n });
  }

  // --- CRM pemilik ↔ penghuni / calon penyewa ---
  if (M === 'GET' && p === '/crm') { if (!need()) return; return send(res, 200, { ruang: ruangList(u) }); }
  if ((m = p.match(/^\/crm\/(\w+)(?:\/(pesan|tiket|catatan))?$/))) {
    if (!need()) return; const raw = roomRaw(m[1]), r = raw && ruangOf(m[1], u);
    if (!r || (raw.jenis === 'sewa' && !SEMUA_SEWA.includes(raw.b.status))) return fail(res, 404, 'Ruang percakapan tidak ditemukan');
    const bid = m[1];
    if (M === 'GET' && !m[2]) {
      const msgs = db.pesan.filter(x => x.bookingId === bid); let ch = false;
      msgs.forEach(x => { if (x.fromId && x.fromId !== u.id && !x.dibaca.includes(u.id)) { x.dibaca.push(u.id); ch = true; } });
      if (ch) save();
      const surv = db.survei.filter(s => s.kostId === raw.kostId && s.pencariId === raw.pencariId).sort((a, b) => b.dibuat.localeCompare(a.dibuat))[0];
      return send(res, 200, {
        ruang: { ...r, belumDibaca: 0 }, pesan: msgs.map(x => ({ ...x, saya: x.fromId === u.id })),
        tiket: db.tiket.filter(t => t.bookingId === bid).sort((a, c) => c.dibuat.localeCompare(a.dibuat)),
        catatan: r.peran === 'pemilik' ? (raw.obj.catatanPemilik || { teks: '', tag: '' }) : null,
        survei: surv ? { id: surv.id, tanggal: surv.tanggal, jam: surv.jam, status: surv.status } : null,
        tagihanBerikut: raw.jenis === 'sewa' && r.peran === 'pemilik' && tagihanBerikut(bid) ? tagihanOut(tagihanBerikut(bid)) : null,
      });
    }
    if (M === 'POST' && m[2] === 'pesan') {
      if (r.status === 'selesai') return fail(res, 400, 'Sewa sudah berakhir, percakapan hanya bisa dibaca');
      const teks = str(body.teks, 1000); if (!teks) return fail(res, 400, 'Pesan tidak boleh kosong');
      const x = { id: uid('m'), bookingId: bid, fromId: u.id, teks, at: now(), dibaca: [u.id] }; db.pesan.push(x); save();
      return send(res, 201, { pesan: { ...x, saya: true } });
    }
    if (M === 'POST' && m[2] === 'tiket') {
      if (r.peran !== 'penghuni') return fail(res, 403, 'Hanya penghuni yang bisa membuat tiket');
      if (!AKTIF.includes(r.status)) return fail(res, 400, 'Sewa sudah berakhir');
      const judul = str(body.judul, 80); if (judul.length < 3) return fail(res, 400, 'Judul tiket minimal 3 karakter');
      const t = { id: uid('t'), bookingId: bid, judul, kategori: ['Perbaikan', 'Kebersihan', 'Pembayaran', 'Lainnya'].includes(body.kategori) ? body.kategori : 'Lainnya', deskripsi: str(body.deskripsi, 500), status: 'baru', tanggapan: '', dibuat: now() };
      db.tiket.push(t); sysMsg(bid, `Tiket baru dari penghuni: "${t.judul}" (${t.kategori}).`); save(); return send(res, 201, { tiket: t });
    }
    if (M === 'PUT' && m[2] === 'catatan') {
      if (r.peran !== 'pemilik') return fail(res, 403, 'Catatan hanya untuk pemilik');
      raw.obj.catatanPemilik = { teks: str(body.teks, 600), tag: ['', 'Lancar', 'Perlu ditagih', 'Perlu perhatian'].includes(body.tag) ? body.tag : '' };
      save(); return send(res, 200, { catatan: raw.obj.catatanPemilik });
    }
  }
  if (M === 'POST' && (m = p.match(/^\/tiket\/(\w+)$/))) {
    if (!need()) return; const t = db.tiket.find(x => x.id === m[1]), b = t && db.booking.find(x => x.id === t.bookingId);
    if (!b || kostById(b.kostId).ownerId !== u.id) return fail(res, 404, 'Tiket tidak ditemukan');
    if (!['baru', 'diproses', 'selesai'].includes(body.status)) return fail(res, 400, 'Status tidak valid');
    t.status = body.status; t.tanggapan = str(body.tanggapan, 300);
    sysMsg(b.id, `Tiket "${t.judul}" diperbarui: ${t.status}.${t.tanggapan ? ' ' + t.tanggapan : ''}`); save(); return send(res, 200, { tiket: t });
  }

  // --- Unit kamar ---
  if (M === 'POST' && (m = p.match(/^\/kost\/([\w-]+)\/unit$/))) {
    if (!peranIs('pemilik')) return; const k = kostById(m[1]); if (!k || k.ownerId !== u.id) return fail(res, 404, 'Kost tidak ditemukan');
    const no = str(body.no, 12); if (!no) return fail(res, 400, 'Nomor/nama kamar wajib diisi'); if (k.unit.some(x => x.no === no)) return fail(res, 409, 'Nomor kamar sudah ada'); if (k.unit.length >= 200) return fail(res, 400, 'Maksimal 200 kamar');
    k.unit.push({ no, status: 'kosong' }); syncUnit(k); save(); return send(res, 201, { kost: { ...kostOut(k), unit: k.unit } });
  }
  if ((M === 'PUT' || M === 'DELETE') && (m = p.match(/^\/kost\/([\w-]+)\/unit\/([^/]+)$/))) {
    if (!peranIs('pemilik')) return; const k = kostById(m[1]); if (!k || k.ownerId !== u.id) return fail(res, 404, 'Kost tidak ditemukan');
    const un = k.unit.find(x => x.no === m[2]); if (!un) return fail(res, 404, 'Kamar tidak ditemukan');
    if (M === 'DELETE') { if (un.status !== 'kosong') return fail(res, 400, 'Hanya kamar kosong yang bisa dihapus'); if (k.unit.length <= 1) return fail(res, 400, 'Minimal harus ada 1 kamar'); k.unit.splice(k.unit.indexOf(un), 1); syncUnit(k); save(); return send(res, 200, { kost: { ...kostOut(k), unit: k.unit } }); }
    const noBaru = body.noBaru !== undefined ? str(body.noBaru, 12) : un.no; if (!noBaru) return fail(res, 400, 'Nomor kamar wajib diisi'); if (noBaru !== un.no && k.unit.some(x => x.no === noBaru)) return fail(res, 409, 'Nomor kamar sudah ada');
    if (body.status && body.status !== un.status) {
      if (un.bookingId) return fail(res, 400, 'Kamar ini dihuni penyewa dari KostHub; ubah lewat menu Penghuni (Akhiri sewa)');
      if (!['kosong', 'terisi', 'perbaikan'].includes(body.status)) return fail(res, 400, 'Status kamar tidak valid');
      if (body.status === 'terisi' && !str(body.penghuni, 60)) return fail(res, 400, 'Isi nama penghuni untuk kamar terisi'); un.status = body.status; if (body.status !== 'terisi') delete un.penghuni;
    }
    if (un.status === 'terisi' && !un.bookingId && body.penghuni !== undefined) un.penghuni = str(body.penghuni, 60);
    if (body.catatan !== undefined) un.catatan = str(body.catatan, 100); un.no = noBaru; if (un.bookingId) { const b = db.booking.find(x => x.id === un.bookingId); if (b) b.unitNo = noBaru; }
    syncUnit(k); save(); return send(res, 200, { kost: { ...kostOut(k), unit: k.unit } });
  }

  // --- Perpanjangan sewa ---
  if (M === 'POST' && (m = p.match(/^\/booking\/(\w+)\/perpanjang$/))) {
    if (!peranIs('pencari')) return; const b = db.booking.find(x => x.id === m[1]); if (!b || b.pencariId !== u.id) return fail(res, 404, 'Sewa tidak ditemukan');
    if (b.status !== 'menghuni') return fail(res, 400, 'Perpanjangan hanya untuk penghuni yang sedang menyewa'); if (b.perpanjangan && b.perpanjangan.status === 'menunggu') return fail(res, 409, 'Permintaan perpanjangan sebelumnya masih menunggu konfirmasi');
    const k = kostById(b.kostId), periode = body.periode || 'bulanan', n = Math.round(Number(body.jumlah));
    if (!PERIODE[periode] || !hargaUnit(k, periode)) return fail(res, 400, 'Periode ini tidak tersedia di kost ini'); if (!(n >= 1 && n <= PERIODE[periode].max)) return fail(res, 400, `Jumlah ${PERIODE[periode].label.toLowerCase()} maksimal ${PERIODE[periode].max}`);
    b.perpanjangan = { periode, jumlah: n, status: 'menunggu', at: now(), total: hargaUnit(k, periode) * n, akhirBaru: akhir(b.tanggalAkhir, periode, n) };
    b.log = b.log || []; b.log.push({ status: 'menghuni', at: now(), ket: `Mengajukan perpanjangan ${PERIODE[periode].label.toLowerCase()} (${n}x)` });
    sysMsg(b.id, `Penghuni mengajukan perpanjangan sewa sampai ${tglS(b.perpanjangan.akhirBaru)} (${rpS(b.perpanjangan.total)}).`); save(); return send(res, 201, { booking: b });
  }
  if (M === 'POST' && (m = p.match(/^\/booking\/(\w+)\/perpanjang\/(setujui|tolak)$/))) {
    if (!peranIs('pemilik')) return; const b = db.booking.find(x => x.id === m[1]), k = b && kostById(b.kostId); if (!k || k.ownerId !== u.id) return fail(res, 404, 'Sewa tidak ditemukan');
    const pj = b.perpanjangan; if (!pj || pj.status !== 'menunggu') return fail(res, 400, 'Tidak ada permintaan perpanjangan yang menunggu');
    b.log = b.log || []; pj.diprosesAt = now();
    if (m[2] === 'setujui') { buatTagihanPerpanjang(b, k, pj.periode, pj.jumlah, b.tanggalAkhir); b.tanggalAkhir = pj.akhirBaru; pj.status = 'disetujui'; b.notifBerakhir = false; b.log.push({ status: 'menghuni', at: now(), ket: `Perpanjangan disetujui sampai ${tglS(b.tanggalAkhir)}` }); sysMsg(b.id, `Perpanjangan disetujui. Sewa berlaku sampai ${tglS(b.tanggalAkhir)}. Tagihan perpanjangan sudah dibuat.`); }
    else { pj.status = 'ditolak'; pj.alasan = str(body.alasan, 200); b.log.push({ status: 'menghuni', at: now(), ket: 'Perpanjangan ditolak' }); sysMsg(b.id, `Perpanjangan belum dapat disetujui${pj.alasan ? ': ' + pj.alasan : '.'}`); }
    save(); return send(res, 200, { booking: b });
  }

  // --- Laporan, notifikasi, poin, akun ---
  if (M === 'GET' && p === '/laporan') { if (!peranIs('pemilik')) return; return send(res, 200, laporanOf(u)); }
  if (M === 'GET' && p === '/notifikasi') { if (!need()) return; return send(res, 200, { notif: notifOf(u) }); }
  if (M === 'GET' && p === '/poin') { if (!peranIs('pencari')) return; return send(res, 200, poinOf(u)); }
  if (M === 'POST' && p === '/poin/tukar') {
    if (!peranIs('pencari')) return; const biaya = { 25000: 50, 50000: 100 }[Number(body.nominal)]; if (!biaya) return fail(res, 400, 'Pilih voucher Rp 25.000 atau Rp 50.000');
    const pn = poinOf(u); if (pn.poin < biaya) return fail(res, 400, `Poin belum cukup (butuh ${biaya}, Anda punya ${pn.poin})`);
    u.poinTerpakai = (u.poinTerpakai || 0) + biaya; u.voucher = u.voucher || []; const v = { id: uid('v'), nominal: Number(body.nominal), kode: 'KH-' + crypto.randomBytes(3).toString('hex').toUpperCase(), dibuat: now(), terpakai: false }; u.voucher.push(v); save(); return send(res, 201, { ...poinOf(u), baru: v });
  }
  if (M === 'PUT' && p === '/pengaturan') {
    if (!peranIs('pemilik')) return; if (body.autoPengingat !== undefined) u.autoPengingat = !!body.autoPengingat; const n = u.autoPengingat ? jalankanPengingat() : 0; save(); return send(res, 200, { autoPengingat: !!u.autoPengingat, terkirim: n });
  }
  if (M === 'POST' && p === '/akun/sandi') {
    if (!need()) return; if (!verify(String(body.lama || ''), u.hash)) return fail(res, 400, 'Kata sandi lama salah'); const baru = String(body.baru || ''); if (baru.length < 6) return fail(res, 400, 'Kata sandi baru minimal 6 karakter');
    u.hash = hash(baru); const t0 = cookies(req).kh_session; for (const t in db.sessions) if (db.sessions[t].uid === u.id && t !== t0) delete db.sessions[t]; save(); return send(res, 200, { ok: true });
  }

  // --- Pengumuman ---
  if (M === 'GET' && p === '/pengumuman') {
    if (!need()) return;
    const mine = new Set(db.kost.filter(k => k.ownerId === u.id).map(k => k.id));
    const tenant = new Set(db.booking.filter(b => b.pencariId === u.id && AKTIF.includes(b.status)).map(b => b.kostId));
    return send(res, 200, { pengumuman: db.pengumuman.filter(a => mine.has(a.kostId) || tenant.has(a.kostId)).sort((a, b) => b.at.localeCompare(a.at))
      .map(a => ({ ...a, kost: { id: a.kostId, nama: kostById(a.kostId)?.nama }, milikSaya: mine.has(a.kostId) })) });
  }
  if (M === 'POST' && p === '/pengumuman') {
    if (!need()) return; const k = kostById(body.kostId); if (!k || k.ownerId !== u.id) return fail(res, 403, 'Pilih kost milik Anda');
    const judul = str(body.judul, 80), isi = str(body.isi, 600); if (judul.length < 3 || !isi) return fail(res, 400, 'Judul dan isi pengumuman wajib diisi');
    const a = { id: uid('a'), kostId: k.id, judul, isi, at: now() }; db.pengumuman.push(a); save(); return send(res, 201, { pengumuman: a });
  }
  if (M === 'DELETE' && (m = p.match(/^\/pengumuman\/(\w+)$/))) {
    if (!need()) return; const i = db.pengumuman.findIndex(a => a.id === m[1]);
    if (i < 0 || kostById(db.pengumuman[i].kostId)?.ownerId !== u.id) return fail(res, 404, 'Pengumuman tidak ditemukan');
    db.pengumuman.splice(i, 1); save(); return send(res, 200, { ok: true });
  }
  return fail(res, 404, 'Endpoint tidak ditemukan');
}

// Pindai folder public/img/<id-kost>/ : file bernama slot otomatis dipasang
function pindaiFoto() {
  db.kost.forEach(k => {
    const dir = path.join(IMG_DIR, k.id); if (!fs.existsSync(dir)) return; k.fotos = k.fotos || {};
    fs.readdirSync(dir).forEach(f => {
      const m = f.match(/^([a-z-]+)\.(jpe?g|png|webp)$/i), slot = m && m[1].toLowerCase();
      if (slot && SLOT[slot]) k.fotos[slot] = `/img/${k.id}/${f}?v=${Math.round(fs.statSync(path.join(dir, f)).mtimeMs)}`;
    });
  });
}
normalisasi(); pindaiFoto(); jalankanPengingat(); save(); setInterval(jalankanPengingat, 36e5);

// ---------- Server + file statis ----------
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon' };
http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x'), p = decodeURIComponent(u.pathname);
  try {
    if (p.startsWith('/api/')) return await api(req, res, p.slice(4), Object.fromEntries(u.searchParams));
    let f = path.normalize(path.join(PUB, p));
    if (!f.startsWith(PUB)) { res.writeHead(403); return res.end(); }
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { if (path.extname(p)) { res.writeHead(404); return res.end('Tidak ditemukan'); } f = path.join(PUB, 'index.html'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    fs.createReadStream(f).pipe(res);
  } catch (e) {
    if (!res.headersSent) fail(res, 400, e.message || 'Terjadi kesalahan');
  }
}).listen(PORT, () => console.log(`KostHub berjalan di http://localhost:${PORT}`));
