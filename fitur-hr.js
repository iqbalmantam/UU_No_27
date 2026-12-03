/* Tahap 3 — alat kerja HR: kalkulator pesangon & lembur, checklist kepatuhan,
   catatan per pasal, serta ekspor/cetak/cadangan data pribadi (semua tersimpan di peramban). */
'use strict';
(function(){
const {VIEWS,HK,ST,esc,go,IDX,D}=APP,C=UUCalc,E=EXTRA;
const rp=n=>new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(Math.round(n||0));
const refs=s=>esc(s).replace(/\b(\d{2,3})\b/g,(m,n)=>IDX.has(n)?'<a href="#pasal-'+n+'" data-go="'+n+'">'+n+'</a>':m);
const pasalLink=n=>'<a href="#pasal-'+n+'" data-go="'+n+'">Pasal '+n+'</a>';
const digits=v=>Number(String(v==null?'':v).replace(/\D/g,''))||0;
const fmtIn=el=>{const v=String(el.value).replace(/\D/g,'');el.value=v?Number(v).toLocaleString('id-ID'):''};
const dl=(name,text,type)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:type||'text/plain;charset=utf-8'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)};
const today=()=>new Date().toISOString().slice(0,10);

/* ===================== Catatan per pasal ===================== */
let NOTES=ST.get('uu27.notes',{}),CHKS=ST.get('uu27.chk',{});
const saveNotes=()=>ST.set('uu27.notes',NOTES);
const noteHtml=n=>NOTES[n]?'<div class="cat"><span class="sl">Catatan saya</span>'+esc(NOTES[n]).replace(/\n/g,'<br>')+'</div>':'';
HK.bottom.push(d=>noteHtml(d.n));
HK.acts.push(d=>'<button class="tb" data-a="cat" aria-pressed="'+!!NOTES[d.n]+'" aria-label="Catatan untuk Pasal '+d.n+'"><svg><use href="#i-n"/></svg><span>Catatan</span></button>');
function refreshNote(c,n){
  const old=c.querySelector('.cat');if(old)old.remove();
  const h=noteHtml(n);if(h)c.querySelector('.ac').insertAdjacentHTML('beforebegin',h);
  const b=c.querySelector('[data-a=cat]');if(b)b.setAttribute('aria-pressed',!!NOTES[n])}
HK.on.cat=(t,c,d)=>{
  let ed=c.querySelector('.cated');
  if(ed){ed.querySelector('textarea').focus();return}
  c.querySelector('.cat')&&(c.querySelector('.cat').style.display='none');
  c.querySelector('.ac').insertAdjacentHTML('beforebegin','<div class="cated"><label>Catatan untuk Pasal '+d.n+' <small>(tersimpan hanya di peramban ini)</small>'+
    '<textarea rows="3" maxlength="2000" placeholder="mis. sudah diterapkan di SOP cuti">'+esc(NOTES[d.n]||'')+'</textarea></label>'+
    '<div class="row"><button class="tb pri" data-cs>Simpan catatan</button><button class="tb" data-cc>Batal</button>'+(NOTES[d.n]?'<button class="tb" data-cd>Hapus</button>':'')+'</div></div>');
  c.querySelector('.cated textarea').focus()};
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-cs],[data-cc],[data-cd]');if(!b)return;
  const c=b.closest('.ps');if(!c)return;const n=c.id.slice(6),ed=c.querySelector('.cated');
  if(b.hasAttribute('data-cs')){const v=ed.querySelector('textarea').value.trim();if(v)NOTES[n]=v;else delete NOTES[n];saveNotes()}
  else if(b.hasAttribute('data-cd')){delete NOTES[n];saveNotes()}
  ed.remove();const old=c.querySelector('.cat');if(old)old.style.display='';refreshNote(c,n)});

