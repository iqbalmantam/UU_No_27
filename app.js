/* UU No. 27 Tahun 2026 — inti aplikasi.
   Memuat: pencarian (toleran salah ketik + singkatan), tampilan Pasal/dokumen,
   penyimpanan lokal, riwayat baca, dan sistem tampilan (tab) yang bisa diperluas oleh tools.js. */
'use strict';
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const escRe=w=>w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const ST={
  get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},
  set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
};

/* ---------- Indeks data ---------- */
const IDX=new Map(),POS=new Map(),BC={};
D.forEach((d,i)=>{
  IDX.set(d.n,d);POS.set(d.n,i);BC[d.b]=(BC[d.b]||0)+1;
  d.h=(d.p.join(' ')+' '+(d.j||'')+' pasal '+d.n).toLowerCase();
});
const babs=Object.keys(BC).filter(Boolean);
const XH={};for(const k in X)XH[k]=X[k].join(' ').toLowerCase();

/* ---------- Pencarian: kosakata, salah ketik, singkatan ---------- */
const VOC=new Map();
(function(){
  const add=t=>{for(const w of t.match(/[a-z0-9]+/g)||[])VOC.set(w,(VOC.get(w)||0)+1)};
  D.forEach(d=>add(d.h));for(const k in XH)add(XH[k]);
})();
/* Teks UU selalu menulis istilah lengkap; peta ini menghubungkan singkatan/istilah populer ke frasa yang benar-benar ada di teks. */
const ABBR={
  phk:['pemutusan hubungan kerja'],pkwt:['waktu tertentu'],pkwtt:['waktu tidak tertentu'],kontrak:['waktu tertentu'],
  outsourcing:['alih daya'],alihdaya:['alih daya'],tka:['tenaga kerja asing'],magang:['pemagangan'],
  skorsing:['skors'],thr:['tunjangan hari raya'],ump:['upah minimum'],umk:['upah minimum'],umr:['upah minimum'],umsk:['upah minimum'],
  bpjs:['jaminan sosial'],jht:['jaminan hari tua'],jkp:['jaminan kehilangan pekerjaan'],k3:['keselamatan dan kesehatan kerja'],
  phi:['perselisihan hubungan industrial'],pkb:['perjanjian kerja bersama'],pp:['peraturan perusahaan'],
  resign:['mengundurkan diri'],karyawan:['pekerja/buruh'],pegawai:['pekerja/buruh'],majikan:['pemberi kerja'],
  bos:['pemberi kerja'],melahirkan:['persalinan'],cacat:['disabilitas'],pecat:['pemutusan hubungan kerja'],
  gaji:['upah'],demo:['mogok kerja'],pelanggaran:['pelanggaran']
};
function osa(a,b){ // jarak Damerau-Levenshtein (transposisi dihitung 1)
  const al=a.length,bl=b.length;let p2=null,p1=Array.from({length:bl+1},(_,j)=>j);
  for(let i=1;i<=al;i++){const c=[i];
    for(let j=1;j<=bl;j++){
      let v=Math.min(p1[j]+1,c[j-1]+1,p1[j-1]+(a[i-1]===b[j-1]?0:1));
      if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])v=Math.min(v,p2[j-2]+1);
      c[j]=v}
    p2=p1;p1=c}
  return p1[bl]}
const EXP=new Map();
function expand(t,phrase){
  const key=(phrase?'"':'')+t;if(EXP.has(key))return EXP.get(key);
  const set=new Set([t]);let fuzzy=[];
  if(!phrase){
    let exact=0;for(const w of VOC.keys())if(w.includes(t)){exact=1;break}
    if(!exact&&t.length>=4){
      const k=t.length>=9?2:1;
      for(const w of VOC.keys()){
        if(Math.abs(w.length-t.length)>k)continue;
        if(w[0]!==t[0]&&t.length<6)continue;
        if(osa(t,w)<=k){fuzzy.push(w);set.add(w)}
      }
      fuzzy.sort((a,b)=>VOC.get(b)-VOC.get(a));fuzzy=fuzzy.slice(0,4);
      for(const w of [...set])if(w!==t&&!fuzzy.includes(w))set.delete(w);
    }
    for(const a of ABBR[t]||[])set.add(a);
  }
  const r={set:[...set],fuzzy};EXP.set(key,r);return r}

/* ---------- Status ---------- */
let cur=-1,favs=new Set(ST.get('uu27.fav',[])),onlyFav=false,allPj=false,shown=40,done=0,
    re=null,res=D,terms=[],sets=[],notes=[],view='pasal',size=ST.get('uu27.size',18),timer,rb=null,rs='';
