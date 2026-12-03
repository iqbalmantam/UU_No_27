// Membangun extra.js dari data.js + data/ringkasan.json + data/faq.json.
// Jalankan: node tools/build-extra.mjs   (dari folder proyek)
// Semua isi hasil turunan (topik, glosarium, checklist) diambil langsung dari teks UU di data.js.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const rd=f=>fs.readFileSync(path.join(root,f),'utf8');
const {D}=new Function(rd('data.js')+';return {D,X}')();
const RING=JSON.parse(rd('data/ringkasan.json'));
const FAQ=JSON.parse(rd('data/faq.json'));
const IDX=new Map(D.map(d=>[d.n,d]));
const text=d=>d.p.join(' ').toLowerCase();
const warn=[];

/* ---------- Ringkasan ---------- */
for(const d of D)if(!RING[d.n])warn.push('ringkasan hilang: Pasal '+d.n);
const SUM={};for(const d of D)if(RING[d.n])SUM[d.n]=RING[d.n].trim();

/* ---------- Topik ---------- */
const TOPICS=[
  {id:'phk',l:'PHK & pesangon',bab:['BAB XV ','BAB XVI '],kw:['pemutusan hubungan kerja','uang pesangon','uang penghargaan masa kerja','uang penggantian hak','uang pisah','dana cadangan pesangon']},
  {id:'kerja',l:'Hubungan kerja & kontrak',bab:['BAB XI ','BAB XII '],kw:['perjanjian kerja','waktu tertentu','waktu tidak tertentu','alih daya','masa percobaan','hubungan kerja']},
  {id:'upah',l:'Upah & THR',bab:[],kw:['upah minimum','tunjangan hari raya','struktur dan skala','pengupahan','upah kerja lembur','denda','upah']},
  {id:'waktu',l:'Waktu kerja, lembur & cuti',bab:[],kw:['waktu kerja','waktu istirahat','cuti','istirahat mingguan','hari libur resmi','kerja lembur','istirahat panjang','jam kerja','ibadah']},
  {id:'k3',l:'K3, jaminan sosial & kesejahteraan',bab:[],min:1,kw:['keselamatan dan kesehatan kerja','k3','kecelakaan kerja','penyakit akibat kerja','jaminan sosial','jaminan hari tua','jaminan pensiun','jaminan kehilangan pekerjaan','jaminan kematian','kesejahteraan','koperasi']},
  {id:'khusus',l:'Pelindungan khusus (perempuan, Anak, disabilitas)',bab:[],min:1,kw:['penyandang disabilitas','disabilitas','perempuan','hamil','melahirkan','menyusui','haid','keguguran','pekerja anak','/\\banak\\b(?! perusahaan)/','kekerasan seksual','pelecehan','laktasi','diskriminasi']},
  {id:'hi',l:'Hubungan industrial (serikat, PKB, mogok)',bab:['BAB XIV '],kw:['serikat pekerja','perjanjian kerja bersama','peraturan perusahaan','mogok kerja','penutupan perusahaan','perselisihan hubungan industrial','mediasi','konsiliasi','arbitrase','bipartit','tripartit','pengadilan hubungan industrial','organisasi pengusaha']},
  {id:'tka',l:'Tenaga Kerja Asing',bab:['BAB X '],kw:['tenaga kerja asing']},
  {id:'latih',l:'Pelatihan, pemagangan & produktivitas',bab:['BAB V ','BAB VI '],kw:['pelatihan kerja','pemagangan','produktivitas','kompetensi kerja']},
  {id:'tempat',l:'Penempatan & kesempatan kerja',bab:['BAB VII ','BAB VIII ','BAB IX '],kw:['penempatan tenaga kerja','lowongan','kesempatan kerja','sektor informal','pekerja migran','lembaga penempatan']},
  {id:'awas',l:'Pengawasan & pembinaan',bab:['BAB XVII ','BAB XVIII ','BAB XIX '],kw:['pengawas ketenagakerjaan','pengawasan','pembinaan','penyidik']},
  {id:'pidana',l:'Sanksi & pidana',bab:['BAB XX '],kw:['dipidana','pidana penjara','pidana denda','sanksi administratif','korporasi']},
  {id:'umum',l:'Ketentuan umum & peralihan',bab:['BAB I ','BAB II ','BAB III ','BAB IV ','BAB XXI ','BAB XXII ','BAB XXIII '],kw:[]}
];
const count=(s,k)=>k[0]==='/'?(s.match(new RegExp(k.slice(1,-1),'g'))||[]).length:s.split(k).length-1;
const TAG={};let none=[];
for(const d of D){
  const t=text(d),sc=[],weak=[];
  for(const tp of TOPICS){
    let s=tp.bab.some(b=>(d.b+' ').startsWith(b))?3:0;
    for(const k of tp.kw)s+=Math.min(count(t,k),2);
    if(s>=(tp.min||2))sc.push([tp.id,s]);else if(s>=1)weak.push([tp.id,s]);
  }
  sc.sort((a,b)=>b[1]-a[1]);weak.sort((a,b)=>b[1]-a[1]);
  const ids=sc.slice(0,3).map(x=>x[0]);
  if(!ids.length&&weak.length)ids.push(weak[0][0]);
  if(!ids.length)none.push(d.n);else TAG[d.n]=ids;
}
if(none.length)warn.push('tanpa topik: '+none.join(','));
const tcount=Object.fromEntries(TOPICS.map(t=>[t.id,Object.values(TAG).filter(a=>a.includes(t.id)).length]));