/* ===================== Kalkulator ===================== */
const opt=(v,l,sel)=>'<option value="'+esc(v)+'"'+(sel?' selected':'')+'>'+esc(l)+'</option>';
const alasanOpts=C.ALASAN.map(a=>opt(a.id,a.l+' (Pasal '+a.ps+(a.ay?' ayat '+a.ay:'')+')')).join('');
const lemburOpts=Object.keys(C.LEMBUR).map(k=>opt(k,C.LEMBUR[k].l)).join('');
const rowLembur=()=>'<div class="lrow"><label>Jenis hari<select name="jenis">'+lemburOpts+'</select></label>'+
  '<label>Jam lembur<input name="jam" type="number" inputmode="decimal" min="0" max="24" step="0.5" placeholder="0"></label>'+
  '<button class="tb" type="button" data-lrm aria-label="Hapus baris lembur">Hapus</button></div>';

VIEWS.kalkulator={label:()=>'Kalkulator',kind:'tool',search:false,
  info:()=>'Perkiraan berdasarkan rumus di teks UU (Pasal 116, 125, 231–251). Data tidak dikirim ke mana pun. Bukan nasihat hukum.',
  render(el){
    el.innerHTML='<section class="card" id="k-phk"><h2>Pesangon &amp; hak saat PHK</h2>'+
    '<div class="grid"><label class="wide">Alasan Pemutusan Hubungan Kerja<select name="alasan">'+alasanOpts+'</select></label>'+
    '<label>Masa kerja (tahun)<input name="tahun" type="number" inputmode="numeric" min="0" max="60" value="0"></label>'+
    '<label>… dan bulan<input name="bulan" type="number" inputmode="numeric" min="0" max="11" value="0"></label></div>'+
    '<fieldset class="mode"><legend>Dasar Upah (Pasal 234)</legend>'+
      '<label class="rad"><input type="radio" name="mode" value="bulan" checked> Bulanan</label>'+
      '<label class="rad"><input type="radio" name="mode" value="hari"> Harian</label>'+
      '<label class="rad"><input type="radio" name="mode" value="hasil"> Satuan hasil</label></fieldset>'+
    '<div class="grid" data-mode="bulan"><label>Upah pokok per bulan<input class="rp" name="pokok" inputmode="numeric" placeholder="Rp"></label><label>Tunjangan tetap per bulan<input class="rp" name="tunjangan" inputmode="numeric" placeholder="Rp"></label></div>'+
    '<div class="grid" data-mode="hari" hidden><label>Upah sehari<input class="rp" name="harian" inputmode="numeric" placeholder="Rp"></label></div>'+
    '<div class="grid" data-mode="hasil" hidden><label>Rata-rata penghasilan 12 bulan terakhir<input class="rp" name="rataRata" inputmode="numeric" placeholder="Rp"></label><label>Upah minimum yang berlaku<input class="rp" name="minimum" inputmode="numeric" placeholder="Rp"></label></div>'+
    '<div id="k-uph"><h3>Uang penggantian hak <small>(opsional)</small></h3><div class="grid">'+
      '<label>Cuti tahunan belum diambil (hari)<input name="cutiHari" type="number" inputmode="decimal" min="0" step="0.5" placeholder="0"></label>'+
      '<label>Pembagi nilai cuti<select name="cutiPembagi"><option value="30">Upah ÷ 30</option><option value="25">Upah ÷ 25</option></select></label>'+
      '<label>Ongkos pulang<input class="rp" name="ongkos" inputmode="numeric" placeholder="Rp"></label>'+
      '<label>Hal lain yang disepakati<input class="rp" name="lainnya" inputmode="numeric" placeholder="Rp"></label></div></div>'+
    '<div id="k-pisah" hidden><h3>Uang pisah</h3><div class="grid"><label>Besaran menurut aturan Perusahaan <small>(kosongkan jika tidak diatur)</small><input class="rp" name="pisah" inputmode="numeric" placeholder="Rp"></label></div></div>'+
    '<div class="out" id="k-out" aria-live="polite"></div></section>'+

    '<section class="card" id="k-lem"><h2>Upah lembur</h2>'+
    '<div class="grid"><label class="wide">Upah pokok + tunjangan tetap per bulan<input class="rp" name="upahBulan" inputmode="numeric" placeholder="Rp"></label></div>'+
    '<div id="k-rows">'+rowLembur()+'</div><p><button class="tb" type="button" id="k-add">+ Tambah baris</button></p>'+
    '<div class="out" id="k-lout" aria-live="polite"></div></section>'+
    '<p class="note-s"><button class="tb" data-print>Cetak / simpan PDF halaman ini</button></p>';
    wire(el)}};

