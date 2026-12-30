const { chromium } = require('playwright');const fs=require('fs'),path=require('path');
(async()=>{const [pg,...items]=process.argv.slice(2);
const b=await chromium.launch();const p=await b.newPage();await p.goto('file://'+path.resolve(pg));
await p.waitForFunction(()=>window.__pg&&window.__pg.S.last);
for(const it of items){const [name,file]=it.split('=');
const data='data:image/'+(file.endsWith('.png')?'png':'jpeg')+';base64,'+fs.readFileSync(file).toString('base64');
const r=await p.evaluate(async(data)=>{const im=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=data});
  const sc=Math.min(1,2400/Math.max(im.naturalWidth,im.naturalHeight));let src=document.createElement('canvas');src.width=Math.round(im.naturalWidth*sc);src.height=Math.round(im.naturalHeight*sc);src.getContext('2d').drawImage(im,0,0,src.width,src.height);
  const t=window.__pg.trimShot(src);if(t)src=t;const det=window.__pg.detect(src);if(det.full)return{full:true};
  const q=det.quad,xs=q.map(p=>p[0]),ys=q.map(p=>p[1]);let X0=Math.min(...xs),X1=Math.max(...xs),Y0=Math.min(...ys),Y1=Math.max(...ys);const iw=(X1-X0)*0.015,ih=(Y1-Y0)*0.015;X0=Math.max(0,Math.round(X0+iw));X1=Math.min(src.width,Math.round(X1-iw));Y0=Math.max(0,Math.round(Y0+ih));Y1=Math.min(src.height,Math.round(Y1-ih));
  const cw=X1-X0,ch=Y1-Y0,crop=document.createElement('canvas');crop.width=cw;crop.height=ch;crop.getContext('2d').drawImage(src,X0,Y0,cw,ch,0,0,cw,ch);
  const inn=window.__pg.detect(crop);if(inn.full)return{outer:det.how,inner:'none'};
  const e=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),Q=inn.quad,qw=(e(Q[0],Q[1])+e(Q[3],Q[2]))/2,qh=(e(Q[1],Q[2])+e(Q[0],Q[3]))/2;
  // colours: ring inside the crop outside the inner quad vs det.bg
  const g=crop.getContext('2d').getImageData(0,0,cw,ch).data;const inQ=(x,y)=>{let s=0;for(let i=0;i<4;i++){const a=Q[i],b=Q[(i+1)%4];if((b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0])<0)return false}return true};
  const ring=[],ins=[];for(let y=Math.round(0.03*ch);y<0.97*ch;y+=3)for(let x=Math.round(0.03*cw);x<0.97*cw;x+=3){const i=(y*cw+x)*4,c=[g[i],g[i+1],g[i+2]];(inQ(x,y)?ins:ring).push(c)}
  const med=a=>[0,1,2].map(k=>{const v=a.map(c=>c[k]).sort((u,w)=>u-w);return v[v.length>>1]}),sd=a=>{const l=a.map(c=>0.3*c[0]+0.59*c[1]+0.11*c[2]),m=l.reduce((u,v)=>u+v,0)/l.length;return Math.sqrt(l.reduce((u,v)=>u+(v-m)**2,0)/l.length)};
  const rc=med(ring),cdist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
  return{outer:det.how,inner:inn.how,innScore:+(inn.score||0).toFixed(2),wr:+(qw/cw).toFixed(2),hr:+(qh/ch).toFixed(2),portrait:qh>qw,ar:+(Math.max(qw,qh)/Math.min(qw,qh)).toFixed(2),ringN:ring.length,ringVsBg:+cdist(rc,det.bg).toFixed(0),ringSd:+sd(ring).toFixed(0),ringVsInnerBg:+cdist(rc,inn.bg).toFixed(0),bg:det.bg.map(Math.round),ringC:rc}},data);
console.log(name.padEnd(8),JSON.stringify(r));}
await b.close()})();
