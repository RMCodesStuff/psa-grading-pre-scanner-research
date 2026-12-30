// usage: node tdet2.js <pregrade.html> <outdir> name=path[:back] ...
const { chromium } = require('playwright');const fs=require('fs'),path=require('path');
(async()=>{const [pg,outdir,...items]=process.argv.slice(2);fs.mkdirSync(outdir,{recursive:true});
const b=await chromium.launch();const p=await b.newPage();await p.goto('file://'+path.resolve(pg));
await p.waitForFunction(()=>window.__pg&&window.__pg.S.last);
for(const it of items){const [name,rest]=it.split('=');const [file,side]=rest.split(':');
 const data='data:image/'+(file.endsWith('.png')?'png':'jpeg')+';base64,'+fs.readFileSync(file).toString('base64');
 const r=await p.evaluate(async([data,which])=>{const im=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=data});
  const sc=Math.min(1,2400/Math.max(im.naturalWidth,im.naturalHeight));let src=document.createElement('canvas');src.width=Math.round(im.naturalWidth*sc);src.height=Math.round(im.naturalHeight*sc);src.getContext('2d').drawImage(im,0,0,src.width,src.height);
  let trimmed=false;if(window.__pg.trimShot){const t=window.__pg.trimShot(src);if(t){src=t;trimmed=true}}
  window.__dbgHolder=[];const sd=window.__pg.build(which,src,{noTight:trimmed});const c=window.__pg.centering(sd);
  const ov=document.createElement('canvas');const k=Math.min(1,700/Math.max(src.width,src.height));ov.width=Math.round(src.width*k);ov.height=Math.round(src.height*k);const g=ov.getContext('2d');g.drawImage(src,0,0,ov.width,ov.height);
  g.strokeStyle='#f0f';g.lineWidth=3;g.beginPath();sd.quad.forEach((q,i)=>{const x=q[0]*k,y=q[1]*k;i?g.lineTo(x,y):g.moveTo(x,y)});g.closePath();g.stroke();
  return{hd:window.__dbgHolder,ov:ov.toDataURL('image/png'),wc:sd.wc.toDataURL('image/jpeg',0.8),trimmed,full:sd.full,holder:!!sd.holder,how:sd.how,size:[src.width,src.height],lr:+c.lr.toFixed(1),tb:+c.tb.toFixed(1),L:+c.L.toFixed(1),R:+c.R.toFixed(1),T:+c.T.toFixed(1),B:+c.B.toFixed(1),okLR:c.okLR,okTB:c.okTB,q:sd.q.parts.map(x=>x[2]).join(' | ')}},[data,side==='back'?'back':'front']);
 fs.writeFileSync(path.join(outdir,name+'_ov.png'),Buffer.from(r.ov.split(',')[1],'base64'));fs.writeFileSync(path.join(outdir,name+'_wc.jpg'),Buffer.from(r.wc.split(',')[1],'base64'));delete r.ov;delete r.wc;
 console.log(name,JSON.stringify(r))}
await b.close()})();
