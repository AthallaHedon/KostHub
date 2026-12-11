import json, math
CAMP = {'UNPAM Viktor':(-6.3460957,106.6915144),'UNPAM Witana':(-6.3456155,106.7301062),'UNPAM Pusat':(-6.3441676,106.7371554)}
def hav(a,b):
    R=6371000; p1,p2=math.radians(a[0]),math.radians(b[0]); dp=p2-p1; dl=math.radians(b[1]-a[1])
    h=math.sin(dp/2)**2+math.cos(p1)*math.cos(p2)*math.sin(dl/2)**2; return 2*R*math.asin(math.sqrt(h))
def slug(s):
    import re; return re.sub(r'[^a-z0-9]+','-',s.lower()).strip('-')
def pp(h):  # harga periode
    r=lambda x:int(round(x/1000)*1000)
    return {'tigabulan':r(h*3*.97),'enambulan':r(h*6*.94),'tahunan':r(h*12*.90)}
K=[ # nama, tipe, kampus, alamat, placeId, lat,lng, harga, total, sisa, owner, fas, aturan, desk, deposit, biaya, extra(hp), verif, pilihan, dibuat
 ("KOST PUTRI & KONTRAKAN H. HASAN","Putri","UNPAM Pusat","Jl. Waru 2 RT.03, Sebrang Musholla Ar-Rahmat No.61, Pamulang Barat","ChIJCxOZBzjvaS4Rvv_2KYq6p2k",-6.3443968,106.738642,750000,12,3,"u1",
  ["WiFi","Kasur","Lemari","Dapur Bersama","Jemuran","Air Galon Gratis"],["Khusus putri","Dilarang membawa tamu pria ke kamar","Gerbang dikunci pukul 22.00 WIB"],
  "Kost putri sederhana dan terjangkau, hanya beberapa langkah dari kawasan UNPAM Pusat. Suasana tenang dengan dapur bersama dan area jemur.",500000,("Token sendiri","Termasuk","Rp 25.000 / bulan","Rp 10.000 / hari"),{},True,False),
 ("Guest House & Kost Akomurasih","Campur","UNPAM Pusat","Jl. Kemuning 1 No.61, Pamulang Barat","ChIJxzx2g3rvaS4R4_FmddvT9mw",-6.3511567,106.7348759,950000,14,5,"u2",
  ["AC","Kamar Mandi Dalam","WiFi","Kasur","Lemari","TV","Laundry","Parkir Motor","CCTV","Bebas 24 jam"],["Tamu wajib lapor ke penjaga","Dilarang merokok di dalam kamar","Check-out harian maksimal pukul 12.00"],
  "Guest house sekaligus kost bangunan baru: kamar ber-AC dengan kamar mandi dalam. Bisa disewa harian, mingguan, maupun bulanan — cocok untuk mahasiswa baru yang masih survei.",1000000,("Termasuk","Termasuk","Termasuk","Rp 15.000 / hari"),{'harian':150000,'mingguan':850000},True,False),
 ("Astama Kost Pamulang","Putra","UNPAM Pusat","Blok AX 15, Jl. Permai Raya IV No.6, Pamulang Barat","ChIJT4srRiLvaS4RwroeY7ozEiY",-6.3417214,106.7331256,1300000,10,2,"u1",
  ["AC","Kamar Mandi Dalam","WiFi","Kasur","Lemari","Meja Belajar","Water Heater","Parkir Motor","CCTV"],["Khusus putra","Tamu sampai pukul 21.00","Dilarang membawa hewan peliharaan"],
  "Kost putra di kompleks perumahan yang rapi dan aman. Kamar ber-AC dengan water heater dan meja belajar, cocok untuk yang butuh fokus kuliah.",1300000,("Token sendiri","Termasuk","Termasuk","Rp 10.000 / hari"),{},True,False),
 ("Kost Putri Witanaharja Pamulang","Putri","UNPAM Witana","Jl. Witana Harja II B No.9, Witana Harja Blok B, Pamulang Barat","ChIJI6cypX7vaS4RtRJsxyshZpc",-6.3477,106.7284698,1050000,16,4,"u1",
  ["AC","Kamar Mandi Dalam","WiFi","Kasur","Lemari","Meja Belajar","TV","Parkir Motor","CCTV"],["Khusus putri (muslimah)","Dilarang membawa tamu pria ke dalam kost","Gerbang dikunci pukul 22.00 WIB"],
  "Kost khusus putri di dekat UNPAM Witana, tepi jalan dan dekat masjid, minimarket, serta tempat makan. Kamar lengkap dengan TV, lemari, dan meja belajar.",1050000,("Token sendiri","Termasuk","Termasuk","Rp 10.000 / hari"),{},True,True),
 ("Kost Pak Edi Pamulang khusus Putri","Putri","UNPAM Witana","Jl. H. Sanan No.45, Benda Baru, Pamulang","ChIJx6-kOsTlaS4RyMnbI_ixTQU",-6.3426335,106.7219765,900000,8,1,"u5",
  ["WiFi","Kasur","Lemari","Meja Belajar","Dapur Bersama","Jemuran","Bebas 24 jam"],["Khusus putri","Akses 24 jam dengan kunci pribadi","Tamu hanya di ruang tamu"],
  "Kost putri dikelola langsung oleh pemilik, dekat minimarket dan penjual makanan. Suasana kekeluargaan dengan akses 24 jam.",600000,("Patungan","Termasuk","Termasuk","Rp 5.000 / hari"),{},True,False),
 ("Kost Tikungan Pamulang","Putra","UNPAM Witana","Jl. Witana Harja Raya, Tikungan Kembang, Pamulang","ChIJO8DikxzvaS4Rivi-qmP_H4c",-6.3448709,106.7301291,800000,15,6,"u2",
  ["WiFi","Kasur","Lemari","Parkir Motor","Kulkas Bersama","Jemuran","Air Galon Gratis"],["Khusus putra","Dilarang membawa minuman keras","Patuhi tata tertib lingkungan setempat"],
  "Kost putra hemat di Jl. Witana Harja Raya, hanya beberapa menit berjalan ke UNPAM Witana. Kulkas bersama dan air galon gratis.",400000,("Token sendiri","Termasuk","Termasuk","Rp 5.000 / hari"),{},False,False),
 ("Kost King Viktor","Campur","UNPAM Viktor","Babakan, Setu, Tangerang Selatan (tepi Jl. Buaran)","ChIJe2RY0yblaS4Rrkr_UIoFH-M",-6.3513253,106.6899476,1500000,18,3,"u2",
  ["AC","Kamar Mandi Dalam","WiFi","Kasur","Lemari","Meja Belajar","Parkir Motor","Parkir Mobil","CCTV","Bebas 24 jam"],["Penghuni putra dan putri dipisah lantai","Tamu lawan jenis hanya di area depan","Parkir di dalam pagar, wajib kunci ganda"],
  "Kost bersih dengan pelataran parkir luas di dalam pagar dan CCTV. Kamar ber-AC dan kamar mandi dalam, dekat UNPAM Viktor.",1500000,("Token sendiri","Termasuk","Termasuk","Rp 15.000 / hari"),{'harian':180000,'mingguan':1000000},True,False),
 ("Cendana Kost dekat Unpam Viktor","Putra","UNPAM Viktor","Gg. Klp. Gading 2 (masuk dari Serpong Paradise City Cluster Cendana), Babakan, Setu","ChIJG4m0K9PlaS4Rf65FsMfXvK0",-6.3519757,106.6959157,850000,12,5,"u5",
  ["WiFi","Kasur","Lemari","Dapur Bersama","Jemuran","Parkir Motor","Kulkas Bersama"],["Khusus putra","Gerbang ditutup pukul 23.00","Jaga kebersihan dapur bersama"],
  "Kost rapi dengan dapur bersama lengkap, area jemur luas, dan WiFi di setiap lantai. Dikelola ibu kost yang sigap menangani keluhan.",500000,("Patungan","Termasuk","Rp 20.000 / bulan","Rp 5.000 / hari"),{},True,False),
]
kost=[]
for i,k in enumerate(K):
    (nama,tipe,kampus,alamat,pid,lat,lng,harga,total,sisa,own,fas,atur,desk,dep,bi,ex,ver,pil)=k
    hp=pp(harga); hp.update(ex)
    kost.append({"id":slug(nama),"ownerId":own,"nama":nama,"tipe":tipe,"kampus":kampus,"alamat":alamat,"placeId":pid,"lat":lat,"lng":lng,
      "jarakM":int(round(hav((lat,lng),CAMP[kampus])/10)*10),"harga":harga,"hargaPeriode":hp,"deposit":dep,
      "biaya":{"listrik":bi[0],"air":bi[1],"kebersihan":bi[2],"denda":bi[3]},
      "kamarTotal":total,"kamarTersedia":sisa,"deskripsi":desk,"fasilitas":fas,"aturan":atur,"fotos":{},"aktif":True,"verifikasi":ver,"pilihan":pil,"dataContoh":True,
      "dibuat":f"2026-10-{i+1:02d}T08:00:00.000Z"})
