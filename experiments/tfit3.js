const { chromium } = require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage();p.on('console',m=>console.log('LOG',m.text()));p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+__dirname+'/../scanner/index.html');
await p.waitForFunction(()=>window.__pg&&window.__pg.S.last);console.log('loaded');
const f=fs.readdirSync('real').find(f=>f.startsWith(process.argv[2]));
const data='data:image/jpeg;base64,'+fs.readFileSync('real/'+f).toString('base64');
const r=await p.evaluate(async(data)=>{
 const im=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=e=>rej(new Error('imgerr '+data.length+' '+data.slice(0,40)));i.src=data});console.log('img',im.naturalWidth);
 const sc=Math.min(1,2400/Math.max(im.naturalWidth,im.naturalHeight));const src=document.createElement('canvas');src.width=Math.round(im.naturalWidth*sc);src.height=Math.round(im.naturalHeight*sc);src.getContext('2d').drawImage(im,0,0,src.width,src.height);
 window.__dbgDet=1;detect(src);const D=window.__dbgDet;window.__dbgDet=0;console.log('det');
 const {lab,out}=comps(D.m,D.w,D.h,100);console.log('comps',out.length);out.sort((a,b)=>b.n-a.n);const id=out[0].id,w=D.w,h=D.h;
 const rows=[];for(let y=0;y<h;y+=10){let mn=-1,mx=-1;for(let x=0;x<w;x++)if(lab[y*w+x]===id){if(mn<0)mn=x;mx=x}rows.push(y+':'+mn+'-'+mx)}
 const c=candQuad(lab,id,out[0].n,w,h);return rows.join(' ')+'\n'+JSON.stringify(c)});
console.log(r);await b.close()})();
