const { chromium } = require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.goto('file://'+__dirname+'/../toploader/pregrade.html');
await p.waitForFunction(()=>window.__pg&&window.__pg.S.last);
for(const f of ['f1','b2']){
 const data='data:image/png;base64,'+fs.readFileSync('rayq/'+f+'.png').toString('base64');
 const r=await p.evaluate(async([data,which])=>{const im=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=data});
  const src=document.createElement('canvas');src.width=im.naturalWidth;src.height=im.naturalHeight;src.getContext('2d').drawImage(im,0,0);
  const sd=window.__pg.build(which==='f1'?'front':'back',src);let cen=null;try{cen=window.__pg.centering(sd)}catch(e){cen=String(e)}
  return{img:sd.wc.toDataURL('image/png'),how:sd.how,full:sd.full,q:sd.q,inner:sd.inner,cen}},[data,f]);
 fs.writeFileSync('rayq/'+f+'_warp.png',Buffer.from(r.img.split(',')[1],'base64'));delete r.img;console.log(f,JSON.stringify(r));}
await b.close()})();