ID={k['nama']:k['id'] for k in kost}
kid=lambda s:[k['id'] for k in kost if s.lower() in k['nama'].lower()][0]
prof=lambda **kw:dict(kampus="Universitas Pamulang",status="Mahasiswa",**kw)
users=[
 dict(id="u1",nama="Ratna Wijaya",email="pemilik@kosthub.id",hp="081234567801",peranAwal="pemilik",password="demo1234"),
 dict(id="u2",nama="Totno Wijaya",email="totno@kosthub.id",hp="081234567802",peranAwal="pemilik",password="demo1234"),
 dict(id="u3",nama="Andi Pratama",email="pencari@kosthub.id",hp="081234567803",peranAwal="pencari",password="demo1234",**prof(jurusan="Teknik Informatika",semester="5",tentang="Mahasiswa rantau, tidak merokok, biasa pulang sebelum jam 10 malam.")),
 dict(id="u4",nama="Sinta Maharani",email="sinta@kosthub.id",hp="081234567804",peranAwal="pencari",password="demo1234",**prof(jurusan="Akuntansi",semester="3",tentang="Suka belajar kelompok, butuh kamar tenang.")),
 dict(id="u5",nama="Dewi Lestari",email="dewi@kosthub.id",hp="081234567805",peranAwal="pemilik",password="demo1234"),
 dict(id="u6",nama="Rina Kusuma",email="rina@kosthub.id",hp="081234567806",peranAwal="pencari",password="demo1234",**prof(jurusan="Manajemen",semester="1",tentang="Mahasiswa baru, orang tua ingin ikut survei.")),
 dict(id="u7",nama="Bagas Saputra",email="bagas@kosthub.id",hp="081234567807",peranAwal="pencari",password="demo1234",**prof(jurusan="Teknik Mesin",semester="7")),
 dict(id="u8",nama="Salsa Nabila",email="salsa@kosthub.id",hp="081234567808",peranAwal="pencari",password="demo1234",**prof(jurusan="Hukum",semester="5")),
]
def bk(i,kn,uid_,tgl,per,n,akhir,st,cat,dibuat,proses=None,alasan=None):
    k=[x for x in kost if kn.lower() in x['nama'].lower()][0]
    unit=k['harga'] if per=='bulanan' else k['hargaPeriode'][per]
    b=dict(id=i,kostId=k['id'],pencariId=uid_,tanggalMasuk=tgl,periode=per,jumlah=n,tanggalAkhir=akhir,rincian=dict(sewa=unit*n,deposit=k['deposit'],total=unit*n+k['deposit']),catatan=cat,status=st,dibuat=dibuat)
    if proses:b['diprosesAt']=proses
    return b
