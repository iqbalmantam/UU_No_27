import {createRequire} from 'module';
const require=createRequire('/home/claude/');
export const {chromium}=require('playwright');
export const URL=process.env.URL||'http://127.0.0.1:8765/index.html';
export async function open(opts={}){
  const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
  const ctx=await b.newContext({viewport:opts.viewport||{width:1280,height:900},permissions:['clipboard-read','clipboard-write'],serviceWorkers:opts.sw?'allow':'block'});
  const page=await ctx.newPage();const errs=[];
  page.on('pageerror',e=>errs.push('pageerror: '+e.message));
  page.on('console',m=>{if(m.type()==='error'&&!/fonts\.(googleapis|gstatic)|ERR_(NAME|INTERNET|CONNECTION|TUNNEL|PROXY)/i.test(m.text()+m.location().url))errs.push('console: '+m.text())});
  await page.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
  return {b,ctx,page,errs};
}
let pass=0,fail=0;
export function ok(c,msg){if(c){pass++;console.log('  ✓',msg)}else{fail++;console.log('  ✗ GAGAL:',msg)}}
export function summary(){console.log(`\nHasil: ${pass} lulus, ${fail} gagal`);return fail}