const VIEWS={
  pasal:{label:()=>'Pasal ('+D.length+')',kind:'pasal'},
  pembukaan:{label:()=>'Pembukaan',kind:'doc'},
  umum:{label:()=>'Penjelasan Umum',kind:'doc'},
  pengesahan:{label:()=>'Pengesahan',kind:'doc'}
};
/* Titik sambung untuk modul lain (tools.js). */
const HK={top:[],bottom:[],acts:[],on:{},filters:[],after:[]};
const matchH=h=>sets.every(s=>s.some(x=>h.includes(x)));

function parse(){
  const q=$('#q').value.trim();
  const raw=[...q.matchAll(/"([^"]+)"|(\S+)/g)].map(m=>({t:(m[1]||m[2]).toLowerCase(),ph:!!m[1]}));
  terms=raw.map(r=>r.t);notes=[];
  sets=raw.map(r=>{const e=expand(r.t,r.ph);if(e.fuzzy.length)notes.push('“'+esc(r.t)+'” → '+e.fuzzy.map(esc).join(', '));return e.set});
  const all=[...new Set(sets.flat())].sort((a,b)=>b.length-a.length);
  re=all.length?new RegExp('('+all.map(escRe).join('|')+')','gi'):null;
  return q}

const link=t=>t.replace(/\bPasal (\d+[A-Z]?)\b/g,(m,n)=>IDX.has(n)?'<a href="#pasal-'+n+'" data-go="'+n+'">'+m+'</a>':m);
function hl(t,nl){
  const h=nl?esc(t):link(esc(t));
  return re?h.split(/(<[^>]+>)/).map(p=>p[0]==='<'?p:p.replace(re,'<mark>$&</mark>')).join(''):h}

/* ---------- Susunan halaman ---------- */
$('#nav').innerHTML='<button data-b=""><b>Semua BAB</b><small>'+D.length+' pasal</small></button>'+
  babs.map(b=>{const [k,...t]=b.split(' — ');return '<button data-b="'+esc(b)+'"><span><b>'+esc(k)+'</b>'+esc(t.join(' — '))+'</span><small>'+BC[b]+'</small></button>'}).join('');
const navBtns=[...$('#nav').children];
function navMark(){const c=$('#bab').value;navBtns.forEach(x=>x.setAttribute('aria-current',x.dataset.b===c))}
babs.forEach(b=>{const o=document.createElement('option');o.value=b;o.textContent=b.length>46?b.slice(0,44)+'…':b;$('#bab').appendChild(o)});
document.body.style.fontSize=size+'px';
{const th=ST.get('uu27.theme',null);if(th)document.documentElement.dataset.theme=th}

function upChips(){
  $('#fav span').textContent='Tersimpan ('+favs.size+')';
  $('#fav').setAttribute('aria-pressed',onlyFav);
  $('#allpj').setAttribute('aria-pressed',allPj)}

function item(d){
  const open=allPj||!!(re&&d.j&&d.j.search(re)>=0),f=favs.has(d.n);let o='';
  if(d.b!==rb){rb=d.b;rs='';o+='<h2 class="bab">'+esc(d.b||'Pembukaan')+'</h2>'}
  if(d.s!==rs){rs=d.s;if(d.s)o+='<h3 class="sub">'+esc(d.s.replace(' | ',' · '))+'</h3>'}
  const top=HK.top.map(fn=>fn(d)).join(''),bot=HK.bottom.map(fn=>fn(d)).join(''),more=HK.acts.map(fn=>fn(d)).join('');
  return o+'<article class="ps" id="pasal-'+d.n+'"><div class="no">Pasal<b>'+d.n+'</b></div><div class="bd">'+top+
    d.p.map(x=>'<p>'+hl(x)+'</p>').join('')+bot+
    '<div class="ac"><button class="tb" data-a="pj" aria-expanded="'+open+'">Penjelasan <svg><use href="#i-d"/></svg></button>'+
    '<button class="tb" data-a="cp"><svg><use href="#i-c"/></svg><span>Salin</span></button>'+
    '<button class="tb" data-a="tl" aria-label="Salin tautan Pasal '+d.n+'"><svg><use href="#i-l"/></svg><span>Tautan</span></button>'+
    '<button class="tb" data-a="fv" aria-pressed="'+f+'" aria-label="Simpan Pasal '+d.n+'"><svg><use href="#i-b"/></svg><span>'+(f?'Tersimpan':'Simpan')+'</span></button>'+more+'</div>'+
    '<div class="pj'+(open?' on':'')+'"><b>Penjelasan.</b> '+hl(d.j||'Tidak tersedia.')+'</div></div></article>'}