booking=[
 bk("b1","Tikungan","u3","2026-11-01","bulanan",6,"2027-05-01","disetujui","Mahasiswa semester 5 Teknik Informatika.","2026-10-20T08:00:00.000Z","2026-10-21T08:00:00.000Z"),
 bk("b2","Witanaharja","u4","2026-09-01","bulanan",12,"2027-09-01","disetujui","","2026-08-20T08:00:00.000Z","2026-08-21T08:00:00.000Z"),
 bk("b3","Pak Edi","u6","2026-12-15","bulanan",6,"2027-06-15","menunggu","Pindah dari luar kota, tolong info jam gerbang.","2026-12-03T08:00:00.000Z"),
 bk("b4","Astama","u3","2026-12-20","tigabulan",1,"2027-03-20","menunggu","Bisa survei dulu sebelum pindah?","2026-12-03T10:00:00.000Z"),
]
booking[0]['catatanPemilik']={"teks":"Bayar tepat waktu, ramah.","tag":"Lancar"}
T=lambda d,h,m:f"2026-{d}T{h:02d}:{m:02d}:00.000Z"
def msg(i,room,frm,teks,at,read,sys=False):
    m=dict(id=i,bookingId=room,fromId=None if sys else frm,teks=teks,at=at,dibaca=read)
    if sys:m['tipe']='sistem'
    return m
