const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  p.on('pageerror', e => console.log('pageerror:', e.message));
  await p.addInitScript(() => {
    const fn = async () => ({ text: '{}' });
    fn.limits = async () => ({ maxPromptBytes: 262144, images: { maxCount: 4, maxInputBytes: 2e7, mediaTypes: ['image/jpeg'] } });
    fn.json = async (input, opts) => { window.__aiCall = { len: input.length, n: opts.images.length, types: opts.images.map(x => x.type + ':' + x.size), tier: opts.modelTier, head: input.slice(0, 400) };
      await new Promise(r => setTimeout(r, 300));
      return { corners: { grade: 7, confidence: 0.7, notes: 'Whitening on the front top-right corner tip.' }, edges: { grade: 8.5, confidence: 0.6, notes: 'Small nick on the front bottom edge.' }, surface: { grade: 9, confidence: 0.4, notes: 'No obvious scratches; glare-free.' }, defects: [{ side: 'front', where: 'top-right corner', what: 'whitening', severity: 'moderate' }, { side: 'back', where: 'bottom-left corner', what: '<b>whitening</b>', severity: 'minor' }], photo_issues: ['slight blur'], summary: 'Corner wear is the main issue.' }; };
    window.claude = { use: async n => n === 'sample' ? fn : null };
  });
  await p.goto('file://'+__dirname+'/../scanner/index.html');
  await p.waitForFunction(() => window.__pg && window.__pg.S.last && document.querySelector('#busy').hidden, null, { timeout: 30000 });
  await p.waitForTimeout(300);
  console.log('ai box visible:', await p.isVisible('#aiBox'));
  const before = await p.evaluate(() => { const R = window.__pg.S.last; return `${R.lo}/${R.mid}/${R.hi} conf ${R.conf.toFixed(2)}`; });
  await p.click('#bAI');
  await p.waitForFunction(() => window.__pg.S.ai, null, { timeout: 10000 });
  const after = await p.evaluate(() => { const R = window.__pg.S.last; return `${R.lo}/${R.mid}/${R.hi} conf ${R.conf.toFixed(2)}`; });
  console.log('before', before, 'after', after);
  console.log(JSON.stringify(await p.evaluate(() => window.__aiCall), null, 1));
  console.log('aiOut:', await p.textContent('#aiOut'));
  console.log('aiOut html has <b>?', (await p.innerHTML('#aiOut')).includes('<b>whitening'));
  // checklist interactions
  await p.check('input[data-id="s_crease"]');
  console.log('after crease:', await p.evaluate(() => { const R = window.__pg.S.last; return `${R.lo}/${R.mid}/${R.hi}`; }));
  await p.uncheck('input[data-id="s_crease"]');
  await p.check('input[data-id="loupe"]');
  console.log('after loupe:', await p.evaluate(() => { const R = window.__pg.S.last; return `${R.lo}/${R.mid}/${R.hi} conf ${R.conf.toFixed(2)}`; }));
  await p.selectOption('#hist', 'vintage');
  console.log('vintage:', await p.evaluate(() => { const R = window.__pg.S.last; return `${R.lo}/${R.mid}/${R.hi}`; }));
  await p.selectOption('#std', '60');
  console.log('std60 front cent S10:', await p.evaluate(() => window.__pg.S.last.F.find(f => f.k === 'cf').S[10].toFixed(2)));
  // copy report (clipboard blocked in headless file://? -> fallback)
  await p.click('#bCopy');
  await p.waitForTimeout(200);
  console.log('copyMsg:', await p.textContent('#copyMsg'));
  console.log(await p.evaluate(() => document.querySelector('#copyBox').value || '(clipboard ok)'));
  // guides drag via mouse
  const box = await p.$eval('#cv', c => { const r = c.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  const v = await p.evaluate(() => { const sd = window.__pg.S.front; return { M: sd.w.M, L: sd.inner[3].d, OW: sd.w.OW, OH: sd.w.OH, CH: sd.w.CH }; });
  const k = Math.min(box.w / v.OW, box.h / v.OH), ox = (box.w - v.OW * k) / 2, oy = (box.h - v.OH * k) / 2;
  const sx = box.x + ox + (v.M + v.L) * k, sy = box.y + oy + (v.M + v.CH / 2) * k;
  await p.mouse.move(sx, sy); await p.mouse.down(); await p.mouse.move(sx - 12, sy, { steps: 4 }); await p.mouse.up();
  console.log('after drag L:', await p.evaluate(() => { const sd = window.__pg.S.front; const c = window.__pg.centering(sd); return sd.inner[3].d.toFixed(1) + ' auto=' + sd.inner[3].auto + ' lr=' + c.lr.toFixed(1); }));
  // edges mode
  await p.click('#bEdges'); await p.waitForTimeout(200);
  await p.screenshot({ path: 'v_edges.png' });
  await p.click('#bEdges'); await p.waitForTimeout(800);
  console.log('after apply edges manualQuad:', await p.evaluate(() => window.__pg.S.front.manualQuad), 'ai reset:', await p.evaluate(() => window.__pg.S.ai));
  await b.close();
})();
