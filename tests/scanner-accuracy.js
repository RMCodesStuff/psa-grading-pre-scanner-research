const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  p.on('pageerror', e => console.log('pageerror:', e.message));
  await p.route('**/fonts.*/**', r => r.abort());
  await p.goto('file://'+__dirname+'/../scanner/index.html');
  await p.waitForFunction(() => window.__pg && window.__pg.S.last, null, { timeout: 30000 });
  const cases = [
    { n: 'clean 50/50 rot0', o: { lr: 50, tb: 50, rot: 0, defects: false } },
    { n: 'clean 54/52 rot8', o: { lr: 54, tb: 52, rot: 8, defects: false } },
    { n: 'clean 65/35 rot-12', o: { lr: 65, tb: 50, rot: -12, defects: false } },
    { n: 'clean 75/25', o: { lr: 75, tb: 55, rot: 3, defects: false } },
    { n: 'clean 85/15', o: { lr: 85, tb: 50, rot: 1, defects: false } },
    { n: 'light bg', o: { lr: 57, tb: 52, bg0: '#e2e2de', bg1: '#cfcfca', defects: false } },
    { n: 'white border dark bg', o: { lr: 60, tb: 50, border: '#f6f6f2', defects: false } },
    { n: 'white border light bg', o: { lr: 60, tb: 50, border: '#f6f6f2', bg0: '#e2e2de', bg1: '#cfcfca', defects: false } },
    { n: 'yellow border', o: { lr: 56, tb: 53, border: '#f2c531', defects: false } },
    { n: 'yellow border defects', o: { lr: 56, tb: 53, border: '#f2c531' } },
    { n: 'lowres card 450px', o: { lr: 58, tb: 52, pw: 700, ph: 950, cw: 450, defects: false } },
    { n: 'blur 2.5', o: { lr: 58, tb: 52, blur: 2.5, defects: false } },
    { n: 'small in frame', o: { lr: 58, tb: 52, pw: 2400, ph: 3200, cw: 800, defects: false } },
    { n: 'square corners', o: { lr: 55, tb: 51, rad: 4, defects: false } },
    { n: 'offset dx', o: { lr: 61, tb: 48, dx: 180, dy: -120, rot: 5, defects: false } },
  ];
  for (const c of cases) {
    const r = await p.evaluate(({ o }) => {
      const { genSample, build, centering, S, result } = window.__pg;
      const t0 = performance.now();
      const sd = build('front', genSample('front', o));
      const ms = performance.now() - t0;
      const cc = centering(sd);
      // grade with this as the only front, no back
      const keepF = S.front, keepB = S.back; S.front = sd; S.back = null;
      const R = result(); S.front = keepF; S.back = keepB;
      return { ms: Math.round(ms), full: sd.full, refN: sd.refN, lr: cc.lr.toFixed(1), tb: cc.tb.toFixed(1), sLR: cc.sLR.toFixed(2), ok: cc.ok,
        inOk: sd.inner.map(x => x.ok ? 1 : 0).join(''), C: sd.an.C.toFixed(0), wfOK: sd.an.wfOK, silOK: sd.an.silOK,
        csev: sd.an.corners.map(x => x.sev.toFixed(2)).join(','), esev: sd.an.edges.map(x => x.sev.toFixed(2)).join(','),
        q: sd.q.score.toFixed(2), qp: sd.q.parts.map(x => x[1].toFixed(2)).join(','), grade: `${R.lo}/${R.mid}/${R.hi}`, p10: R.P[10].toFixed(2), conf: R.conf.toFixed(2) };
    }, { o: c.o });
    console.log(c.n.padEnd(24), 'truth', String(c.o.lr).padStart(2) + '/' + c.o.tb, JSON.stringify(r));
  }
  await b.close();
})();
