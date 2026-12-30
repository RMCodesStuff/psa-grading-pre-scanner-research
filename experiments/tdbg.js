const { chromium } = require('playwright');const fs=require('fs'),path=require('path');
(async()=>{const [pg,file]=process.argv.slice(2);
const b=await chromium.launch();const p=await b.newPage();await p.goto('file://'+path.resolve(pg));
await p.waitForFunction(()=>window.__pg&&window.__pg.S.last);
const data='data:image/'+(file.endsWith('.png')?'png':'jpeg')+';base64,'+fs.readFileSync(file).toString('base64');
const r=await p.evaluate(async(data)=>{const im=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=data});
  const sc=Math.min(1,2400/Math.max(im.naturalWidth,im.naturalHeight));let src=document.createElement('canvas');src.width=Math.round(im.naturalWidth*sc);src.height=Math.round(im.naturalHeight*sc);src.getContext('2d').drawImage(im,0,0,src.width,src.height);
  const t=window.__pg.trimShot(src);if(t)src=t;window.__dbgDet={};const det=window.__pg.detect(src);const D=window.__dbgDet;
  // mask fraction stats
  return {w:D.w,h:D.h,cands:D.cands.slice(0,14),det:{how:det.how,holder:det.holder}}},data);
console.log(JSON.stringify(r.det),r.w,r.h);for(const c of r.cands)console.log(JSON.stringify(c));
await b.close()})();
