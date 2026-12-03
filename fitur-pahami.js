/* Tahap 2 — memahami isi: ringkasan, topik, pratinjau pasal rujukan, glosarium, tanya jawab. */
'use strict';
(function(){
const {VIEWS,HK,ST,esc,go,IDX,link,matchH}=APP;
const hl=(t,nl)=>APP.hl(t,nl);
const E=EXTRA,TL=Object.fromEntries(E.TOPICS.map(t=>[t.id,t]));

/* ---------- Ringkasan bahasa sederhana ---------- */
if(ST.get('uu27.sum',true)===false)document.body.classList.add('nosum');
const sumBtn=document.getElementById('sumt');
const syncSum=()=>sumBtn.setAttribute('aria-pressed',!document.body.classList.contains('nosum'));
sumBtn.onclick=()=>{document.body.classList.toggle('nosum');ST.set('uu27.sum',!document.body.classList.contains('nosum'));syncSum()};
syncSum();
HK.top.push(d=>E.SUM[d.n]?'<p class="sum"><span class="sl">Ringkasan</span>'+hl(E.SUM[d.n])+'<small>Ringkasan otomatis, bukan teks resmi. Rujuk bunyi pasal di bawah.</small></p>':'');

/* ---------- Topik ---------- */
let topic=null;
const tp=document.getElementById('tp');
tp.innerHTML='<span class="tpl">Topik</span>'+'<button class="tg" data-topic="" aria-pressed="true">Semua</button>'+
  E.TOPICS.map(t=>'<button class="tg" data-topic="'+t.id+'" aria-pressed="false">'+esc(t.l)+' <small>'+t.n+'</small></button>').join('');
function markTopic(){tp.querySelectorAll('[data-topic]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.topic===(topic||'')))}
function setTopic(id){topic=id||null;markTopic();APP.render();scrollTo({top:0})}
HK.filters.push(d=>!topic||(E.TAG[d.n]||[]).includes(topic));
HK.on.reset=()=>{topic=null;markTopic()};
HK.after.push(info=>topic?info+' · topik: <b>'+esc(TL[topic].l)+'</b>':info);
HK.bottom.push(d=>{const a=E.TAG[d.n];return a&&a.length?'<div class="tags" aria-label="Topik pasal ini">'+a.map(id=>'<button class="tg sm" data-topic="'+id+'">'+esc(TL[id].l)+'</button>').join('')+'</div>':''});
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-topic]');if(!b)return;
  if(VIEWS[APP.view].kind!=='pasal')APP.setView('pasal',{nohash:true});
  setTopic(b.dataset.topic)});

/* ---------- Pratinjau pasal yang dirujuk ---------- */
const dlg=document.createElement('dialog');dlg.id='pv';dlg.setAttribute('aria-labelledby','pvt');
document.body.appendChild(dlg);
let stack=[];
function pvBody(d){
  return '<div class="pvh"><div><h2 id="pvt">Pasal '+esc(d.n)+'</h2><small>'+esc(d.b.replace(' — ',' · '))+'</small></div><button class="ib" data-pvx aria-label="Tutup pratinjau">×</button></div>'+
    '<div class="pvb">'+(E.SUM[d.n]?'<p class="sum"><span class="sl">Ringkasan</span>'+esc(E.SUM[d.n])+'</p>':'')+
    d.p.map(x=>'<p>'+link(esc(x))+'</p>').join('')+'</div>'+
    '<div class="pvf">'+(stack.length>1?'<button class="tb" data-pvback>Kembali</button>':'')+'<button class="tb pri" data-pvopen="'+esc(d.n)+'">Buka di daftar pasal</button></div>'}
function showPv(n,push){
  const d=IDX.get(n);if(!d)return false;
  if(push)stack.push(n);else stack=[n];
  dlg.innerHTML=pvBody(d);
  if(!dlg.open)dlg.showModal();
  dlg.querySelector('.pvb').scrollTop=0;return true}
HK.on.ref=(g,e)=>{
  if(g.tagName!=='A'||e.ctrlKey||e.metaKey||e.shiftKey)return false;
  return showPv(g.dataset.go,dlg.open)};
dlg.addEventListener('click',e=>{
  if(e.target===dlg||e.target.closest('[data-pvx]')){dlg.close();return}
  if(e.target.closest('[data-pvback]')){stack.pop();showPv(stack.pop(),true);return}
  const o=e.target.closest('[data-pvopen]');if(o){dlg.close();go(o.dataset.pvopen)}});
dlg.addEventListener('close',()=>{stack=[]});
addEventListener('hashchange',()=>{if(dlg.open)dlg.close()});

/* ---------- Tanya Jawab ---------- */
VIEWS.tanya={label:()=>'Tanya Jawab',kind:'tool',search:true,
  info:q=>'Jawaban merangkum bunyi pasal, lengkap dengan rujukannya. Bukan nasihat hukum; rujuk teks pasal dan ahli hukum untuk kasus nyata.',
  render(el,q){
    const f=E.FAQ.filter(x=>matchH((x.q+' '+x.a).toLowerCase()));
    if(!f.length){el.innerHTML='<p class="info">Tidak ada pertanyaan yang cocok.</p>';return}
    let g=null,o='';
    for(const x of f){
      if(x.g!==g){g=x.g;o+='<h2 class="bab">'+esc(g)+'</h2>'}
      o+='<details class="qa"'+(q?' open':'')+'><summary>'+hl(x.q,1)+'</summary><div class="qb"><p>'+hl(x.a)+'</p>'+
        '<p class="dh">Dasar hukum: '+x.refs.filter(n=>n!=='1'||/Pasal 1\b/.test(x.a)).map(n=>'<a href="#pasal-'+n+'" data-go="'+n+'">Pasal '+n+'</a>').join(', ')+'</p>'+
        (x.tool?'<p><button class="tb pri" data-tab="'+x.tool+'">Buka '+esc(x.tool.charAt(0).toUpperCase()+x.tool.slice(1))+'</button></p>':'')+'</div></details>'}
    el.innerHTML=o}};

/* ---------- Glosarium ---------- */
VIEWS.glosarium={label:()=>'Glosarium',kind:'tool',search:true,
  info:q=>'Definisi resmi dari Pasal 1, ditambah singkatan populer yang tidak tertulis di teks UU.',
  render(el,q){
    const g=E.GLOS.filter(x=>matchH((x.t+' '+x.d+' '+x.items.join(' ')).toLowerCase()));
    const s=E.SINGKATAN.filter(x=>matchH((x[0]+' '+x[1]).toLowerCase()));
    if(!g.length&&!s.length){el.innerHTML='<p class="info">Tidak ada istilah yang cocok.</p>';return}
    let o='';
    if(g.length)o+='<h2 class="bab">Definisi dalam <a href="#pasal-1" data-go="1">Pasal 1</a></h2><dl class="gl">'+g.map(x=>'<dt>'+hl(x.t,1)+'</dt><dd>'+hl(x.d,1)+
      (x.items.length?'<ul>'+x.items.map(i=>'<li>'+hl(i,1)+'</li>').join('')+'</ul>':'')+'</dd>').join('')+'</dl>';
    if(s.length)o+='<h2 class="bab">Singkatan populer</h2><dl class="gl">'+s.map(x=>'<dt>'+hl(x[0],1)+'</dt><dd>'+hl(x[1],1)+' — <a href="#pasal-'+x[2]+'" data-go="'+x[2]+'">Pasal '+x[2]+'</a></dd>').join('')+'</dl>';
    el.innerHTML=o}};
})();
