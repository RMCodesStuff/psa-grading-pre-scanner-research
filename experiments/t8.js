const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  p.on('pageerror', e => console.log('pageerror:', e.message));
  await p.goto('file://'+__dirname+'/../scanner/index.html');
  await p.waitForFunction(() => window.__pg && window.__pg.S.last && document.querySelector('#busy').hidden, null, { timeout: 30000 });
  await p.evaluate(() => window.scrollTo(0, 0));
  const box = await p.$eval('#cv', c => { const r = c.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  const v = await p.evaluate(() => { const sd = window.__pg.S.front; return { M: sd.w.M, L: sd.inner[3].d, T: sd.inner[0].d, OW: sd.w.OW, OH: sd.w.OH, CH: sd.w.CH, CW: sd.w.CW }; });
  const k = Math.min(box.w / v.OW, box.h / v.OH), ox = (box.w - v.OW * k) / 2, oy = (box.h - v.OH * k) / 2;
  let sx = box.x + ox + (v.M + v.L) * k, sy = box.y + oy + (v.M + v.CH / 2) * k;
  console.log('box', box, 'sx,sy', sx, sy);
  await p.mouse.move(sx, sy); await p.mouse.down(); await p.mouse.move(sx - 12, sy, { steps: 4 }); await p.mouse.up();
  console.log('after drag L:', await p.evaluate(() => { const sd = window.__pg.S.front; const c = window.__pg.centering(sd); return sd.inner[3].d.toFixed(1) + ' auto=' + sd.inner[3].auto + ' lr=' + c.lr.toFixed(1) + ' grade ' + window.__pg.S.last.mid; }));
  // top line drag
  sx = box.x + ox + (v.M + v.CW / 2) * k; sy = box.y + oy + (v.M + v.T) * k;
  await p.mouse.move(sx, sy); await p.mouse.down(); await p.mouse.move(sx, sy + 6, { steps: 3 }); await p.mouse.up();
  console.log('after drag T:', await p.evaluate(() => { const sd = window.__pg.S.front; const c = window.__pg.centering(sd); return sd.inner[0].d.toFixed(1) + ' tb=' + c.tb.toFixed(1); }));
  await p.click('#bReset');
  console.log('after reset:', await p.evaluate(() => { const sd = window.__pg.S.front; return sd.inner[3].d.toFixed(1) + ' ' + sd.inner[0].d.toFixed(1) + ' auto=' + sd.inner[3].auto; }));
  // touch in guides mode
  await p.click('#bGuides');
  console.log('stage grab class:', await p.$eval('#stage', s => s.className));
  await p.screenshot({ path: 'v_guides.png' });
  await b.close();
})();