pesan=[
 msg("m1","b1",None,"Pengajuan sewa untuk Kost Tikungan Pamulang disetujui. Selamat bergabung! Silakan hubungi pemilik lewat sini.",T("10-21",8,0),[],True),
 msg("m2","b1","u3","Terima kasih Pak Totno. Kalau mau ambil kunci kamar bisa kapan ya?",T("10-21",9,10),["u3","u2"]),
 msg("m3","b1","u2","Sama-sama Andi. Kunci bisa diambil tanggal 1 November sore, kamar nomor 7 ya.",T("10-21",9,30),["u2","u3"]),
 msg("m4","b1","u3","Pak, lampu di kamar saya agak berkedip. Mohon dicek ya.",T("12-03",13,0),["u3"]),
 msg("m5","b2",None,"Pengajuan sewa untuk Kost Putri Witanaharja Pamulang disetujui. Selamat bergabung! Silakan hubungi pemilik lewat sini.",T("08-21",8,0),[],True),
 msg("m6","b2","u4","Selamat sore Bu, minggu depan boleh ada keluarga datang berkunjung?",T("12-03",10,0),["u4"]),
 msg("m7","b2","u1","Boleh Sinta, cukup di ruang tamu ya dan mohon lapor ke saya dulu.",T("12-03",10,14),["u1"]),
 msg("m8","q1","u6","Permisi Bu, kamar putri masih kosong? Dan biaya listrik sudah termasuk atau tidak?",T("12-03",9,0),["u6","u1"]),
 msg("m9","q1","u1","Halo Rina, masih ada 3 kamar. Listrik pakai token sendiri ya.",T("12-03",9,12),["u1","u6"]),
 msg("m10","q1","u6","Baik Bu, saya mau survei hari Selasa boleh?",T("12-03",9,30),["u6","u1"]),
 msg("m11","q1","u1","Boleh, silakan ajukan jadwalnya lewat tombol Jadwalkan Survei ya.",T("12-03",9,41),["u1"]),
 msg("m12","q2","u3","Permisi Bu, kamar AC masih ada? Parkir motornya muat berapa?",T("12-04",8,5),["u3"]),
]
tanya=[dict(id="q1",kostId=kid("H. HASAN"),pencariId="u6",dibuat=T("12-03",9,0)),dict(id="q2",kostId=kid("Astama"),pencariId="u3",dibuat=T("12-04",8,5))]
tiket=[dict(id="t1",bookingId="b1",judul="Lampu kamar berkedip",kategori="Perbaikan",deskripsi="Lampu utama berkedip sejak 2 hari lalu.",status="baru",tanggapan="",dibuat=T("12-03",13,5))]
survei=[
 dict(id="s1",kostId=kid("Cendana"),pencariId="u3",tanggal="2026-12-07",jam="10:00",catatan="Datang bersama teman.",status="disetujui",dibuat=T("12-02",9,0)),
 dict(id="s2",kostId=kid("H. HASAN"),pencariId="u6",tanggal="2026-12-08",jam="14:00",catatan="Datang bersama ibu.",status="menunggu",dibuat=T("12-03",9,45)),
 dict(id="s3",kostId=kid("Pak Edi"),pencariId="u4",tanggal="2026-08-10",jam="15:00",catatan="",status="selesai",dibuat="2026-08-05T08:00:00.000Z"),
]
def ul(i,k,u,j,r,t,at,bal=None):
    d=dict(id=i,kostId=kid(k),userId=u,jenis=j,rating=r,teks=t,at=at,balasan=None)
    if bal:d['balasan']=dict(teks=bal,at=at[:10]+"T20:00:00.000Z")
    return d
