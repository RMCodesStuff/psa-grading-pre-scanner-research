const { chromium } = require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.goto('file://'+__dirname+'/../toploader/pregrade.html');
await p.waitForFunction(()=>window.__pg&&window.__pg.S.last);
for(const [f,which] of [['front3','front'],['front1','front'],['back7','back'],['back2','back']]){
 const data='data:image/png;base64,'+fs.readFileSync('shiny/'+f+'_photo.png').toString('base64');
 const r=await p.evaluate(async([data,which])=>{const im=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=data});
  const src=document.createElement('canvas');src.width=im.naturalWidth;src.height=im.naturalHeight;src.getContext('2d').drawImage(im,0,0);
  const sd=window.__pg.build(which,src);let cen=null;try{cen=window.__pg.centering(sd)}catch(e){cen=String(e)}
  return{img:sd.wc.toDataURL('image/png'),how:sd.how,q:sd.q&&sd.q.parts.map(x=>x[0]+':'+x[2]).join(' | '),cen:cen&&{L:cen.L,R:cen.R,T:cen.T,B:cen.B,lr:cen.lr,tb:cen.tb}}},[data,which]);
 fs.writeFileSync('shiny/'+f+'_warp.png',Buffer.from(r.img.split(',')[1],'base64'));delete r.img;console.log(f,JSON.stringify(r));}
await b.close()})();
