const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error' || m.type()==='warning') errs.push(m.type()+': '+m.text()); });
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  await p.route('**/fonts.googleapis.com/**', r => r.abort());
  await p.route('**/fonts.gstatic.com/**', r => r.abort());
  const t0 = Date.now();
  await p.goto('file://'+__dirname+'/../scanner/index.html');
  await p.waitForFunction(() => window.__pg && window.__pg.S.front && window.__pg.S.back && window.__pg.S.last, null, { timeout: 30000 });
  console.log('load+analyze ms', Date.now() - t0);
  const r = await p.evaluate(() => {
    const { S, centering } = window.__pg;
    const out = {};
    for (const w of ['front', 'back']) {
      const sd = S[w]; const c = centering(sd);
      out[w] = { full: sd.full, refN: sd.refN, rise: sd.rise, quad: sd.quad.map(q => q.map(v => +v.toFixed(1))),
        lr: +c.lr.toFixed(2), tb: +c.tb.toFixed(2), sLR: +c.sLR.toFixed(2), sTB: +c.sTB.toFixed(2), L: +c.L.toFixed(2), R: +c.R.toFixed(2), T: +c.T.toFixed(2), B: +c.B.toFixed(2),
        inner: sd.inner.map(x => ({ d: +x.d.toFixed(2), mad: +x.mad.toFixed(2), found: +x.found.toFixed(2), ok: x.ok })),
        corners: sd.an.corners.map(o => ({ loss: +o.loss.toFixed(3), rel: +o.rel.toFixed(3), wf: +o.wf.toFixed(3), sev: +o.sev.toFixed(2) })),
        edges: sd.an.edges.map(o => ({ wf: +o.wf.toFixed(3), chip: +o.chip.toFixed(3), depth: +o.depth.toFixed(2), sev: +o.sev.toFixed(2) })),
        C: +sd.an.C.toFixed(1), refL: +sd.an.refL.toFixed(0), glare: sd.an.glare, lapSD: +sd.an.lapSD.toFixed(2),
        q: +sd.q.score.toFixed(3), parts: sd.q.parts.map(p => p[0] + ':' + p[1].toFixed(2) + ' ' + p[2]) };
    }
    const R = S.last;
    out.result = { lo: R.lo, mid: R.mid, hi: R.hi, conf: +R.conf.toFixed(3), P: Object.fromEntries(Object.entries(R.P).map(([k, v]) => [k, +v.toFixed(3)])), midNoC: R.midNoC,
      factors: R.F.map(f => f.k + ' S10=' + f.S[10].toFixed(2) + ' S9=' + f.S[9].toFixed(2) + ' S8=' + f.S[8].toFixed(2)) };
    return out;
  });
  console.log(JSON.stringify(r, null, 1));
  await p.screenshot({ path: 'shot1.png', fullPage: false });
  await p.screenshot({ path: 'shot1full.png', fullPage: true });
  console.log('errors:', errs);
  await b.close();
})();