ulasan=[
 ul("r1","Witanaharja","u4","Penghuni",5,"Kamar luas dan bersih, ibu kost ramah dan cepat tanggap. Ke kampus tinggal jalan kaki.","2026-11-12T10:00:00.000Z","Terima kasih Sinta, semoga betah terus ya!"),
 ul("r2","Witanaharja","u8","Penghuni",4,"Aman dan nyaman, hanya parkir motor agak terbatas kalau malam.","2026-10-02T10:00:00.000Z"),
 ul("r3","Witanaharja","u7","Pernah survei",5,"Bangunan rapi, pemilik menjelaskan aturan dengan jelas saat survei.","2026-09-15T10:00:00.000Z"),
 ul("r4","H. HASAN","u8","Penghuni",5,"Harga bersahabat untuk kantong mahasiswa, dapurnya bersih dan lingkungannya tenang.","2026-11-05T10:00:00.000Z"),
 ul("r5","H. HASAN","u6","Pernah survei",4,"Kamar standar tapi bersih. WiFi cukup untuk kuliah daring.","2026-11-20T10:00:00.000Z"),
 ul("r6","Tikungan","u3","Penghuni",5,"Lokasi strategis ke UNPAM Witana, pemilik fast respon kalau ada keluhan.","2026-11-25T10:00:00.000Z","Terima kasih Andi!"),
 ul("r7","Tikungan","u7","Penghuni",4,"Murah dan cukup lengkap. Air galon gratis sangat membantu.","2026-10-18T10:00:00.000Z"),
 ul("r8","Akomurasih","u7","Penghuni",5,"Bangunan baru, kamar ber-AC dan kamar mandi dalam. Worth it untuk harganya.","2026-11-08T10:00:00.000Z"),
 ul("r9","Akomurasih","u8","Penghuni",5,"Bersih dan aman, bisa sewa mingguan waktu saya masih cari kost tetap.","2026-10-22T10:00:00.000Z"),
 ul("r10","Akomurasih","u4","Pernah survei",4,"Penjaga ramah, kamar rapi. Agak ramai karena ada tamu harian.","2026-09-02T10:00:00.000Z"),
 ul("r11","King Viktor","u7","Penghuni",5,"Parkir luas dalam pagar dan ada CCTV. Kamar ber-AC dingin dan bersih.","2026-11-14T10:00:00.000Z"),
 ul("r12","King Viktor","u8","Penghuni",4,"Nyaman, hanya jarak ke gerbang kampus lumayan kalau hujan.","2026-10-10T10:00:00.000Z"),
 ul("r13","Cendana","u7","Penghuni",4,"Dapur lengkap, tempat jemur besar, ibu kost sigap kalau ada keluhan.","2026-11-02T10:00:00.000Z"),
 ul("r14","Pak Edi","u4","Pernah survei",5,"Pemilik ramah dan akses 24 jam sangat membantu untuk yang sering pulang malam.","2026-08-12T10:00:00.000Z"),
]
pengumuman=[
 dict(id="a1",kostId=kid("Tikungan"),judul="Air mati Sabtu pagi",isi="Ada perbaikan pipa utama Sabtu, 5 Desember pukul 08.00–12.00. Mohon tampung air secukupnya.",at=T("12-03",7,0)),
 dict(id="a2",kostId=kid("Witanaharja"),judul="Pembayaran bulanan paling lambat tanggal 5",isi="Pembayaran kost bulan Desember paling lambat tanggal 5. Transfer ke rekening yang tertera di papan pengumuman.",at=T("12-01",7,0)),
]

# ---- Foto asli (folder public/img/<id>/<slot>.jpg) ----
FM=json.load(open('tools/foto_map.json'))
for k in kost: k['fotos']={sl:f"/img/{k['id']}/{sl}.jpg" for sl in FM.get(k['id'],{})}
# ---- Tahap 2: peran terpisah, status menghuni, log, tagihan ----
from datetime import date, timedelta
def addm(d,n):
    y,m,dd=map(int,d.split('-')); t=m-1+n; y+=t//12; m=t%12+1; return f"{y:04d}-{m:02d}-{dd:02d}"
for u in users: u['peran']=u['peranAwal']
for k in kost:
    if k['nama'].startswith('Cendana'): k['kamarTersedia']=4
