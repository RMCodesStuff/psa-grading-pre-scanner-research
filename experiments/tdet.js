const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const dir = process.argv[2], only = process.argv[3];
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  p.on('pageerror', e => console.log('pageerror:', e.message));
  await p.goto('file://'+__dirname+'/../scanner/index.html');
  await p.waitForFunction(() => window.__pg && window.__pg.S.last, null, { timeout: 30000 });
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.jpg')).sort().filter(f => !only || f.startsWith(only));
  for (const f of files) {
    const data = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(dir, f)).toString('base64');
    const r = await p.evaluate(async (data) => {
      const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = data; });
      const sc = Math.min(1, 2400 / Math.max(im.naturalWidth, im.naturalHeight));
      const src = document.createElement('canvas'); src.width = Math.round(im.naturalWidth * sc); src.height = Math.round(im.naturalHeight * sc);
      src.getContext('2d').drawImage(im, 0, 0, src.width, src.height);
      window.__dbgDet = 1; window.__pg.build('front', src); const D = window.__dbgDet; window.__dbgDet = 0;
      let extra='';if(0)try{const {lab,out}=comps(D.m,D.w,D.h,100);out.sort((a,b)=>b.n-a.n);const id=out[0].id,w=D.w,h=D.h;
       const rows=[];for(let y=0;y<h;y+=15){let mn=-1,mx=-1;for(let x=0;x<w;x++)if(lab[y*w+x]===id){if(mn<0)mn=x;mx=x}rows.push(y+':'+mn+'-'+mx)}
       const c=candQuad(lab,id,out[0].n,w,h);extra=rows.join(' ')+' Q '+JSON.stringify(c&&c.q.map(p=>p.map(Math.round)))}catch(e){extra='E '+e.message}
      const { w, h } = D, c = document.createElement('canvas'); c.width = w * 3; c.height = h; const g = c.getContext('2d');
      const k = w / src.width; g.drawImage(src, 0, 0, w, h);
      const id = g.getImageData(0, 0, w * 3, h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const pp = y * w + x;
        let i = (y * w * 3 + w + x) * 4; id.data[i] = id.data[i + 1] = id.data[i + 2] = D.m[pp] ? 255 : 0; id.data[i + 3] = 255;
        i = (y * w * 3 + 2 * w + x) * 4; id.data[i] = D.E[pp] ? 255 : 0; id.data[i + 1] = D.enc[pp] ? 200 : 0; id.data[i + 2] = 0; id.data[i + 3] = 255; }
      g.putImageData(id, 0, 0);
      g.lineWidth = 2; D.cands.slice(0, 3).forEach((cd, j) => { g.strokeStyle = ['#0f0', '#ff0', '#0ff'][j]; g.beginPath(); cd.q.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.stroke(); });
      return { extra, thr: Math.round(D.thr), tE: Math.round(D.tE), bg0: D.bg0.map(Math.round), cands: D.cands.slice(0, 4), img: c.toDataURL('image/jpeg', 0.8) };
    }, data);
    fs.writeFileSync(`dbg/${f.replace('.jpg', '')}_det.jpg`, Buffer.from(r.img.split(',')[1], 'base64')); delete r.img;
    console.log('=== ' + f.slice(0, 2), JSON.stringify(r));
  }
  await b.close();
})();
