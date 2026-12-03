// Membuat ikon PWA dengan Chromium (Playwright). Jalankan: node tools/buat-ikon.mjs
import {createRequire} from 'node:module';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const {chromium}=createRequire(import.meta.url)('playwright');
const svg=(pad)=>`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
<rect width="512" height="512" fill="#14213d"/>
<g transform="translate(256 256) scale(${1-pad}) translate(-256 -256)">
<rect x="96" y="96" width="320" height="320" rx="44" fill="none" stroke="#e5b64a" stroke-width="10"/>
<text x="256" y="262" text-anchor="middle" font-family="Georgia,'DejaVu Serif',serif" font-weight="700" font-size="150" fill="#fde68a">UU</text>
<text x="256" y="372" text-anchor="middle" font-family="Georgia,'DejaVu Serif',serif" font-weight="600" font-size="86" fill="#e5b64a">27/26</text>
<path d="M176 292h160" stroke="#e5b64a" stroke-width="6" stroke-linecap="round"/></g></svg>`;
const b=await chromium.launch();
const jobs=[['icon-192.png',192,0.0],['icon-512.png',512,0.0],['icon-maskable-512.png',512,0.2],['apple-touch-icon.png',180,0.0]];
for(const [f,sz,pad] of jobs){
  const p=await b.newPage({viewport:{width:sz,height:sz}});
  await p.setContent(`<body style="margin:0">${svg(pad).replace('width="512" height="512"',`width="${sz}" height="${sz}"`)}</body>`);
  await p.screenshot({path:path.join(root,'icons',f),omitBackground:false});await p.close();console.log('icons/'+f)}
await b.close();
