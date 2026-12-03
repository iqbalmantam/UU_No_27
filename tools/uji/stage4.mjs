import {open,ok,summary,URL} from './lib.mjs';
{
const {b,ctx,page,errs}=await open();
await page.goto(URL);await page.waitForSelector('html[data-ready]');
console.log('Peringatan OCR');
for(const n of ['74','125','258']){await page.evaluate(n=>go(n),n);await page.waitForTimeout(250);ok(await page.locator('#pasal-'+n+' .ocr').count()===1,'Pasal '+n+' ditandai OCR')}
await page.evaluate(()=>go('40'));await page.waitForTimeout(200);ok(await page.locator('#pasal-40 .ocr').count()===0,'Pasal 40 tidak ditandai');
ok((await page.locator('#pasal-258 .ocr').textContent()).includes('kurung'),'alasan peringatan tampil');
console.log('Verifikasi');
ok((await page.textContent('.vstat')).includes('0 dari 313'),'status verifikasi 0 dari 313');
await page.evaluate(()=>{EXTRA.VER['40']='2026-12-03';go('40')});await page.waitForTimeout(250);
await page.evaluate(()=>{APP.render()});await page.waitForTimeout(250);
ok((await page.locator('#pasal-40 .ver').textContent()).includes('3 Desember 2026'),'penanda terverifikasi + tanggal Indonesia');
console.log('Lapor typo');
const [pop]=await Promise.all([ctx.waitForEvent('page'),page.locator('#pasal-40 [data-a=lapor]').click()]);
const u=decodeURIComponent(pop.url());
ok(u.includes('github.com/iqbalmantam/UU_No_27/issues/new'),'membuka Issue GitHub: '+pop.url().slice(0,70));
ok(u.includes('Salah ketik OCR: Pasal 40')&&u.includes('Teks di situs'),'judul & isi terisi');
await pop.close().catch(()=>{});ok(page.url().startsWith(URL.split('#')[0]),'halaman utama tetap di aplikasi (tidak berpindah)');
console.log('Perbandingan');
await page.click('[data-tab=banding]');await page.waitForTimeout(300);
ok(await page.locator('.bd2').count()===9,'9 butir perbandingan');
ok((await page.textContent('.sum2')).includes('6 berubah'),'ringkasan: 6 berubah, 3 sama');
ok(await page.locator('.bd2 .srcs a[target=_blank][rel*=noopener]').count()>=9,'tautan sumber aman (noopener)');
await page.fill('#q','pensiun');await page.waitForTimeout(300);ok(await page.locator('.bd2').count()===1,'cari "pensiun" → 1');
await page.click('.bd2 .cols a[data-go]');await page.waitForTimeout(250);ok(await page.locator('#pv[open]').count()===1,'tautan pasal membuka pratinjau');await page.keyboard.press('Escape');
ok(errs.length===0,'tanpa error JS '+(errs[0]||''));
await b.close();
}
{
console.log('PWA offline');
const {b,ctx,page,errs}=await open({sw:true});
await page.goto(URL);await page.waitForSelector('html[data-ready]');
await page.evaluate(()=>navigator.serviceWorker.ready);
await page.waitForFunction(()=>navigator.serviceWorker.controller||true);
const keys=await page.evaluate(async()=>{const ks=await caches.keys();const c=await caches.open(ks.find(k=>k.startsWith('uu27-')));return (await c.keys()).map(r=>new URL(r.url).pathname.split('/').pop()||'/')});
ok(keys.includes('data.js')&&keys.includes('extra.js')&&keys.includes('kalkulasi.js')&&keys.includes('fitur-percaya.js'),'cache memuat '+keys.length+' berkas inti');
const man=await page.evaluate(async()=>{const l=document.querySelector('link[rel=manifest]');const j=await (await fetch(l.href)).json();const st=await Promise.all(j.icons.map(i=>fetch(new URL(i.src,l.href)).then(r=>r.status)));return {n:j.short_name,st,disp:j.display}});
ok(man.disp==='standalone'&&man.st.every(s=>s===200),'manifest valid, ikon: '+man.st.join(','));
await page.reload();await page.waitForSelector('html[data-ready]');
await ctx.setOffline(true);
await page.reload();await page.waitForSelector('html[data-ready]',{timeout:15000});
ok(await page.locator('article.ps').count()>=40,'OFFLINE: pasal tampil dari cache');
await page.click('[data-tab=kalkulator]');await page.selectOption('#k-phk [name=alasan]','b');await page.fill('#k-phk [name=tahun]','4');await page.fill('#k-phk [name=pokok]','5000000');await page.waitForTimeout(250);
ok((await page.textContent('#k-out')).includes('Perkiraan total'),'OFFLINE: kalkulator berfungsi');
await page.click('[data-tab=pasal]');await page.fill('#q','pesangon');await page.waitForTimeout(300);
ok((await page.textContent('#info')).includes('dari 313'),'OFFLINE: pencarian berfungsi');
await ctx.setOffline(false);
ok(errs.filter(e=>!/Failed to fetch|net::|NetworkError/i.test(e)).length===0,'tanpa error JS '+(errs.join('|').slice(0,120)));
await b.close();
}
process.exit(summary()?1:0);