function fbUpdate(){
  const kind=VIEWS[view].kind;
  const n=kind==='pasal'?res.length:kind==='doc'?document.querySelectorAll('.doc mark').length:0;
  const on=terms.length>0&&n>0;$('#fb').hidden=!on;
  if(on)$('#fc').textContent=(cur>=0?cur+1:'–')+' / '+n;hh()}

function step(d){
  const kind=VIEWS[view].kind;
  if(kind==='pasal'){
    if(!res.length)return;cur=cur<0?(d>0?0:res.length-1):(cur+d+res.length)%res.length;
    if(cur>=done){shown=Math.max(shown,cur+6);render(true)}
    const el=document.getElementById('pasal-'+res[cur].n);
    $$('.ps.cur').forEach(x=>x.classList.remove('cur'));el.classList.add('cur');el.scrollIntoView({block:'start'})
  }else if(kind==='doc'){
    const ms=$$('.doc mark');if(!ms.length)return;
    cur=cur<0?(d>0?0:ms.length-1):(cur+d+ms.length)%ms.length;
    $$('mark.cm').forEach(x=>x.classList.remove('cm'));ms[cur].classList.add('cm');ms[cur].scrollIntoView({block:'center'})}
  fbUpdate()}

function pasalNav(q){
  const m=q.match(/^(?:pasal|ps\.?)\s*(\d+[a-z]?)$/i)||q.match(/^(\d+[a-z]?)$/i);
  if(m&&IDX.has(m[1].toUpperCase()))return ' · <button class="lnk" data-go="'+m[1].toUpperCase()+'">Buka Pasal '+m[1].toUpperCase()+'</button>';
  return ''}

function render(append){
  const V=VIEWS[view];
  if(V.kind==='doc'){docView();return}
  if(V.kind==='tool'){toolView();return}
  const m=$('#more');
  if(append){
    const end=Math.min(shown,res.length);
    $('#list').insertAdjacentHTML('beforeend',res.slice(done,end).map(item).join(''));done=end;
  }else{
    const q=parse(),b=$('#bab').value;
    res=D.filter(d=>(!b||d.b===b)&&(!onlyFav||favs.has(d.n))&&matchH(d.h)&&HK.filters.every(fn=>fn(d)));
    let info=res.length+' dari '+D.length+' pasal'+(onlyFav?' tersimpan':'')+(q?' cocok dengan “'+esc(q)+'”':'');
    if(notes.length)info+='. Kata mirip ikut dicari: '+notes.join('; ');
    if(q){
      const o=Object.keys(X).filter(k=>matchH(XH[k]));
      if(o.length)info+='. Juga ada di: '+o.map(k=>'<button class="lnk" data-tab="'+k+'">'+VIEWS[k].label()+'</button>').join(', ');
      info+=pasalNav(q)}
    HK.after.forEach(fn=>{info=fn(info)||info});
    $('#info').innerHTML=info;rb=null;rs='';done=Math.min(shown,res.length);
    $('#list').innerHTML=res.slice(0,done).map(item).join('')||'<p class="info">'+(onlyFav?'Belum ada pasal tersimpan. Tekan Simpan pada pasal mana pun.':'Tidak ada pasal yang cocok. Coba kata yang lebih umum atau pilih Semua BAB.')+'</p>';
    cur=-1;upChips();navMark();fbUpdate()}
  m.hidden=done>=res.length;m.textContent='Tampilkan lebih banyak ('+(res.length-done)+' lagi)';
  io.unobserve(m);io.observe(m)}

function docView(){
  const q=parse();
  $('#info').textContent=X[view].length+' alinea'+(q?' · kata “'+q+'” disorot':'');
  $('#list').innerHTML='<h2 class="bab">'+VIEWS[view].label()+'</h2><div class="doc">'+X[view].map(p=>'<p>'+hl(p,1)+'</p>').join('')+'</div>';
  cur=-1;fbUpdate()}

function toolView(){
  const V=VIEWS[view];let q='';
  if(V.search)q=parse();else{terms=[];sets=[];notes=[];re=null}
  $('#info').innerHTML=V.info?V.info(q):'';
  $('#list').innerHTML='<div class="tool" id="tool-'+view+'"></div>';
  V.render($('#tool-'+view),q);cur=-1;fbUpdate()}

