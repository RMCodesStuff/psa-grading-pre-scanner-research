const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const dir = process.argv[2] || 'real', only = process.argv[3];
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
      const { build, centering } = window.__pg;
      const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = data; });
      const sc = Math.min(1, 2400 / Math.max(im.naturalWidth, im.naturalHeight));
      const src = document.createElement('canvas'); src.width = Math.round(im.naturalWidth * sc); src.height = Math.round(im.naturalHeight * sc);
      src.getContext('2d').drawImage(im, 0, 0, src.width, src.height);
      const t0 = performance.now(); const sd = build('front', src); const ms = performance.now() - t0;
      const c = centering(sd);
      // debug: source with quad
      const k = 600 / Math.max(src.width, src.height), s2 = document.createElement('canvas'); s2.width = Math.round(src.width * k); s2.height = Math.round(src.height * k);
      const g2 = s2.getContext('2d'); g2.drawImage(src, 0, 0, s2.width, s2.height); g2.strokeStyle = '#0f0'; g2.lineWidth = 2; g2.beginPath(); sd.quad.forEach((q, i) => i ? g2.lineTo(q[0] * k, q[1] * k) : g2.moveTo(q[0] * k, q[1] * k)); g2.closePath(); g2.stroke();
      // debug: warped with inner lines
      const { M, CW, CH, OW, OH } = sd.w, w2 = document.createElement('canvas'); w2.width = OW; w2.height = OH; const g = w2.getContext('2d'); g.drawImage(sd.wc, 0, 0);
      const I = sd.inner; g.lineWidth = 2;
      const L = (x1, y1, x2, y2, ok) => { g.strokeStyle = ok ? '#00e5ff' : '#ff9800'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
      L(M + I[3].d, M, M + I[3].d, M + CH, I[3].ok); L(M + CW - I[1].d, M, M + CW - I[1].d, M + CH, I[1].ok); L(M, M + I[0].d, M + CW, M + I[0].d, I[0].ok); L(M, M + CH - I[2].d, M + CW, M + CH - I[2].d, I[2].ok);
      g.strokeStyle = 'rgba(255,0,0,.8)'; g.strokeRect(M, M, CW, CH);
      return { ms: Math.round(ms), src: [src.width, src.height], full: sd.full, how: sd.how, cut: sd.cut, refN: sd.refN, bg: sd.bg.map(Math.round), rise: sd.rise && +sd.rise.toFixed(2), persp: +sd.w.persp.toFixed(3), wq: Math.round(sd.w.wq), hq: Math.round(sd.w.hq),
        lr: +c.lr.toFixed(1), okLR: c.okLR, okTB: c.okTB, dLR: c.dLR, dTB: c.dTB, cmode: sd.an.cmode, symx: sd.an.sym.x && [+sd.an.sym.x.sh.toFixed(1), +sd.an.sym.x.r.toFixed(2), +sd.an.sym.x.gap.toFixed(2), sd.an.sym.x.L], symy: sd.an.sym.y && [+sd.an.sym.y.sh.toFixed(1), +sd.an.sym.y.r.toFixed(2), +sd.an.sym.y.gap.toFixed(2), sd.an.sym.y.L], lrSide: c.lrSide, tb: +c.tb.toFixed(1), tbSide: c.tbSide, sLR: +c.sLR.toFixed(2), sTB: +c.sTB.toFixed(2), ok: c.ok,
        inner: sd.inner.map(x => `${x.d.toFixed(1)}(mad${x.mad.toFixed(1)},f${x.found.toFixed(2)},${x.ok ? 'ok' : 'X'})`).join(' '),
        ref: sd.an.ref.map(Math.round), sref: sd.an.sideRef.map(r=>Math.round(r.noise)+(r.good?'g':'b')).join(','), refLS: [Math.round(sd.an.refL), +sd.an.refS.toFixed(2)], C: Math.round(sd.an.C), shiny: sd.an.shiny, rw: +sd.an.rw.toFixed(2), wfOK: sd.an.wfOK, silOK: sd.an.silOK,
        corners: sd.an.corners.map(o => `w${o.wf.toFixed(3)} r${o.rel.toFixed(3)} s${o.sev.toFixed(2)} o${o.oi.toFixed(0)},${o.oj.toFixed(0)}`).join(' | '),
        edges: sd.an.edges.map(o => `w${o.wf.toFixed(3)} c${o.chip.toFixed(3)} d${o.depth.toFixed(2)}@${o.mxAt.toFixed(2)} s${o.sev.toFixed(2)}`).join(' | '),
        glare: +(sd.an.glare * 100).toFixed(2), lapSD: +sd.an.lapSD.toFixed(1), q: +sd.q.score.toFixed(2), qp: sd.q.parts.map(x => x[0].slice(0, 5) + ' ' + x[1].toFixed(2)).join(', '),
        srcImg: s2.toDataURL('image/jpeg', 0.8), warpImg: w2.toDataURL('image/jpeg', 0.85) };
    }, data);
    fs.writeFileSync(`dbg/${f.replace('.jpg', '')}_src.jpg`, Buffer.from(r.srcImg.split(',')[1], 'base64'));
    fs.writeFileSync(`dbg/${f.replace('.jpg', '')}_warp.jpg`, Buffer.from(r.warpImg.split(',')[1], 'base64'));
    delete r.srcImg; delete r.warpImg;
    console.log('=== ' + f, JSON.stringify(r, null, 0));
  }
  await b.close();
})();
