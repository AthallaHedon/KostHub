# KostHub — platform cari & sewa kost sekitar UNPAM Pamulang

Website lokal tanpa dependensi (hanya butuh **Node.js 18+**, tidak perlu `npm install`).

## Menjalankan
```bash
cd kosthub
node server.js        # atau: npm start
# buka http://localhost:3000
```
Ganti port: `PORT=4000 node server.js`. Reset data ke awal: hapus `data/db.json` (atau `npm run reset`).
> Foto yang Anda unggah lewat dashboard tersimpan di `public/img/<id-kost>/`. Reset database tidak menghapus file foto, tetapi hubungannya dengan kost kembali ke data seed.

## Akun demo (sandi semua: `demo1234`)
| Email | Peran | Keterangan |
|---|---|---|
| pemilik@kosthub.id | Pemilik | Ratna Wijaya — H. Hasan, Astama, Putri Witanaharja; ada pengajuan, survei, tagihan terlambat & menunggu konfirmasi |
| totno@kosthub.id | Pemilik | Totno Wijaya — Akomurasih, Tikungan, King Viktor; **pengingat otomatis aktif** (saat server menyala, tagihan terlambat Andi langsung mendapat pengingat) |
| dewi@kosthub.id | Pemilik | Dewi Lestari — Pak Edi, Cendana |
| pencari@kosthub.id | Pencari | Andi Pratama — sedang menghuni (tagihan terlambat), 1 pengajuan menunggu, 1 survei |
| sinta@kosthub.id, rina@kosthub.id, bagas@kosthub.id, salsa@kosthub.id | Pencari | data contoh lain |

**Peran dipilih sekali saat mendaftar.** Pencari tidak punya menu Kelola; pemilik tidak bisa menyewa, survei, atau memberi favorit (dicek di server, bukan hanya disembunyikan di tampilan).

## Menu
**Pencari:** Cari Kost (daftar / peta, filter, sorting, favorit, bandingkan) · Detail kost (galeri 5 foto, rincian biaya, ulasan, **chat pemilik** ala Shopee, jadwalkan survei, ajukan sewa) · **Riwayat Sewa** (Status Pengajuan + **perpanjang sewa** · Pembayaran + voucher · Riwayat) · Pesan · Favorit · **Akun** (Profil · Keamanan · **KostPoin & voucher**) · Notifikasi (ikon lonceng) · Bantuan & FAQ

**Pemilik:** Dashboard (pengajuan sewa, jadwal survei, kost saya + Atur foto, **Kamar per unit**, ulasan, pengumuman) · **Penghuni** (status sewa, tagihan, pengingat bayar, persetujuan perpanjangan, pengingat otomatis) · **Laporan** (okupansi, pendapatan 6 bulan, tunggakan, proyeksi, performa listing, unduh CSV) · Pesan (filter calon penyewa / penghuni / per kost) · Akun › Pengaturan · Notifikasi

Di layar ponsel menu pindah ke bar navigasi bawah.

## Alur
1. Pencari chat pemilik (di halaman detail) → survei (opsional) → ajukan sewa memilih periode (harian … tahunan) dengan rincian biaya.
2. Pemilik **Setujui** dan memilih **nomor kamar** → kamar berstatus terisi, tagihan dibuat otomatis (bulanan: satu tagihan per bulan).
3. Pemilik mencatat **Check-in (Menghuni)** dan di akhir **Akhiri sewa** (kamar kembali kosong, tagihan mendatang dibatalkan). Semua perubahan status tercatat di riwayat.
4. Pembayaran (simulasi): pencari memilih metode, boleh pakai voucher, mengirim bukti → pemilik **Konfirmasi / Tolak / catat Tunai**. Jika ditolak, voucher dikembalikan.
5. Pengingat: tombol **Ingatkan bayar** (per penghuni atau massal) atau **pengingat otomatis** (H-3 jatuh tempo, lalu tiap 3 hari saat terlambat; dicek tiap jam oleh server). Penghuni juga diberi tahu 14 hari sebelum sewa berakhir.
6. Perpanjangan: penghuni ajukan dari Riwayat Sewa → pemilik setujui di Penghuni → masa sewa bertambah dan tagihan perpanjangan dibuat.
7. KostPoin: poin dari profil lengkap (+10), survei selesai (+20), ulasan (+10), bayar tepat waktu (+10); tukar jadi voucher potongan Rp 25.000 (50 poin) / Rp 50.000 (100 poin). Voucher disimulasikan ditanggung KostHub (pemilik tetap menerima nominal penuh).

## Foto kost
Tiap kost punya 5 slot: **Tampilan depan, Kamar, Kamar mandi, Fasilitas, Lingkungan**. Slot kosong otomatis memakai ilustrasi.
- Foto bawaan ada di `public/img/<id-kost>/<slot>.jpg` dan dipetakan di `data/seed.json` (`fotos`).
- Mengganti/menambah: login pemilik → Dashboard → **Kost Saya** → **Atur foto**.
  - **Unggah** dari komputer (otomatis diperkecil ke maks 1600 px), atau
  - **Tempel alamat gambar** (klik kanan foto di Google Maps → *Salin alamat gambar*; bukan tombol *Bagikan*). Server mengunduh satu kali dan menyimpannya lokal, sehingga tidak kedaluwarsa. Perlu internet saat mengambil.
- Foto Google Maps milik pengunggahnya: gunakan untuk demo/tugas dan cantumkan sumber; jangan dipublikasikan tanpa izin.

## Struktur
```
server.js            API + sesi + file statis (tanpa library)
data/seed.json       data awal (8 kost, 8 akun, pengajuan, tagihan, chat, survei, ulasan)
data/db.json         dibuat otomatis saat pertama jalan
public/index.html    kerangka halaman
public/style.css     tampilan
public/app.js        inti: router, navigasi, beranda, masuk/daftar, favorit, bandingkan
public/pages.js      listing + peta, detail kost, chat pemilik, riwayat sewa, akun/KostPoin, bantuan
public/dashboard.js  dashboard pemilik, kamar per unit, penghuni & pembayaran, laporan, atur foto, pesan
public/img/          foto kost
tools/gen_seed.py    (opsional) pembuat ulang data/seed.json
```

## Keamanan singkat
Kata sandi di-hash scrypt + salt · sesi cookie `HttpOnly; SameSite=Lax` (7 hari) · pengecekan Origin pada request tulis · peran dicek di server · semua teks pengguna di-escape di UI · unduh foto dari tautan hanya `https`, menolak alamat jaringan internal, maks 8 MB, divalidasi sebagai gambar.
Ini proyek demo/lokal: untuk produksi tambahkan HTTPS (`Secure` cookie), rate-limit login, penyimpanan database sungguhan, dan payment gateway.

## Belum ada
Payment gateway sungguhan (pembayaran masih simulasi), notifikasi push/email/WhatsApp (notifikasi hanya di dalam aplikasi), kontrak digital, pemindahan penghuni antar kamar.
