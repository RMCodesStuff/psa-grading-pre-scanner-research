const { chromium } = require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.goto('file://'+__dirname+'/../scanner/index.html');
await p.waitForFunction(()=>window.__pg&&window.__pg.S.last);const k=process.argv[2];
const f=fs.readdirSync('real').find(f=>f.startsWith(k));const data='data:image/jpeg;base64,'+fs.readFileSync('real/'+f).toString('base64');
const r=await p.evaluate(async(data)=>{const im=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=data});
 const sc=Math.min(1,2400/Math.max(im.naturalWidth,im.naturalHeight));const src=document.createElement('canvas');src.width=Math.round(im.naturalWidth*sc);src.height=Math.round(im.naturalHeight*sc);src.getContext('2d').drawImage(im,0,0,src.width,src.height);
 const det=detect(src);window.__dbgRef=[];const sd=window.__pg.build('front',src);const dr=window.__dbgRef;window.__dbgRef=0;
 const out=[];for(const ci of [0,3]){const P=sd.quad[ci];const s=90,c=document.createElement('canvas');c.width=c.height=s*2*3;const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(src,P[0]-s,P[1]-s,2*s,2*s,0,0,6*s,6*s);
  const T=(q)=>[(q[0]-P[0]+s)*3,(q[1]-P[1]+s)*3];g.lineWidth=2;for(const [Q,col] of [[det.quad,'#ff0'],[sd.quad,'#f00']]){g.strokeStyle=col;g.beginPath();Q.forEach((q,i)=>{const t=T(q);i?g.lineTo(t[0],t[1]):g.moveTo(t[0],t[1])});g.closePath();g.stroke()}
  out.push(c.toDataURL('image/jpeg',.85))}
 return{dr,det:det.quad.map(q=>q.map(Math.round)),fin:sd.quad.map(q=>q.map(Math.round)),imgs:out}},data);
 r.imgs.forEach((u,i)=>fs.writeFileSync(`dbg/q${k}_${i}.jpg`,Buffer.from(u.split(',')[1],'base64')));console.log(JSON.stringify({dr:r.dr,det:r.det,fin:r.fin}));await b.close()})();