let tabBtns=[];
function buildTabs(){
  $('#tabs').innerHTML=Object.keys(VIEWS).map(k=>'<button data-tab="'+k+'"'+(VIEWS[k].kind==='tool'?' class="tl"':'')+'>'+esc(VIEWS[k].label())+'</button>').join('');
  tabBtns=[...$('#tabs').children]}
function markTabs(){tabBtns.forEach(b=>{const on=b.dataset.tab===view;b.setAttribute('aria-current',on?'page':'false');if(on&&b.scrollIntoView&&b.parentNode.scrollWidth>b.parentNode.clientWidth)b.parentNode.scrollTo({left:b.offsetLeft-24,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})})}

function setView(v,opt){
  if(!VIEWS[v])v='pasal';
  view=v;const V=VIEWS[v];
  document.body.dataset.view=V.kind==='pasal'?'':V.kind;
  document.body.dataset.search=(V.kind==='tool'&&!V.search)?'off':'on';
  document.body.dataset.vw=v;
  markTabs();shown=40;hideResume();render();
  if(v!=='pasal'&&!(opt&&opt.keep))scrollTo({top:0});
  if(!(opt&&opt.nohash))try{history.replaceState(null,'',v==='pasal'?location.pathname+location.search:'#'+v)}catch(e){}}

const io=new IntersectionObserver(es=>{if(es[0].isIntersecting&&!$('#more').hidden){shown+=60;render(true)}},{rootMargin:'600px'});

function go(n,opt){
  n=String(n).toUpperCase().replace(/^(PASAL|PS\.?)\s*/,'').replace(/\s+/g,'');
  if(!IDX.has(n))return false;
  $('#q').value='';$('#bab').value='';onlyFav=false;HK.on.reset&&HK.on.reset();
  view='pasal';document.body.dataset.view='';document.body.dataset.search='on';document.body.dataset.vw='pasal';markTabs();hideResume();
  shown=Math.max(shown,POS.get(n)+6);render();
  const el=document.getElementById('pasal-'+n);
  el.scrollIntoView({block:'start'});el.classList.add('flash');setTimeout(()=>el.classList.remove('flash'),1700);
  if(!(opt&&opt.nohash))try{history.replaceState(null,'','#pasal-'+n)}catch(e){}
  return true}

/* ---------- Riwayat baca ---------- */
function hideResume(){const r=$('#resume');if(r)r.hidden=true}
function showResume(){
  const l=ST.get('uu27.last',null);
  if(!l||!IDX.has(l.n)||POS.get(l.n)<3||Date.now()-l.t>90*864e5)return;
  const d=IDX.get(l.n),r=$('#resume');
  r.innerHTML='<span>Terakhir dibaca: <b>Pasal '+esc(l.n)+'</b> <small>('+esc((d.b||'').split(' — ')[0])+')</small></span>'+
    '<button class="tb" data-resume="'+esc(l.n)+'">Lanjutkan membaca</button><button class="tb" data-resume="">Tutup</button>';
  r.hidden=false}
