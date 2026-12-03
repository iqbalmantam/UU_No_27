// Uji kalkulator terhadap teks UU. Jalankan: node tools/uji-kalkulasi.mjs
import {createRequire} from 'module';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const require=createRequire(root+'/');
const C=require(root+'/kalkulasi.js');
import fs from 'node:fs';
const {D:DATA}=new Function(fs.readFileSync(root+'/data.js','utf8')+';return {D}')();
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:(fail++,console.log('  ✗ GAGAL:',m))};
const near=(a,b)=>Math.abs(a-b)<0.5;
/* 1. Cocokkan tabel dengan teks Pasal 232 */
const t=DATA.find(d=>d.n==='232').p.join('\n');
const ay2=t.slice(t.indexOf('(2) Uang pesangon'),t.indexOf('(3) Uang penghargaan'));
const ay3=t.slice(t.indexOf('(3) Uang penghargaan'),t.indexOf('(4) Uang penggantian'));
const parse=s=>[...s.matchAll(/masa kerja (\d+) \([^)]*\) tahun(?: atau lebih)?(?:, tetapi kurang dari (\d+))?[^;]*?mendapat (\d+) \(/g)].map(m=>({dari:+m[1],ke:m[2]?+m[2]:Infinity,bln:+m[3]}));
const kurang1=ay2.match(/masa kerja kurang dari 1 \(satu\) tahun, mendapat (\d+)/);
const pes=parse(ay2),upm=parse(ay3);
console.log('Tabel terurai: pesangon',pes.length,'+1 baris "kurang dari 1 tahun"; UPMK',upm.length);
ok(pes.length===8&&upm.length===8,'jumlah baris tabel');
ok(+kurang1[1]===C.pesBulan(0),'pesangon <1 tahun');
for(const r of pes){for(const y of [r.dari,r.ke===Infinity?r.dari+5:r.ke-1])ok(C.pesBulan(y)===r.bln,`pesangon ${y} th = ${r.bln} bln (dapat ${C.pesBulan(y)})`)}
for(const r of upm){for(const y of [r.dari,r.ke===Infinity?r.dari+5:r.ke-1])ok(C.upmkBulan(y)===r.bln,`UPMK ${y} th = ${r.bln} bln (dapat ${C.upmkBulan(y)})`)}
ok(C.upmkBulan(2)===0&&C.upmkBulan(0)===0,'UPMK 0 bila <3 tahun');
/* 2. Pengali per alasan dicocokkan dengan teks pasal 236-249 (ayat yang dirujuk) */
const P=n=>DATA.find(d=>d.n===n).p.join(' ');
const faktor=(txt,jenis)=>{
  let m=txt.match(new RegExp('(?:'+jenis+')[^;.]*?(?:sebesar )?(\\d+(?:,\\d+)?) \\('));
  if(!m)m=txt.match(new RegExp('(\\d+(?:,\\d+)?) \\([a-z ]+\\) kali (?:'+jenis+')'));
  return m?+m[1].replace(',','.'):null};
const potong=(full,a,b)=>{if(!a)return full;const i=full.indexOf(a);const j=b?full.indexOf(b,i+1):-1;return full.slice(i,j>0?j:undefined)};
const cek=(id,pasal,ayatStart,ayatEnd)=>{const s=potong(P(pasal),ayatStart,ayatEnd);
  const a=C.ALASAN.find(x=>x.id===id);const fp=faktor(s,'uang pesangon'),fu=faktor(s,'uang penghargaan masa kerja');
  ok((fp||0)===a.pes,`${id}: pesangon teks=${fp||0} kode=${a.pes}`);ok((fu||0)===a.upmk,`${id}: UPMK teks=${fu||0} kode=${a.upmk}`)};