function wire(el){
  const phk=el.querySelector('#k-phk'),lem=el.querySelector('#k-lem');
  const g=(root,n)=>{const f=root.querySelector('[name='+n+']');return f?f.value:''};
  function doPHK(){
    const o={alasan:g(phk,'alasan'),tahun:g(phk,'tahun'),bulan:g(phk,'bulan'),mode:phk.querySelector('[name=mode]:checked').value,
      pokok:digits(g(phk,'pokok')),tunjangan:digits(g(phk,'tunjangan')),harian:digits(g(phk,'harian')),rataRata:digits(g(phk,'rataRata')),minimum:digits(g(phk,'minimum')),
      cutiHari:g(phk,'cutiHari'),cutiPembagi:g(phk,'cutiPembagi'),ongkos:digits(g(phk,'ongkos')),lainnya:digits(g(phk,'lainnya')),pisah:digits(g(phk,'pisah'))};
    const R=C.ALASAN.find(a=>a.id===o.alasan);
    phk.querySelector('#k-uph').hidden=!!(R&&(R.kesepakatan||!R.uph));
    phk.querySelector('#k-pisah').hidden=!(R&&R.pisah);
    phk.querySelectorAll('[data-mode]').forEach(x=>x.hidden=x.dataset.mode!==o.mode);
    const r=C.hitungPHK(o),out=phk.querySelector('#k-out');
    if(r.kesepakatan){const d=IDX.get(R.ps);
      out.innerHTML='<p>Untuk alasan ini UU menetapkan besaran menurut ketentuan khusus, bukan tabel Pasal 232. Teks Pasal '+R.ps+':</p><blockquote>'+d.p.map(p=>'<p>'+esc(p)+'</p>').join('')+'</blockquote>';return}
    if(r.error){out.innerHTML='<p class="muted">'+esc(r.error)+'</p>';return}
    out.innerHTML='<p class="sum2">Masa kerja <b>'+r.tahun+' tahun</b> (dibulatkan ke bawah ke tahun penuh) · Dasar Upah <b>'+rp(r.upah)+'</b> <small>('+esc(r.upahKet.ket)+')</small></p>'+
      '<table class="rt"><thead><tr><th>Komponen</th><th>Rumus</th><th class="num">Jumlah</th></tr></thead><tbody>'+
      r.rows.map(x=>'<tr><td>'+esc(x.l)+'<small>Pasal '+refs(x.ref)+'</small></td><td>'+esc(x.f)+'</td><td class="num">'+rp(x.j)+'</td></tr>').join('')+
      '</tbody><tfoot><tr><th colspan="2">Perkiraan total</th><th class="num">'+rp(r.total)+'</th></tr></tfoot></table>'+
      '<ul class="nt">'+r.notes.map(n=>'<li>'+esc(n)+'</li>').join('')+'</ul>'}
  function doLem(){
    const rows=[...lem.querySelectorAll('.lrow')].map(r=>({jenis:r.querySelector('[name=jenis]').value,jam:r.querySelector('[name=jam]').value}));
    const r=C.hitungLembur({upahBulan:digits(g(lem,'upahBulan')),entri:rows}),out=lem.querySelector('#k-lout');
    if(r.error){out.innerHTML='<p class="muted">'+esc(r.error)+'</p>';return}
    if(!r.baris.length){out.innerHTML='<p class="muted">Upah sejam = '+rp(r.upahJam)+' (Upah bulanan ÷ 173). Isi jam lembur pada baris di atas.</p>';return}
    out.innerHTML='<p class="sum2">Upah sejam: <b>'+rp(r.upahJam)+'</b> <small>(Upah pokok + tunjangan tetap ÷ 173, '+pasalLink('116')+' ayat (3))</small></p>'+
      '<table class="rt"><thead><tr><th>Hari / jam</th><th>Perhitungan</th><th class="num">Jumlah</th></tr></thead><tbody>'+
      r.baris.map(b=>'<tr><td>'+esc(b.l)+' — '+b.jam+' jam<small>'+esc(b.ref)+'</small></td><td>'+b.det.map(x=>'jam '+(x.dari===x.sampai?x.dari:x.dari+'–'+x.sampai)+': '+String(x.m).replace('.',',')+'×').join('; ')+'</td><td class="num">'+rp(b.sub)+'</td></tr>').join('')+
      '</tbody><tfoot><tr><th colspan="2">Perkiraan total lembur</th><th class="num">'+rp(r.total)+'</th></tr></tfoot></table>'+
      '<ul class="nt">'+r.peringatan.map(n=>'<li>'+esc(n)+'</li>').join('')+'</ul>'}
  el.addEventListener('input',e=>{
    if(e.target.classList.contains('rp'))fmtIn(e.target);
    phk.contains(e.target)?doPHK():doLem()});
  el.addEventListener('change',e=>{phk.contains(e.target)?doPHK():doLem()});
  el.addEventListener('click',e=>{
    if(e.target.id==='k-add'){lem.querySelector('#k-rows').insertAdjacentHTML('beforeend',rowLembur());lem.querySelector('#k-rows .lrow:last-child [name=jam]').focus();return}
    if(e.target.closest('[data-lrm]')){const rows=lem.querySelectorAll('.lrow');if(rows.length>1)e.target.closest('.lrow').remove();else{rows[0].querySelector('[name=jam]').value=''}doLem()}});
  doPHK();doLem()}