/* ---------- Glosarium (Pasal 1) ---------- */
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const GLOS=[];
for(const p of IDX.get('1').p.slice(1)){
  const m=p.match(/^(\d+)\.?\s+(.*)$/);
  if(m){
    let t,def;
    const m2=m[2].match(/^(.*?) yang selanjutnya disebut (\S+) adalah (.*)$/);
    const m3=m[2].match(/^(.*?) adalah:?\s*(.*)$/);
    if(m2){t=cap(m2[1])+' ('+m2[2]+')';def=m2[3]}else if(m3){t=cap(m3[1]);def=m3[2]}else{warn.push('definisi tak terurai: '+p.slice(0,50));continue}
    GLOS.push({t,d:cap(def.trim()),items:[]});
  }else if(/^[a-z]\.\s/.test(p)&&GLOS.length)GLOS[GLOS.length-1].items.push(p);
}
if(GLOS.length<40)warn.push('glosarium hanya '+GLOS.length+' istilah');
const SINGKATAN=[
  ['PHK','Pemutusan Hubungan Kerja','231'],['PKWT','Perjanjian Kerja waktu tertentu','82'],['PKWTT','Perjanjian Kerja waktu tidak tertentu','92'],
  ['THR','tunjangan hari raya keagamaan','134'],['UMP / UMK','Upah minimum provinsi / kabupaten-kota','137'],['UPMK','uang penghargaan masa kerja','232'],
  ['UPH','uang penggantian hak','232'],['PKB','Perjanjian Kerja Bersama','187'],['PP','Peraturan Perusahaan','175'],['SP/SB','Serikat Pekerja/Serikat Buruh','1'],
  ['PHI','Perselisihan Hubungan Industrial','1'],['TKA','Tenaga Kerja Asing','1'],['Outsourcing','Alih daya','95']
];
for(const s of SINGKATAN)if(!IDX.has(s[2]))warn.push('singkatan merujuk pasal tak ada: '+s[0]);

/* ---------- Checklist kepatuhan (kalimat "wajib" milik Pemberi Kerja/Pengusaha/Perusahaan) ---------- */
const rx=/\b(?:Pemberi Kerja|Pengusaha|Perusahaan)\b[^.;:]{0,240}?\bwajib\b/i;
const CHK=[];
for(const d of D){
  if(d.b.startsWith('BAB XX —'))continue;
  let k=0;
  for(const par of d.p){
    for(const cl of par.split(/(?=\(\d+\)\s)/)){
      const c=cl.trim();if(!rx.test(c))continue;
      const pos=(c.match(/\bwajib\b/gi)||[]).length-(c.match(/tidak wajib/gi)||[]).length;
      if(pos<1)continue;
      const am=c.match(/^\((\d+)\)\s+/);
      let body=c.replace(/^\(\d+\)\s+/,'');
      if(body.length>280){body=body.slice(0,280).replace(/\s+\S*$/,'')+' …'}
      k++;
      CHK.push({id:d.n+'.'+k,n:d.n,a:am?am[1]:'',b:d.b.split(' — ')[0],t:body});
    }
  }
}

