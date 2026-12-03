/* Mesin hitung pesangon dan lembur — murni (tanpa DOM) agar bisa diuji.
   Seluruh angka bersumber dari teks UU No. 27 Tahun 2026: Pasal 116, 125, 231–251.
   Hasilnya perkiraan; "paling sedikit" berarti perjanjian/peraturan perusahaan boleh lebih baik. */
const UUCalc=(function(){
  /* Pasal 232 ayat (2): uang pesangon menurut masa kerja (tahun penuh) */
  const pesBulan=y=>y>=8?9:[1,2,3,4,5,6,7,8][Math.max(0,y)];
  /* Pasal 232 ayat (3): uang penghargaan masa kerja; belum ada bila masa kerja < 3 tahun */
  const UPMK=[[24,10],[21,8],[18,7],[15,6],[12,5],[9,4],[6,3],[3,2]];
  const upmkBulan=y=>{for(const [t,b] of UPMK)if(y>=t)return b;return 0};

  /* pes/upmk = faktor pengali; uph = ada uang penggantian hak; pisah = ada uang pisah (Pasal 233) */
  const ALASAN=[
    {id:'a1',l:'Penggabungan, peleburan, pengambilalihan, atau pemisahan Perusahaan — Pekerja/Buruh tidak bersedia melanjutkan',ps:'236',ay:'(1)',pes:1,upmk:1,uph:1},
    {id:'a2',l:'Penggabungan, peleburan, pengambilalihan, atau pemisahan Perusahaan — Pemberi Kerja tidak bersedia menerima Pekerja/Buruh',ps:'236',ay:'(2)',pes:2,upmk:1,uph:1},
    {id:'b',l:'Perusahaan tutup karena rugi terus-menerus selama 2 tahun',ps:'237',pes:1,upmk:1,uph:1},
    {id:'c',l:'Perusahaan tutup karena keputusan pemilik (tutup permanen)',ps:'238',pes:1,upmk:1.5,uph:1},
    {id:'d',l:'Keadaan memaksa (kahar)',ps:'239',pes:1,upmk:1,uph:1},
    {id:'ef',l:'Penundaan kewajiban pembayaran utang (PKPU) atau pailit',ps:'240',pes:1,upmk:1,uph:1},
    {id:'g',l:'Pekerja/Buruh mengajukan PHK karena perbuatan Pemberi Kerja',ps:'241',ay:'(1)',pes:2,upmk:1,uph:1},
    {id:'h',l:'Lembaga penyelesaian perselisihan menyatakan Pemberi Kerja tidak melakukan perbuatan itu, lalu Pemberi Kerja memutuskan PHK',ps:'241',ay:'(2)',pes:0,upmk:0,uph:1,pisah:1},
    {id:'i',l:'Pekerja/Buruh mengundurkan diri atas kemauan sendiri',ps:'242',pes:0,upmk:0,uph:1,pisah:1},
    {id:'j',l:'Mangkir 5 hari kerja atau lebih berturut-turut (dikualifikasikan mengundurkan diri)',ps:'243',pes:0,upmk:0,uph:1,pisah:1},
    {id:'k',l:'Pelanggaran ketentuan setelah surat peringatan pertama, kedua, dan ketiga',ps:'244',pes:1,upmk:1,uph:1},
    {id:'l3',l:'Ditahan pihak berwajib 6 bulan, menyebabkan kerugian Perusahaan',ps:'245',ay:'(3)',pes:0,upmk:0,uph:1,pisah:1},
    {id:'l4',l:'Ditahan pihak berwajib 6 bulan, tidak menyebabkan kerugian Perusahaan',ps:'245',ay:'(4)',pes:0,upmk:1,uph:1},
    {id:'l6',l:'Ditahan, pengadilan memutuskan bersalah sebelum 6 bulan berakhir',ps:'245',ay:'(6)',pes:0,upmk:0,uph:1,pisah:1},
    {id:'m',l:'Sakit berkepanjangan atau disabilitas akibat kecelakaan kerja, lebih dari 12 bulan',ps:'246',pes:2,upmk:2,uph:1},
    {id:'n',l:'Memasuki usia pensiun',ps:'247',pes:2,upmk:1,uph:1,note:'Pasal 248: iuran program pensiun yang dibayar penuh Pemberi Kerja dapat diperhitungkan sebagai bagian pemenuhan kewajiban ini; jika manfaat pensiun sekaligus lebih kecil, selisihnya dibayar Pemberi Kerja. Dapat diatur lain dalam Perjanjian Kerja, Peraturan Perusahaan, atau Perjanjian Kerja Bersama.'},
    {id:'o',l:'Pekerja/Buruh meninggal dunia (diberikan kepada ahli waris)',ps:'249',pes:2,upmk:1,uph:1},
    {id:'mikro',l:'Pemberi Kerja usaha mikro atau usaha kecil',ps:'250',kesepakatan:1},
    {id:'kt',l:'Pengakhiran hubungan pekerjaan tertentu (Pasal 102)',ps:'251',kesepakatan:1}
  ];
  const A=Object.fromEntries(ALASAN.map(a=>[a.id,a]));
  const num=v=>{v=Number(v);return isFinite(v)&&v>0?v:0};

  /* Pasal 234: dasar = upah pokok + tunjangan tetap; harian = 30 × upah sehari; satuan hasil = rata-rata 12 bulan,
     dan bila lebih rendah dari upah minimum, dasarnya upah minimum. */
  function upahDasar({mode,pokok,tunjangan,harian,rataRata,minimum}){
    if(mode==='hari'){return {nilai:30*num(harian),ps:'234 ayat (2)',ket:'30 × upah sehari'}}
    if(mode==='hasil'){const r=num(rataRata),m=num(minimum);
      if(m&&r<m)return {nilai:m,ps:'234 ayat (4)',ket:'upah minimum (rata-rata penghasilan lebih rendah dari upah minimum)'};
      return {nilai:r,ps:'234 ayat (3)',ket:'rata-rata penghasilan 12 bulan terakhir'}}
    return {nilai:num(pokok)+num(tunjangan),ps:'234 ayat (1)',ket:'upah pokok + tunjangan tetap'}}

  function hitungPHK(o){
    const R=A[o.alasan];if(!R)return {error:'Pilih alasan PHK.'};
    const bulan=Math.floor(num(o.tahun)*12+num(o.bulan)),yrs=Math.floor(bulan/12);
    const base=upahDasar(o),upah=base.nilai;
    const out={alasan:R,tahun:yrs,masaBulan:bulan,upah,upahKet:base,rows:[],notes:[],total:0};
    if(R.kesepakatan){out.kesepakatan=true;return out}
    if(!upah){out.error='Isi upah terlebih dahulu.';return out}
    const row=(k,l,f,j,ref)=>{out.rows.push({k,l,f,j,ref});out.total+=j};
    if(R.pes){const b=pesBulan(yrs);row('pes','Uang pesangon',b+' bulan Upah × '+R.pes+' kali',b*R.pes*upah,'232 ayat (2), '+R.ps+(R.ay?' ayat '+R.ay:''))}
    if(R.upmk){
      const b=upmkBulan(yrs);
      if(b)row('upmk','Uang penghargaan masa kerja',b+' bulan Upah × '+String(R.upmk).replace('.',',')+' kali',b*R.upmk*upah,'232 ayat (3), '+R.ps+(R.ay?' ayat '+R.ay:''));
      else out.notes.push('Masa kerja kurang dari 3 tahun: belum ada uang penghargaan masa kerja (Pasal 232 ayat (3)).')}
    if(R.uph){
      const hari=num(o.cutiHari),pemb=num(o.cutiPembagi)||30;
      const cuti=hari?hari/pemb*upah:0,ongkos=num(o.ongkos),lain=num(o.lainnya);
      const uph=cuti+ongkos+lain;
      row('uph','Uang penggantian hak',(hari?'cuti '+hari+' hari ÷ '+pemb+' × Upah':'cuti: 0')+(ongkos?' + ongkos pulang':'')+(lain?' + hal lain':''),uph,'232 ayat (4)');
      out.notes.push('Rumus nilai cuti yang belum diambil tidak ditetapkan dalam UU ini; kalkulator memakai Upah ÷ pembagi pilihan Anda. Sesuaikan dengan Perjanjian Kerja, Peraturan Perusahaan, atau Perjanjian Kerja Bersama.')}
    if(R.pisah){
      const own=num(o.pisah);
      if(own)row('pisah','Uang pisah (aturan Perusahaan)','sesuai aturan Perusahaan',own,'233 ayat (3)');
      else row('pisah','Uang pisah (batas bawah)','paling sedikit 1 bulan Upah',upah,'233 ayat (2)');
      out.notes.push('Uang pisah: jika Perusahaan tidak mengatur besarannya, dapat ditetapkan paling sedikit 1 bulan Upah; jika aturan Perusahaan lebih baik, yang berlaku aturan itu (Pasal 233).')}
    if(R.note)out.notes.push(R.note);
    if(base.ps!=='234 ayat (1)')out.notes.push('Dasar Upah: '+base.ket+' (Pasal '+base.ps+').');
    out.notes.push('Angka pada Pasal 232 adalah ketentuan paling sedikit; perjanjian atau peraturan yang lebih baik bagi Pekerja/Buruh dapat berlaku.');
    return out}

  /* Lembur — Pasal 116 (hari kerja) dan Pasal 125 (istirahat mingguan / libur resmi) */
  const LEMBUR={
    biasa:{l:'Hari kerja biasa',ref:'Pasal 116 ayat (2)',t:[[1,1.5],[Infinity,2]]},
    istirahat6:{l:'Istirahat mingguan / libur resmi — 6 hari kerja (40 jam/minggu)',ref:'Pasal 125 ayat (3) huruf a',t:[[7,2],[1,3],[3,4]]},
    terpendek6:{l:'Libur resmi pada hari kerja terpendek — 6 hari kerja',ref:'Pasal 125 ayat (3) huruf b',t:[[5,2],[1,3],[3,4]]},
    istirahat5:{l:'Istirahat mingguan / libur resmi — 5 hari kerja (40 jam/minggu)',ref:'Pasal 125 ayat (4)',t:[[8,2],[1,3],[3,4]]}
  };
  function hitungLembur({upahBulan,entri}){
    const ub=num(upahBulan);if(!ub)return {error:'Isi upah pokok dan tunjangan tetap.'};
    const jam=ub/173,out={upahJam:jam,baris:[],total:0,peringatan:[]};let jamBiasa=0;
    for(const e of entri||[]){
      const L=LEMBUR[e.jenis];const h=num(e.jam);if(!L||!h)continue;
      let sisa=h,mulai=0;const det=[];let sub=0;
      for(const [cap,m] of L.t){
        if(sisa<=0)break;const ambil=Math.min(sisa,cap);
        det.push({dari:mulai+1,sampai:mulai+ambil,m,jumlah:ambil*m*jam});sub+=ambil*m*jam;sisa-=ambil;mulai+=ambil}
      if(sisa>0)out.peringatan.push(L.l+': '+h+' jam melebihi tabel yang diatur ('+(h-sisa)+' jam); kelebihan '+sisa+' jam tidak dihitung.');
      if(e.jenis==='biasa'){jamBiasa+=h;if(h>4)out.peringatan.push('Lembur hari kerja biasa maksimal 4 jam sehari (Pasal 116 ayat (1) huruf c); entri '+h+' jam melebihi batas itu.')}
      out.baris.push({jenis:e.jenis,l:L.l,ref:L.ref,jam:h,det,sub});out.total+=sub}
    if(jamBiasa>18)out.peringatan.push('Total lembur hari kerja biasa pada entri ini '+jamBiasa+' jam; batasnya 18 jam seminggu (Pasal 116 ayat (1) huruf c). Abaikan bila entri mencakup lebih dari satu minggu.');
    if(out.baris.length)out.peringatan.push('Batas jam lembur tidak berlaku bagi sektor usaha atau pekerjaan tertentu (Pasal 116 ayat (4)). Lembur juga memerlukan persetujuan Pekerja/Buruh dan perintah tertulis dan/atau digital (Pasal 116 ayat (1)).');
    return out}

  return {pesBulan,upmkBulan,ALASAN,LEMBUR,hitungPHK,hitungLembur,upahDasar};
})();
if(typeof module!=='undefined')module.exports=UUCalc;
