/* Tahap 4 — kepercayaan data: laporan salah ketik, peringatan OCR, penanda verifikasi, perbandingan dengan aturan sebelumnya. */
'use strict';
(function(){
const {VIEWS,HK,esc,IDX,D}=APP,E=EXTRA;
const REPO='https://github.com/iqbalmantam/UU_No_27';
const tgl=s=>{try{return new Date(s+'T00:00:00').toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'})}catch(e){return s}};

/* ---------- Lapor salah ketik (membuka isian Issue GitHub yang sudah terisi) ---------- */
HK.acts.push(d=>'<button class="tb" data-a="lapor" aria-label="Laporkan salah ketik pada Pasal '+d.n+'"><svg><use href="#i-n"/></svg><span>Lapor typo</span></button>');
HK.on.lapor=(t,c,d)=>{
  const cuplikan=d.p.join('\n').slice(0,700);
  const body='**Pasal '+d.n+'** ('+d.b+')\n\nTeks di situs (cuplikan):\n> '+cuplikan.replace(/\n/g,'\n> ')+'\n\n**Yang salah:**\n\n**Seharusnya (sesuai PDF resmi):**\n\n';
  const u=REPO+'/issues/new?title='+encodeURIComponent('Salah ketik OCR: Pasal '+d.n)+'&body='+encodeURIComponent(body);
  const a=document.createElement('a');a.href=u;a.target='_blank';a.rel='noopener noreferrer';document.body.appendChild(a);a.click();a.remove()};

/* ---------- Lencana di atas pasal: peringatan OCR dan tanda verifikasi ---------- */
HK.top.push(d=>{
  let o='';
  const w=E.OCR[d.n];if(w)o+='<p class="ocr" role="note"><b>Periksa teks:</b> kemungkinan salah ketik hasil OCR ('+esc(w.join('; '))+'). Cocokkan dengan PDF resmi.</p>';
  const v=E.VER[d.n];if(v)o+='<p class="ver">✓ Dicocokkan dengan PDF resmi pada '+esc(tgl(v))+'</p>';
  return o});
const nv=Object.keys(E.VER).length,no=Object.keys(E.OCR).length;
const note=document.querySelector('.note');
if(note)note.insertAdjacentHTML('afterend','<p class="note vstat">Status verifikasi: '+nv+' dari '+D.length+' pasal sudah dicocokkan dengan PDF resmi; '+no+' pasal ditandai kemungkinan salah ketik OCR. Temukan kesalahan? Tekan <b>Lapor typo</b> pada pasalnya.</p>');

/* ---------- Perbandingan dengan aturan sebelumnya ---------- */
VIEWS.banding={label:()=>'Perbandingan',kind:'tool',search:true,
  info:()=>esc(E.BAND.catatan),
  render(el,q){
    const rows=E.BAND.rows.filter(r=>APP.matchH((r.t+' '+r.lama+' '+r.baru).toLowerCase()));
    if(!rows.length){el.innerHTML='<p class="info">Tidak ada butir yang cocok.</p>';return}
    const ch=E.BAND.rows.filter(r=>r.s==='berubah').length;
    el.innerHTML='<p class="sum2">'+E.BAND.rows.length+' butir dibandingkan: <b>'+ch+' berubah</b>, '+(E.BAND.rows.length-ch)+' tetap sama.</p>'+
    rows.map(r=>'<article class="bd2" data-s="'+r.s+'"><header><h2>'+APP.hl(r.t,1)+'</h2><span class="st">'+(r.s==='berubah'?'Berubah':'Sama')+'</span></header>'+
      '<div class="cols"><div><h3>Aturan sebelumnya</h3><p>'+APP.hl(r.lama,1)+'</p></div>'+
      '<div><h3>UU No. 27/2026 '+r.refs.map(n=>'<a href="#pasal-'+n+'" data-go="'+n+'">Pasal '+n+'</a>').join(', ')+'</h3><p>'+APP.hl(r.baru,1)+'</p></div></div>'+
      '<p class="srcs">Sumber aturan lama: '+r.src.map(s=>'<a href="'+esc(s[1])+'" target="_blank" rel="noopener noreferrer">'+esc(s[0])+'</a>').join(' · ')+'</p></article>').join('')}};

/* Urutan tab: yang paling sering dipakai di depan; dokumen pendamping di belakang. */
const ORDER=['pasal','tanya','kalkulator','checklist','banding','glosarium','milik','pembukaan','umum','pengesahan'];
const keep={};ORDER.forEach(k=>{if(VIEWS[k]){keep[k]=VIEWS[k];delete VIEWS[k]}});
Object.keys(VIEWS).forEach(k=>{keep[k]=VIEWS[k];delete VIEWS[k]});
Object.assign(VIEWS,keep);
VIEWS.pasal.label=()=>'Pasal';VIEWS.checklist.label=()=>'Checklist';
})();