/* ---------- Verifikasi FAQ ---------- */
for(const f of FAQ){
  const src=f.refs.map(n=>{const d=IDX.get(n);if(!d)warn.push('FAQ rujukan tak ada: '+n);return d?d.p.join(' '):''}).join(' ');
  const srcNums=new Set(src.match(/\d+(?:[.,]\d+)?/g)||[]);
  const cited=new Set([...f.a.matchAll(/Pasal (\d+)/g)].map(m=>m[1]));
  for(const n of f.a.match(/\d+(?:[.,]\d+)?/g)||[]){
    if(srcNums.has(n)||cited.has(n)||f.refs.includes(n))continue;
    warn.push(`FAQ "${f.q.slice(0,40)}…": angka ${n} tidak ada di pasal rujukan`);
  }
  for(const m of cited)if(!IDX.has(m))warn.push('FAQ menyebut Pasal '+m+' yang tidak ada');
}


/* ---------- Dugaan salah ketik OCR (pola pasti, bukan tebakan kamus) ---------- */
const OCR={};
for(const d of D){
  const t=d.p.join('\n'),m=[];
  const o=(t.match(/\(/g)||[]).length,c=(t.match(/\)/g)||[]).length;
  if(o!==c)m.push('tanda kurung tidak seimbang ('+o+' buka, '+c+' tutup)');
  if(d.p.some(x=>/^l\.\s/.test(x))&&d.p.some(x=>/^[12]\.\s/.test(x)))m.push('butir “l.” kemungkinan angka 1');
  if(m.length)OCR[d.n]=m;
}
const VER=JSON.parse(rd('data/verifikasi.json')).pasal;
for(const n of Object.keys(VER))if(!IDX.has(n))warn.push('verifikasi merujuk pasal tak ada: '+n);
/* ---------- Perbandingan: angka versi baru harus ada di teks pasal rujukan ---------- */
const BAND=JSON.parse(rd('data/perbandingan.json'));
for(const r of BAND.rows){
  const src=r.refs.map(n=>IDX.get(n)?IDX.get(n).p.join(' '):(warn.push('perbandingan rujukan tak ada: '+n),'')).join(' ');
  const have=new Set(src.match(/\d+(?:[.,]\d+)?/g)||[]);
  for(const x of r.baru.match(/\d+(?:[.,]\d+)?/g)||[])if(!have.has(x)&&!r.refs.includes(x)&&x!=='232'&&x!=='2')warn.push('perbandingan "'+r.t+'": angka '+x+' tidak ada di pasal rujukan');
}

const EXTRA={OCR,VER,BAND,SUM,TOPICS:TOPICS.map(({id,l})=>({id,l,n:tcount[id]})),TAG,GLOS,SINGKATAN,FAQ,CHK};
fs.writeFileSync(path.join(root,'extra.js'),'/* Dihasilkan oleh tools/build-extra.mjs — jangan diedit langsung. */\nconst EXTRA='+JSON.stringify(EXTRA)+';\n');
console.log({ocr:Object.keys(OCR),diverifikasi:Object.keys(VER).length,perbandingan:BAND.rows.length,ringkasan:Object.keys(SUM).length,glosarium:GLOS.length,checklist:CHK.length,faq:FAQ.length,topik:tcount,tanpaTopik:none.length,ukuranKB:Math.round(fs.statSync(path.join(root,'extra.js')).size/1024)});
if(warn.length){console.log('\nPERINGATAN ('+warn.length+'):');warn.forEach(w=>console.log(' -',w));process.exitCode=1}
