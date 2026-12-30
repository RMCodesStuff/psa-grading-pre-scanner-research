const { chromium } = require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.goto('file://'+__dirname+'/../scanner/index.html');
await p.waitForFunction(()=>window.__pg&&window.__pg.S.last);const [dir,k]=process.argv.slice(2);
const f=fs.readdirSync(dir).find(f=>f.startsWith(k));const data='data:image/jpeg;base64,'+fs.readFileSync(dir+'/'+f).toString('base64');
const r=await p.evaluate(async(data)=>{const im=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=data});
 const sc=Math.min(1,2400/Math.max(im.naturalWidth,im.naturalHeight));const src=document.createElement('canvas');src.width=Math.round(im.naturalWidth*sc);src.height=Math.round(im.naturalHeight*sc);src.getContext('2d').drawImage(im,0,0,src.width,src.height);
 window.__dbgE=[];const sd=window.__pg.build('back',src);const e=window.__dbgE;window.__dbgE=0;return{e,edges:sd.an.edges.map(x=>({chip:+x.chip.toFixed(3),depth:+x.depth.toFixed(2),mxAt:+x.mxAt.toFixed(2),sev:+x.sev.toFixed(2)})),U:sd.an.U}},data);
console.log(JSON.stringify(r));await b.close()})();
