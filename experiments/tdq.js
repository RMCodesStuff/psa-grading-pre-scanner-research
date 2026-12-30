const { chromium } = require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.goto('file://'+__dirname+'/../toploader/pregrade.html');await p.waitForFunction(()=>window.__pg);
for(const f of process.argv.slice(2)){const data='data:image/jpeg;base64,'+fs.readFileSync(f).toString('base64');
const r=await p.evaluate(async(data)=>{const im=await new Promise(res=>{const i=new Image();i.onload=()=>res(i);i.src=data});const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;c.getContext('2d').drawImage(im,0,0);
 const d=window.__pg.detect(c);const q=d.quad;let s=0;for(let i=0;i<4;i++){const a=q[i],b=q[(i+1)%4];s+=a[0]*b[1]-b[0]*a[1]}
 const e=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);const w=(e(q[0],q[1])+e(q[3],q[2]))/2,h=(e(q[1],q[2])+e(q[0],q[3]))/2;
 return{W:c.width,H:c.height,full:d.full,how:d.how,score:d.score&&+d.score.toFixed(3),area:+(Math.abs(s/2)/(c.width*c.height)).toFixed(3),qw:Math.round(w),qh:Math.round(h),q:q.map(p=>p.map(Math.round))}},data);
console.log(f.split('/').pop(),JSON.stringify(r))}
await b.close()})();
