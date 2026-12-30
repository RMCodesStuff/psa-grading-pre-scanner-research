import sys
src=open('pregrade.orig.html').read()
def rep(old,new,count=1):
    global src
    n=src.count(old)
    assert n==count, (n, old[:90])
    src=src.replace(old,new)

# 1. detect(src,o): o.noTight skips the "already cropped to the card" rule (screenshot crops and holder interiors)
rep("""function detect(src){""","""function detect(src,o={}){""")
rep("""if(ar>1.35&&ar<1.49){const e=(a,b)=>""","""if(!o.noTight&&ar>1.35&&ar<1.49){const e=(a,b)=>""")
rep(""" const bg0=an?acc.map(v=>v/an):[128,128,128];""",""" let bg0=an?acc.map(v=>v/an):[128,128,128];
 // inside a holder the card can fill most of the crop, so the most common colour is the card's; use the crop's border (the plastic) instead
 if(o.edgeBg){const ring=[],bw=Math.max(2,Math.round(0.025*Math.min(w,h)));for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2){if(x>=bw&&y>=bw&&x<w-bw&&y<h-bw)continue;const i=(y*w+x)*4;ring.push([d[i],d[i+1],d[i+2]])}if(ring.length>20)bg0=medC(ring)}""")
# 1b. Holder pass: look for the card inside the outline that was found. Accept it only when it's card-shaped, fills most
# of the outline, and is a closer fit to a card's 88:63 shape than the outline itself (a toploader, one-touch or
# card saver is squarer than a card; a card's own printed frame is inside a card-shaped outline, so it never wins).
rep("""function build(which,src,o={}){
 const sd={which,src,srcD:cx2(src).getImageData(0,0,src.width,src.height),manualQuad:false};
 const det=detect(src);""","""function holderPass(src,det,o){
 if(det.full)return det;const q=det.quad,xs=q.map(p=>p[0]),ys=q.map(p=>p[1]);let X0=Math.min(...xs),X1=Math.max(...xs),Y0=Math.min(...ys),Y1=Math.max(...ys);
 const iw=(X1-X0)*0.015,ih=(Y1-Y0)*0.015;X0=Math.max(0,Math.round(X0+iw));X1=Math.min(src.width,Math.round(X1-iw));Y0=Math.max(0,Math.round(Y0+ih));Y1=Math.min(src.height,Math.round(Y1-ih));
 const cw=X1-X0,ch=Y1-Y0;if(cw<60||ch<60)return det;const crop=mk(cw,ch);cx2(crop).drawImage(src,X0,Y0,cw,ch,0,0,cw,ch);
 const inn=detect(crop,{noTight:true,edgeBg:true});if(inn.full||inn.cut||(inn.score||0)<0.4)return det;
 const e=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),Q=inn.quad,qw=(e(Q[0],Q[1])+e(Q[3],Q[2]))/2,qh=(e(Q[1],Q[2])+e(Q[0],Q[3]))/2,ow=(e(q[0],q[1])+e(q[3],q[2]))/2,oh=(e(q[1],q[2])+e(q[0],q[3]))/2;
 const wr=Math.min(qw,qh)/Math.min(ow,oh),hr=Math.max(qw,qh)/Math.max(ow,oh),same=(qh>qw)===(oh>ow);
 const pi=projAspect(Q,cw,ch),po=projAspect(q,src.width,src.height),CARD=88/63;
 // a toploader, one-touch or card saver leaves a wide gap round the card; a card's own printed border is thinner than this
 // (a snug toploader can come close to a card's border width, so there the band also has to be colourless plastic:
 // a printed border is coloured, or else it is silver and thinner still)
 let ok=same&&wr>=0.6&&hr>=0.6&&pi>1.3&&pi<1.5&&Math.abs(pi-CARD)<0.08&&wr<=0.92&&hr<=0.93,band=null;
 if(ok&&(wr>0.85||hr>0.86)){const g=cx2(crop).getImageData(0,0,cw,ch).data,b0=Math.round(0.03*Math.min(cw,ch)),sats=[];
  for(let y=b0;y<ch-b0;y+=2)for(let x=b0;x<cw-b0;x+=2){if(inQuad(Q,[x,y],2))continue;const i=(y*cw+x)*4;sats.push(Math.max(g[i],g[i+1],g[i+2])-Math.min(g[i],g[i+1],g[i+2]))}
  sats.sort((a,b)=>a-b);band=sats.length?sats[sats.length>>1]:999;ok=band<28}
 if(window.__dbgHolder)window.__dbgHolder.push({wr:+wr.toFixed(2),hr:+hr.toFixed(2),pi:+pi.toFixed(3),po:+po.toFixed(3),same,score:+inn.score.toFixed(2),band,ok});
 if(!ok)return det;
 return{...inn,quad:Q.map(p=>[p[0]+X0,p[1]+Y0]),holder:true}}
function build(which,src,o={}){
 const sd={which,src,srcD:cx2(src).getImageData(0,0,src.width,src.height),manualQuad:false};
 const det=holderPass(src,detect(src,o),o);""")
