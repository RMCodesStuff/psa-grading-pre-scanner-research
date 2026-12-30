const { chromium } = require('playwright');const fs=require('fs'),path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.goto('file://'+__dirname+'/../scanner/index.html');
await p.waitForFunction(()=>window.__pg&&window.__pg.S.last);fs.mkdirSync('mewraw',{recursive:true});
for(const f of fs.readdirSync('mewr2').filter(f=>f.endsWith('.jpg')).sort()){
 const data='data:image/jpeg;base64,'+fs.readFileSync('mewr2/'+f).toString('base64');
 const r=await p.evaluate(async(data)=>{const im=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=data});
  const sc=Math.min(1,2400/Math.max(im.naturalWidth,im.naturalHeight));const src=document.createElement('canvas');src.width=Math.round(im.naturalWidth*sc);src.height=Math.round(im.naturalHeight*sc);src.getContext('2d').drawImage(im,0,0,src.width,src.height);
  const sd=window.__pg.build('front',src);return{img:sd.wc.toDataURL('image/png'),M:sd.w.M,CW:sd.w.CW,CH:sd.w.CH}},data);
 fs.writeFileSync('mewraw/'+f.replace('.jpg','')+'.png',Buffer.from(r.img.split(',')[1],'base64'));fs.writeFileSync('mewraw/'+f.replace('.jpg','')+'.json',JSON.stringify({M:r.M,CW:r.CW,CH:r.CH}));}
await b.close()})();