cek('a1','236','(1) Pemberi','. (2) Pemberi');cek('a2','236','. (2) Pemberi');cek('b','237');cek('c','238');cek('d','239');cek('ef','240');
cek('g','241','(1) Pemberi','. (2) Dalam');cek('k','244');cek('m','246');cek('n','247');cek('o','249');
cek('l4','245','. (4) ','. (5) ');
/* 3. Contoh hitung manual */
let r=C.hitungPHK({alasan:'a2',tahun:5,bulan:0,mode:'bulan',pokok:8e6,tunjangan:2e6});
ok(near(r.rows.find(x=>x.k==='pes').j,2*6*10e6),'a2 5th pesangon = 120 jt');ok(near(r.rows.find(x=>x.k==='upmk').j,1*2*10e6),'a2 5th UPMK = 20 jt');
r=C.hitungPHK({alasan:'m',tahun:25,bulan:3,mode:'bulan',pokok:5e6,tunjangan:0});
ok(near(r.rows.find(x=>x.k==='pes').j,2*9*5e6),'m 25th pesangon 2×9');ok(near(r.rows.find(x=>x.k==='upmk').j,2*10*5e6),'m 25th UPMK 2×10');
r=C.hitungPHK({alasan:'i',tahun:2,bulan:0,mode:'bulan',pokok:4e6,tunjangan:0,cutiHari:6,cutiPembagi:30});
ok(!r.rows.some(x=>x.k==='pes'||x.k==='upmk'),'resign tanpa pesangon/UPMK');ok(near(r.rows.find(x=>x.k==='uph').j,6/30*4e6),'UPH cuti 6/30');ok(near(r.rows.find(x=>x.k==='pisah').j,4e6),'uang pisah min 1 bln');
r=C.hitungPHK({alasan:'i',tahun:2,mode:'bulan',pokok:4e6,pisah:6e6});ok(near(r.rows.find(x=>x.k==='pisah').j,6e6),'uang pisah aturan perusahaan');
r=C.hitungPHK({alasan:'c',tahun:3,mode:'bulan',pokok:1e6});ok(near(r.rows.find(x=>x.k==='upmk').j,2*1.5*1e6),'c: UPMK 1,5×');
r=C.hitungPHK({alasan:'k',tahun:2,mode:'bulan',pokok:1e6});ok(r.notes.some(n=>/kurang dari 3 tahun/.test(n)),'catatan UPMK <3 th');
r=C.hitungPHK({alasan:'b',tahun:4,mode:'hari',harian:200000});ok(near(r.upah,6e6),'harian ×30');
r=C.hitungPHK({alasan:'b',tahun:4,mode:'hasil',rataRata:2e6,minimum:3e6});ok(near(r.upah,3e6),'satuan hasil < UM → UM');
r=C.hitungPHK({alasan:'mikro'});ok(r.kesepakatan===true,'mikro = kesepakatan');
r=C.hitungPHK({alasan:'b',tahun:1});ok(!!r.error,'tanpa upah → error');
/* 4. Lembur */
const up=17.3e6;let l=C.hitungLembur({upahBulan:up,entri:[{jenis:'biasa',jam:3}]});
ok(near(l.upahJam,100000),'upah sejam = /173');ok(near(l.total,1.5*1e5+2*2*1e5),'biasa 3 jam = 550 rb');
ok(near(C.hitungLembur({upahBulan:up,entri:[{jenis:'istirahat6',jam:9}]}).total,(7*2+3+4)*1e5),'6 hari libur 9 jam');
ok(near(C.hitungLembur({upahBulan:up,entri:[{jenis:'istirahat6',jam:11}]}).total,(7*2+3+3*4)*1e5),'6 hari libur 11 jam');
ok(near(C.hitungLembur({upahBulan:up,entri:[{jenis:'terpendek6',jam:7}]}).total,(5*2+3+4)*1e5),'terpendek 7 jam');
ok(near(C.hitungLembur({upahBulan:up,entri:[{jenis:'istirahat5',jam:10}]}).total,(8*2+3+4)*1e5),'5 hari libur 10 jam');
ok(near(C.hitungLembur({upahBulan:up,entri:[{jenis:'istirahat5',jam:12}]}).total,(8*2+3+3*4)*1e5),'5 hari libur 12 jam');
l=C.hitungLembur({upahBulan:up,entri:[{jenis:'istirahat5',jam:14}]});ok(l.peringatan.some(p=>/melebihi tabel/.test(p)),'lebih dari tabel → peringatan');
l=C.hitungLembur({upahBulan:up,entri:[{jenis:'biasa',jam:5}]});ok(l.peringatan.some(p=>/4 jam sehari/.test(p)),'>4 jam → peringatan');
l=C.hitungLembur({upahBulan:up,entri:[{jenis:'biasa',jam:4},{jenis:'biasa',jam:4},{jenis:'biasa',jam:4},{jenis:'biasa',jam:4},{jenis:'biasa',jam:4}]});ok(l.peringatan.some(p=>/18 jam/.test(p)),'>18 jam → peringatan');
ok(!!C.hitungLembur({upahBulan:0,entri:[]}).error,'lembur tanpa upah → error');
console.log(`Hasil: ${pass} lulus, ${fail} gagal`);process.exit(fail?1:0);
