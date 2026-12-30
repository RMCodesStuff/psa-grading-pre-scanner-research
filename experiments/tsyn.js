const { chromium } = require('playwright');const fs=require('fs');
const cases={wl:{ lr: 60, tb: 50, border: '#f6f6f2', bg0: '#e2e2de', bg1: '#cfcfca', defects: false },off:{ lr: 61, tb: 48, dx: 180, dy: -120, rot: 5, defects: false }};
(async()=>{const b=await chromium.launch();const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));await p.route('**/fonts.*/**', r => r.abort());
await p.goto('file://'+__dirname+'/../scanner/index.html');await p.waitForFunction(()=>window.__pg&&window.__pg.S.last);
for(const [k,o] of Object.entries(cases)){const r=await p.evaluate(({o})=>{const src=window.__pg.genSample('front',o);window.__dbgDet=1;const sd=window.__pg.build('front',src);const D=window.__dbgDet;window.__dbgDet=0;
 const c=document.createElement('canvas');c.width=D.w;c.height=D.h;const g=c.getContext('2d');g.drawImage(src,0,0,D.w,D.h);g.lineWidth=2;D.cands.slice(0,3).forEach((cd,j)=>{g.strokeStyle=['#0f0','#f0f','#0ff'][j];g.beginPath();cd.q.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();g.stroke()});
 return{size:[src.width,src.height],full:sd.full,cut:sd.cut,how:sd.how,cands:D.cands.slice(0,4),img:c.toDataURL('image/jpeg',.8)}},{o});
 fs.writeFileSync('dbg/syn_'+k+'.jpg',Buffer.from(r.img.split(',')[1],'base64'));delete r.img;console.log(k,JSON.stringify(r))}
await b.close()})();