booking.append(bk("b5","Cendana","u7","2026-12-10","bulanan",6,"2027-06-10","disetujui","Teknik Mesin semester 7, tidak merokok.","2026-12-01T08:00:00.000Z","2026-12-02T08:00:00.000Z"))
booking.append(bk("b6","H. HASAN","u8","2026-10-01","bulanan",6,"2027-04-01","menghuni","","2026-09-20T08:00:00.000Z","2026-09-21T08:00:00.000Z"))
booking.append(bk("b7","Astama","u7","2026-07-01","bulanan",4,"2026-11-01","selesai","","2026-06-20T08:00:00.000Z","2026-06-21T08:00:00.000Z"))
booking.append(bk("b8","Akomurasih","u8","2026-06-01","bulanan",4,"2026-10-01","selesai","","2026-05-20T08:00:00.000Z","2026-05-21T08:00:00.000Z"))
for b in booking:
    if b['id']=='b1': b['status']='menghuni'
    if b['id']=='b2': b['status']='menghuni'
LOG={'b1':[("menunggu","2026-10-20","Pengajuan dikirim"),("disetujui","2026-10-21","Pengajuan disetujui pemilik"),("menghuni","2026-11-01","Check-in: mulai menghuni kamar")],
 'b2':[("menunggu","2026-08-20","Pengajuan dikirim"),("disetujui","2026-08-21","Pengajuan disetujui pemilik"),("menghuni","2026-09-01","Check-in: mulai menghuni kamar")],
 'b3':[("menunggu","2026-12-03","Pengajuan dikirim")],'b4':[("menunggu","2026-12-03","Pengajuan dikirim")],
 'b5':[("menunggu","2026-12-01","Pengajuan dikirim"),("disetujui","2026-12-02","Pengajuan disetujui pemilik")],
 'b6':[("menunggu","2026-09-20","Pengajuan dikirim"),("disetujui","2026-09-21","Pengajuan disetujui pemilik"),("menghuni","2026-10-01","Check-in: mulai menghuni kamar")]}
LOG['b7']=[("menunggu","2026-06-20","Pengajuan dikirim"),("disetujui","2026-06-21","Pengajuan disetujui pemilik"),("menghuni","2026-07-01","Check-in: mulai menghuni kamar"),("selesai","2026-11-01","Sewa diakhiri oleh pemilik")]
LOG['b8']=[("menunggu","2026-05-20","Pengajuan dikirim"),("disetujui","2026-05-21","Pengajuan disetujui pemilik"),("menghuni","2026-06-01","Check-in: mulai menghuni kamar"),("selesai","2026-10-01","Sewa diakhiri oleh pemilik")]
for b in booking: b['log']=[dict(status=s_,at=d+"T08:00:00.000Z",ket=k_) for s_,d,k_ in LOG[b['id']]]
tagihan=[]
def tg(bid,i,due,jml,status,**kw):
    b=[x for x in booking if x['id']==bid][0]
    ket="Sewa bulan ke-1 + deposit" if i==0 else f"Sewa bulan ke-{i+1}"
    d=dict(id=f"g_{bid}_{i+1}",bookingId=bid,kostId=b['kostId'],pencariId=b['pencariId'],urut=i+1,ket=ket,jumlah=jml,jatuhTempo=due,status=status,dibuat=b['dibuat'])
    d.update(kw); tagihan.append(d)
def seri(bid,statuses,extra={}):
    b=[x for x in booking if x['id']==bid][0]; k=[x for x in kost if x['id']==b['kostId']][0]
    for i in range(b['jumlah']):
        st=statuses.get(i,'belum'); due=addm(b['tanggalMasuk'],i)
        if bid=='b5' and i==0: due="2026-12-08"
        kw=dict(extra.get(i,{}))
        if st=='lunas': kw.setdefault('dibayarAt',due+"T03:00:00.000Z"); kw.setdefault('bukti',dict(metode='Transfer Bank',referensi=f"TRX-{bid}{i}",catatan='',at=due+"T02:00:00.000Z"))
        tg(bid,i,due,k['harga']+(k['deposit'] if i==0 else 0),st,**kw)