/* ===================== Checklist kepatuhan ===================== */
const CHKN=E.CHK.length;let chkFilter='';
const saveChk=()=>ST.set('uu27.chk',CHKS);
function chkStats(){let s=0,n=0;for(const c of E.CHK){const v=CHKS[c.id];if(v==='s')s++;else if(v==='n')n++}return {s,n,b:CHKN-s-n,app:CHKN-n}}
const stLabel={'':'Belum','s':'Sudah','n':'Tidak berlaku'};
VIEWS.checklist={label:()=>'Checklist ('+CHKN+')',kind:'tool',search:true,
  info:q=>'Kewajiban Pemberi Kerja/Pengusaha/Perusahaan yang dikutip dari kalimat “wajib” di UU. Tandai kondisi Perusahaan Anda; tersimpan di peramban ini.',
  render(el,q){
    const st=chkStats(),pct=st.app?Math.round(st.s/st.app*100):0;
    const items=E.CHK.filter(c=>(!chkFilter||(CHKS[c.id]||'')===(chkFilter==='-'?'':chkFilter))&&APP.matchH((c.t+' pasal '+c.n+' '+c.b).toLowerCase()));
    let o='<div class="prog"><div><b>'+st.s+'</b> dari '+st.app+' kewajiban sudah dipenuhi ('+pct+'%)'+(st.n?' · '+st.n+' tidak berlaku':'')+'</div><div class="bar" role="progressbar" aria-valuenow="'+pct+'" aria-valuemin="0" aria-valuemax="100"><i style="width:'+pct+'%"></i></div></div>'+
      '<div class="chips">'+[['','Semua'],['-','Belum'],['s','Sudah'],['n','Tidak berlaku']].map(([v,l])=>'<button class="tg" data-cf="'+v+'" aria-pressed="'+(chkFilter===v)+'">'+l+'</button>').join('')+
      '<span class="sp"></span><button class="tb" data-chk-csv>Unduh CSV</button><button class="tb" data-print>Cetak</button><button class="tb" data-chk-reset>Atur ulang</button></div>';
    if(!items.length)o+='<p class="info">Tidak ada butir yang cocok.</p>';
    let bab=null;
    for(const c of items){
      if(c.b!==bab){bab=c.b;o+='<h2 class="bab">'+esc(bab)+'</h2>'}
      const v=CHKS[c.id]||'';
      o+='<div class="ci" data-st="'+v+'"><div class="cb"><div class="ct">'+APP.hl(c.t)+'</div><small>'+pasalLink(c.n)+(c.a?' ayat ('+esc(c.a)+')':'')+'</small></div>'+
        '<label class="cs"><span class="vh">Status Pasal '+c.n+'</span><select data-cid="'+c.id+'">'+Object.entries(stLabel).map(([k,l])=>opt(k,l,k===v)).join('')+'</select></label></div>'}
    el.innerHTML=o}};
