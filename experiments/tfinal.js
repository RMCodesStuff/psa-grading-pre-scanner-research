const { chromium } = require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:900},deviceScaleFactor:1});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/fonts.*/**', r => r.abort());
await p.goto('file://'+__dirname+'/../scanner/index.html');await p.waitForFunction(()=>window.__pg&&window.__pg.S.last);
const F=process.argv[2],B=process.argv[3],hist=process.argv[4]||'';
await p.setInputFiles('#file',F);await p.waitForTimeout(2500);
await p.click('#tBack');await p.setInputFiles('#file',B);await p.waitForTimeout(2500);
if(hist){await p.selectOption('#hist',hist);await p.waitForTimeout(500)}
const r=await p.evaluate(()=>{const{S,result,centering}=window.__pg;const R=result();const cf=centering(S.front),cb=centering(S.back);
 return{lo:R.lo,mid:R.mid,hi:R.hi,conf:+R.conf.toFixed(2),P:Object.fromEntries(Object.entries(R.P).map(([k,v])=>[k,+v.toFixed(3)])),hist:S.history,
  F:R.F.map(f=>f.l+': '+[10,9,8,7].map(g=>g+'='+(+f.S[g]).toFixed(2)).join(' ')),
  cf:{lr:+cf.lr.toFixed(1),tb:+cf.tb.toFixed(1),okLR:cf.okLR,okTB:cf.okTB,dLR:cf.dLR,dTB:cf.dTB,sLR:+cf.sLR.toFixed(1),sTB:+cf.sTB.toFixed(1)},cb:{lr:+cb.lr.toFixed(1),tb:+cb.tb.toFixed(1),okLR:cb.okLR,okTB:cb.okTB,dLR:cb.dLR,dTB:cb.dTB},
  qF:+S.front.q.score.toFixed(2),qB:+S.back.q.score.toFixed(2),rwF:S.front.an.rw,rwB:S.back.an.rw,toast:document.querySelector('#toast').textContent,drivers:document.querySelector('#drivers').innerText.slice(0,600)}});
console.log(JSON.stringify(r,null,1));console.log('errors',errs);
await p.screenshot({path:'dbg/final_top.png'});await p.evaluate(()=>document.querySelector('#fgrid').scrollIntoView());await p.waitForTimeout(300);await p.screenshot({path:'dbg/final_factors.png'});
await b.close()})();