seri('b1',{0:'lunas'})
seri('b2',{0:'lunas',1:'lunas',2:'lunas',3:'menunggu'},{2:dict(dibayarAt="2026-12-01T03:00:00.000Z"),3:dict(bukti=dict(metode='Transfer Bank',referensi='TRX-88213',catatan='Transfer dari rekening BNI',at="2026-12-04T09:00:00.000Z"))})
seri('b5',{})
seri('b7',{0:'lunas',1:'lunas',2:'lunas',3:'lunas'})
seri('b8',{0:'lunas',1:'lunas',2:'lunas',3:'lunas'})
seri('b6',{0:'lunas',1:'lunas'},{2:dict(pengingat=1,pengingatAt="2026-12-02T08:00:00.000Z")})
pesan+= [
 msg("m13","b6",None,"Pengajuan sewa untuk KOST PUTRI & KONTRAKAN H. HASAN disetujui. Selamat bergabung!",T("09-21",8,0),[],True),
 dict(id="m14",bookingId="b6",fromId="u1",teks='Halo Salsa, pengingat pembayaran dari KOST PUTRI & KONTRAKAN H. HASAN: tagihan "Sewa bulan ke-3" sebesar Rp 750.000 jatuh tempo 1 Desember 2026 (jatuh tempo hari ini). Mohon segera dibayar lewat menu Riwayat Sewa › Pembayaran. Terima kasih.',at=T("12-02",8,0),dibaca=["u1"],otomatis=True),
 msg("m15","b5",None,"Pengajuan sewa untuk Cendana Kost dekat Unpam Viktor disetujui. Tagihan pertama sudah dibuat di Riwayat Sewa › Pembayaran.",T("12-02",8,0),[],True),
 msg("m16","b2",None,"Pembayaran \"Sewa bulan ke-4\" (Rp 1.050.000) dikirim via Transfer Bank, menunggu konfirmasi pemilik.",T("12-04",9,0),[],True),
]


# ---- Gelombang 2-3: unit kamar, perpanjangan, pengaturan, poin ----
NAMES=["Hendra","Putri A.","Rizky","Maya","Fajar","Nadia","Yoga","Dewi S.","Agus","Lia","Bima","Tari","Eko","Sari","Doni","Wulan","Ilham","Citra"]
for k in kost:
    t=k['kamarTotal']; sisa=k['kamarTersedia']; non=t-sisa
    units=[{'no':f"{chr(65+i//8)}{i%8+1}",'status':'kosong'} for i in range(t)]; idx=0
    for b in booking:
        if b['kostId']==k['id'] and b['status'] in ('disetujui','menghuni'):
            units[idx].update(status='terisi',bookingId=b['id']); b['unitNo']=units[idx]['no']; idx+=1
    perb=1 if k['nama'].startswith('Astama') else 0
    for j in range(non-idx-perb):
        units[idx].update(status='terisi',penghuni=NAMES[(idx*3+len(k['nama']))%len(NAMES)]); idx+=1
    for j in range(perb): units[idx].update(status='perbaikan',catatan='AC rusak, menunggu teknisi'); idx+=1
    k['unit']=units; k['kamarTotal']=t; k['kamarTersedia']=sum(1 for u in units if u['status']=='kosong')
for k,v in zip(kost,[412,236,188,305,142,276,358,221]): k['dilihat']=v
for u in users:
    if u['id']=='u2': u['autoPengingat']=True
    if u['id']=='u1': u['autoPengingat']=False
b2=[b for b in booking if b['id']=='b2'][0]; k2=[k for k in kost if k['id']==b2['kostId']][0]
b2['perpanjangan']=dict(periode='enambulan',jumlah=1,status='menunggu',at="2026-12-04T10:00:00.000Z",total=k2['hargaPeriode']['enambulan'],akhirBaru=addm(b2['tanggalAkhir'],6))
b2['log'].append(dict(status='menghuni',at="2026-12-04T10:00:00.000Z",ket="Mengajukan perpanjangan 6 bulanan (1x)"))
survei.append(dict(id="s4",kostId=kid("Tikungan"),pencariId="u3",tanggal="2026-10-10",jam="15:00",catatan="",status="selesai",dibuat="2026-10-05T08:00:00.000Z",diprosesAt="2026-10-10T16:00:00.000Z"))

json.dump(dict(users=users,kost=kost,booking=booking,pesan=pesan,tiket=tiket,pengumuman=pengumuman,tanya=tanya,survei=survei,ulasan=ulasan,tagihan=tagihan),open('data/seed.json','w'),ensure_ascii=False,indent=1)
for k in kost: print(k['id'],k['kampus'],k['jarakM'],'m',k['harga'],k['hargaPeriode'])