# 2. Trim phone screenshots: keep the photo, drop the status bar, app header and plain bars around it
rep("""async function loadSide(which,file,fromCard){""",
"""// A phone screenshot of a photo (eBay's viewer, a listing page): find the photo inside the flat white or black screen
// around it. Returns a cropped canvas, or null when it isn't a screenshot or nothing needs trimming.
function trimShot(src){
 const W=src.width,H=src.height;if(H/W<1.6&&W/H<1.6)return null;
 const sc=Math.min(1,480/Math.max(W,H)),w=Math.max(8,Math.round(W*sc)),h=Math.max(8,Math.round(H*sc)),c=mk(w,h),g=cx2(c);g.drawImage(src,0,0,w,h);const d=g.getImageData(0,0,w,h).data;
 const lum=i=>0.299*d[i]+0.587*d[i+1]+0.114*d[i+2],flat=(s,s2,n)=>{const m=s/n,v=Math.sqrt(Math.max(0,s2/n-m*m));return v<3.5&&(m>238||m<22)};
 const fr=new Uint8Array(h);for(let y=0;y<h;y++){let s=0,s2=0;for(let x=0;x<w;x++){const v=lum((y*w+x)*4);s+=v;s2+=v*v}fr[y]=flat(s,s2,w)?1:0}
 let bs=-1,bl=0,cs=-1;for(let y=0;y<=h;y++){if(y<h&&!fr[y]){if(cs<0)cs=y}else if(cs>=0){if(y-cs>bl){bl=y-cs;bs=cs}cs=-1}}
 if(bs<0||bl<0.18*h||bl>0.92*h)return null;
 // keep a little of the plain screen around the photo: it reads as background if the card fills the photo
 const pad=Math.round(0.03*h);let y0=bs,y1=bs+bl;for(let k=0;k<pad&&y0>0&&fr[y0-1];k++)y0--;for(let k=0;k<pad&&y1<h&&fr[y1];k++)y1++;
 const fc=new Uint8Array(w);for(let x=0;x<w;x++){let s=0,s2=0;for(let y=bs;y<bs+bl;y++){const v=lum((y*w+x)*4);s+=v;s2+=v*v}fc[x]=flat(s,s2,bl)?1:0}
 let x0=0,x1=w;while(x0<x1-1&&fc[x0])x0++;while(x1>x0+1&&fc[x1-1])x1--;
 const X0=Math.max(0,Math.floor(x0/sc)),Y0=Math.max(0,Math.floor(y0/sc)),X1=Math.min(W,Math.ceil(x1/sc)),Y1=Math.min(H,Math.ceil(y1/sc));
 if((X1-X0)*(Y1-Y0)>0.9*W*H||X1-X0<40||Y1-Y0<40)return null;
 const out=mk(X1-X0,Y1-Y0);cx2(out).drawImage(src,X0,Y0,X1-X0,Y1-Y0,0,0,X1-X0,Y1-Y0);return out}
async function loadSide(which,file,fromCard){""")
rep("""URL.revokeObjectURL(url);
  if(S.sample)""","""URL.revokeObjectURL(url);
  const trimmed=trimShot(src);if(trimmed)src=trimmed;
  if(S.sample)""")
rep("""const sd=build(which,src);S[which]=sd;""","""const sd=build(which,src,{noTight:!!trimmed});S[which]=sd;""")
rep("""const sc=Math.min(1,2400/Math.max(im.naturalWidth,im.naturalHeight)),src=mk(""","""const sc=Math.min(1,2400/Math.max(im.naturalWidth,im.naturalHeight));let src=mk(""")
rep("""  else if(sd.an.inner.some(x=>!x.ok))toast('One or more inner print edges weren\\'t found (common on full-art or borderless cards). Press Move centering guides and drag the orange lines onto the print frame.');""",
"""  else if(sd.an.inner.some(x=>!x.ok))toast('One or more inner print edges weren\\'t found (common on full-art or borderless cards). Press Move centering guides and drag the orange lines onto the print frame.');
  else if(sd.holder)toast('Found the card inside its sleeve or holder and measured the card, not the plastic. If the outline is off, press Adjust card edges.');
  else if(trimmed)toast('This looks like a phone screenshot, so the screen around the photo was trimmed off.');""")
# record when the outline came from inside a holder
rep("""sd.cut=!!det.cut;sd.how=det.how||'';""","""sd.cut=!!det.cut;sd.how=det.how||'';sd.holder=!!det.holder;""")
rep("""window.__pg={S,genSample,build,rewarp,result,centering,factors,combine,detect}""","""window.__pg={S,genSample,build,rewarp,result,centering,factors,combine,detect,trimShot}""")
rep("""const syncSave=()=>{$('#eSave').disabled=!S.front;$('#eSave').textContent=pgNew.front||pgNew.back?'Save with new photos':'Save to card'};""",
"""let saveLabel='';const syncSave=()=>{$('#eSave').disabled=!S.front;$('#eSave').textContent=saveLabel||(pgNew.front||pgNew.back?'Save with new photos':'Save to card')};""")
rep("""   S.name=String(m.title||'Your card').slice(0,120);$('#eName').textContent=S.name;""","""   S.name=String(m.title||'Your card').slice(0,120);$('#eName').textContent=S.name;saveLabel=String(m.saveLabel||'').slice(0,40);""")
open('pregrade.html','w').write(src)
print('ok',len(src))