let lastSave=0,lastN='';
function trackRead(){
  if(view!=='pasal'||scrollY<400)return;
  const el=document.elementFromPoint(innerWidth/2,Math.min(innerHeight-20,(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hh'))||0)+60));
  const ps=el&&el.closest&&el.closest('.ps');if(!ps)return;
  const n=ps.id.slice(6);if(n===lastN)return;lastN=n;
  clearTimeout(lastSave);lastSave=setTimeout(()=>ST.set('uu27.last',{n,t:Date.now()}),700)}

/* ---------- Tindakan ---------- */
function flash(btn,txt,back){const s=btn.querySelector('span');if(!s)return;s.textContent=txt;setTimeout(()=>s.textContent=back,1800)}
function copy(txt,btn,ok,back){
  (navigator.clipboard?navigator.clipboard.writeText(txt):Promise.reject()).then(()=>flash(btn,ok,back)).catch(()=>flash(btn,'Gagal menyalin',back))}
document.addEventListener('click',e=>{
  const rs=e.target.closest('[data-resume]');
  if(rs){if(rs.dataset.resume)go(rs.dataset.resume);else hideResume();return}
  const tb=e.target.closest('[data-tab]');if(tb){setView(tb.dataset.tab);return}
  const g=e.target.closest('[data-go]');if(g){e.preventDefault();(HK.on.ref&&HK.on.ref(g,e))||go(g.dataset.go);return}
  const t=e.target.closest('#list [data-a]');if(!t)return;
  const c=t.closest('.ps');if(!c)return;
  const n=c.id.slice(6),d=IDX.get(n);
  if(t.dataset.a==='pj'){t.setAttribute('aria-expanded',c.querySelector('.pj').classList.toggle('on'))}
  else if(t.dataset.a==='fv'){
    favs.has(n)?favs.delete(n):favs.add(n);ST.set('uu27.fav',[...favs]);
    if(onlyFav){render();return}
    const on=favs.has(n);t.setAttribute('aria-pressed',on);t.querySelector('span').textContent=on?'Tersimpan':'Simpan';upChips()}
  else if(t.dataset.a==='cp'){copy('Pasal '+n+' UU No. 27 Tahun 2026\n'+d.p.join('\n'),t,'Tersalin','Salin')}
  else if(t.dataset.a==='tl'){copy(location.origin+location.pathname+'#pasal-'+n,t,'Tersalin','Tautan')}
  else if(HK.on[t.dataset.a])HK.on[t.dataset.a](t,c,d)});
$('#nav').addEventListener('click',e=>{
  const t=e.target.closest('button');if(!t)return;
  $('#bab').value=t.dataset.b;shown=40;hideResume();render();scrollTo({top:0});
  navBtns.find(x=>x.dataset.b===t.dataset.b).focus({preventScroll:true})});
$('#q').oninput=()=>{clearTimeout(timer);hideResume();timer=setTimeout(()=>{timer=0;shown=40;render()},120)};
$('#q').onkeydown=e=>{
  if(e.key==='Escape'&&e.target.value){e.target.value='';shown=40;render()}
  else if(e.key==='Enter'){e.preventDefault();if(timer){clearTimeout(timer);timer=0;shown=40;render()}step(e.shiftKey?-1:1)}};
$('#fn').onclick=()=>step(1);$('#fp').onclick=()=>step(-1);
$('#bab').onchange=()=>{shown=40;render()};
$('#more').onclick=()=>{shown+=60;render(true)};
$('#fav').onclick=()=>{onlyFav=!onlyFav;shown=40;render()};
$('#allpj').onclick=()=>{allPj=!allPj;render()};
$('#go').onkeydown=e=>{if(e.key!=='Enter')return;if(!go(e.target.value)){e.target.value='';e.target.placeholder='Tidak ada'}else e.target.value=''};
addEventListener('keydown',e=>{if(e.key==='/'&&!/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)){e.preventDefault();$('#q').focus()}});
$('#fs').onclick=()=>{size=size>=24?16:size+2;document.body.style.fontSize=size+'px';ST.set('uu27.size',size)};
$('#th').onclick=()=>{
  const r=document.documentElement;
  const dark=r.dataset.theme?r.dataset.theme==='dark':matchMedia('(prefers-color-scheme:dark)').matches;
  r.dataset.theme=dark?'light':'dark';ST.set('uu27.theme',r.dataset.theme)};
function hh(){
  const h=getComputedStyle($('header')).position==='sticky'?$('header').offsetHeight:0;
  const r=document.documentElement.style;r.setProperty('--hh',h+'px');r.scrollPaddingTop=(h+12)+'px'}
addEventListener('resize',hh);document.fonts&&document.fonts.ready.then(hh);
function fromHash(){
  const h=decodeURIComponent(location.hash.slice(1)),m=h.match(/^pasal-(\w+)$/i);
  if(m)go(m[1],{nohash:true});else if(VIEWS[h])setView(h,{nohash:true})}
addEventListener('hashchange',fromHash);
let tk=0,sh=false;
addEventListener('scroll',()=>{
  if(tk)return;
  tk=requestAnimationFrame(()=>{tk=0;const v=scrollY>=700;if(v!==sh){sh=v;$('#top').hidden=!v}trackRead()})},{passive:true});
$('#top').onclick=()=>scrollTo({top:0});$('#top svg').style.transform='rotate(180deg)';

/* ---------- Mulai ---------- */
const APP={VIEWS,HK,ST,esc,escRe,go,render,setView,buildTabs,hl,link,item,IDX,POS,D,matchH,get view(){return view},get terms(){return terms},get favs(){return favs},upChips,
  start(){
    buildTabs();
    const first=!location.hash||location.hash==='#';
    setView('pasal',{nohash:true});hh();
    if(!first)fromHash();else showResume();
    document.documentElement.dataset.ready='1'}};