document.addEventListener('change',e=>{
  const s=e.target.closest('[data-cid]');if(!s)return;
  if(s.value)CHKS[s.dataset.cid]=s.value;else delete CHKS[s.dataset.cid];saveChk();
  s.closest('.ci').dataset.st=s.value;
  const el=document.querySelector('#tool-checklist');if(el&&!chkFilter){const st=chkStats(),pct=st.app?Math.round(st.s/st.app*100):0;
    el.querySelector('.prog div').innerHTML='<b>'+st.s+'</b> dari '+st.app+' kewajiban sudah dipenuhi ('+pct+'%)'+(st.n?' · '+st.n+' tidak berlaku':'');
    const bar=el.querySelector('.bar');bar.setAttribute('aria-valuenow',pct);bar.firstChild.style.width=pct+'%'}
  else if(el)APP.render()});
document.addEventListener('click',e=>{
  const f=e.target.closest('[data-cf]');if(f){chkFilter=f.dataset.cf;APP.render();return}
  if(e.target.closest('[data-chk-reset]')){if(confirm('Hapus semua status checklist?')){CHKS={};saveChk();APP.render()}return}
  if(e.target.closest('[data-chk-csv]')){
    const q=v=>'"'+String(v).replace(/"/g,'""')+'"';
    dl('checklist-kepatuhan-'+today()+'.csv','﻿'+['BAB,Pasal,Ayat,Kewajiban,Status'].concat(E.CHK.map(c=>[q(c.b),c.n,q(c.a),q(c.t),q(stLabel[CHKS[c.id]||''])].join(','))).join('\r\n'),'text/csv;charset=utf-8')}});

/* ===================== Milik Saya: tersimpan, catatan, ekspor ===================== */
function ringkasMd(){
  const favs=[...APP.favs].sort((a,b)=>APP.POS.get(a)-APP.POS.get(b)),st=chkStats();
  let m='# Catatan UU No. 27 Tahun 2026 — Pelindungan Ketenagakerjaan\n\nDibuat '+today()+'. Ringkasan bukan teks resmi; rujuk PDF resmi.\n\n';
  m+='## Pasal tersimpan ('+favs.length+')\n\n'+(favs.length?favs.map(n=>'### Pasal '+n+'\n'+(NOTES[n]?'\n**Catatan saya:** '+NOTES[n]+'\n':'')+'\n'+IDX.get(n).p.join('\n\n')+'\n').join('\n'):'_Belum ada._\n');
  const lone=Object.keys(NOTES).filter(n=>!favs.includes(n)).sort((a,b)=>APP.POS.get(a)-APP.POS.get(b));
  m+='\n## Catatan pada pasal lain ('+lone.length+')\n\n'+(lone.length?lone.map(n=>'- **Pasal '+n+':** '+NOTES[n].replace(/\n/g,' ')).join('\n'):'_Belum ada._')+'\n';
  m+='\n## Checklist kepatuhan\n\nSudah: '+st.s+' · Belum: '+st.b+' · Tidak berlaku: '+st.n+' (dari '+CHKN+' butir)\n';
  return m}
VIEWS.milik={label:()=>'Milik Saya',kind:'tool',search:false,
  info:()=>'Semua data pribadi (pasal tersimpan, catatan, status checklist) disimpan hanya di peramban ini. Buat cadangan agar tidak hilang saat data peramban dibersihkan.',
  render(el){
    const favs=[...APP.favs].sort((a,b)=>APP.POS.get(a)-APP.POS.get(b)),nk=Object.keys(NOTES).sort((a,b)=>APP.POS.get(a)-APP.POS.get(b)),st=chkStats();
    let o='<div class="chips noprint"><button class="tb pri" data-print>Cetak / simpan PDF</button><button class="tb" data-md>Unduh .md</button><button class="tb" data-bk>Cadangkan (JSON)</button><button class="tb" data-rs>Pulihkan cadangan…</button><input type="file" id="rsf" accept="application/json,.json" hidden></div>';
    o+='<h2 class="bab">Pasal tersimpan ('+favs.length+')</h2>';
    o+=favs.length?favs.map(n=>{const d=IDX.get(n);return '<div class="mi"><div><b>'+pasalLink(n)+'</b> <small>'+esc((d.b||'').split(' — ')[0])+'</small><p>'+esc(E.SUM[n]||d.p[0].slice(0,200))+'</p>'+noteHtml(n)+'</div><button class="tb noprint" data-unfav="'+n+'">Lepas</button></div>'}).join(''):'<p class="info">Belum ada. Tekan “Simpan” pada pasal mana pun.</p>';
    const lone=nk.filter(n=>!APP.favs.has(n));
    o+='<h2 class="bab">Catatan pada pasal lain ('+lone.length+')</h2>';
    o+=lone.length?lone.map(n=>'<div class="mi"><div><b>'+pasalLink(n)+'</b>'+noteHtml(n)+'</div></div>').join(''):'<p class="info">Belum ada. Tekan “Catatan” pada pasal mana pun.</p>';
    o+='<h2 class="bab">Checklist kepatuhan</h2><p>Sudah <b>'+st.s+'</b> · Belum <b>'+st.b+'</b> · Tidak berlaku <b>'+st.n+'</b> dari '+CHKN+' butir. <button class="lnk noprint" data-tab="checklist">Buka checklist</button></p>';
    el.innerHTML=o}};
document.addEventListener('click',e=>{
  if(e.target.closest('[data-print]')){print();return}
  const u=e.target.closest('[data-unfav]');if(u){APP.favs.delete(u.dataset.unfav);ST.set('uu27.fav',[...APP.favs]);APP.upChips();APP.render();return}
  if(e.target.closest('[data-md]')){dl('catatan-uu-27-2026-'+today()+'.md',ringkasMd(),'text/markdown;charset=utf-8');return}
  if(e.target.closest('[data-bk]')){dl('cadangan-uu-27-2026-'+today()+'.json',JSON.stringify({v:1,dibuat:new Date().toISOString(),fav:[...APP.favs],notes:NOTES,chk:CHKS}),'application/json');return}
  if(e.target.closest('[data-rs]')){document.getElementById('rsf').click()}});
document.addEventListener('change',async e=>{
  if(e.target.id!=='rsf'||!e.target.files[0])return;
  try{
    const j=JSON.parse(await e.target.files[0].text());
    if(!j||j.v!==1||!Array.isArray(j.fav)||typeof j.notes!=='object'||typeof j.chk!=='object')throw 0;
    const okN=n=>IDX.has(String(n));
    const fav=j.fav.map(String).filter(okN),notes={},chk={};
    for(const [k,v] of Object.entries(j.notes||{}))if(okN(k)&&typeof v==='string')notes[k]=v.slice(0,2000);
    const ids=new Set(E.CHK.map(c=>c.id));
    for(const [k,v] of Object.entries(j.chk||{}))if(ids.has(k)&&(v==='s'||v==='n'))chk[k]=v;
    if(!confirm('Pulihkan cadangan? Data saat ini diganti: '+fav.length+' pasal tersimpan, '+Object.keys(notes).length+' catatan, '+Object.keys(chk).length+' status checklist.'))return;
    ST.set('uu27.fav',fav);ST.set('uu27.notes',notes);ST.set('uu27.chk',chk);location.reload()
  }catch(err){alert('Berkas cadangan tidak valid.')}
  e.target.value=''});
})();
