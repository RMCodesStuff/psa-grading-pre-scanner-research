const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  p.on('pageerror', e => console.log('pageerror:', e.message));
  await p.route('**/fonts.*/**', r => r.abort());
  await p.goto('file://'+__dirname+'/../scanner/index.html');
  await p.waitForFunction(() => window.__pg && window.__pg.S.last, null, { timeout: 30000 });
  // simulate a 12MP phone photo through the real upload path
  const r = await p.evaluate(async () => {
    const big = window.__pg.genSample('front', { pw: 3000, ph: 4000, cw: 2000, lr: 56, tb: 52, rot: 4, defects: false, seed: 3 });
    const blob = await new Promise(r => big.toBlob(r, 'image/jpeg', 0.92));
    return { size: blob.size, w: big.width, h: big.height, url: URL.createObjectURL(blob) };
  });
  console.log('jpeg bytes', r.size);
  // write blob to file via page download of data
  const b64 = await p.evaluate(async (u) => { const bl = await (await fetch(u)).blob(); return await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result.split(',')[1]); fr.readAsDataURL(bl); }); }, r.url);
  require('fs').writeFileSync('big.jpg', Buffer.from(b64, 'base64'));
  const t0 = Date.now();
  await p.setInputFiles('#file', 'big.jpg');
  await p.waitForFunction(() => !window.__pg.S.sample && window.__pg.S.front && document.querySelector('#busy').hidden, null, { timeout: 60000 });
  console.log('upload->result ms', Date.now() - t0);
  const out = await p.evaluate(() => { const { S, centering } = window.__pg; const c = centering(S.front); return { lr: c.lr.toFixed(1), tb: c.tb.toFixed(1), back: !!S.back, mid: S.last.mid, lo: S.last.lo, hi: S.last.hi, label: document.querySelector('#labName').textContent, toast: document.querySelector('#toast').textContent, add: document.querySelector('#addLbl').textContent }; });
  console.log(JSON.stringify(out));
  await p.screenshot({ path: 'shot_upload.png' });
  // go to back tab -> drop zone visible
  await p.click('#tBack');
  await p.waitForTimeout(200);
  console.log('drop visible:', await p.isVisible('#drop'));
  await p.screenshot({ path: 'shot_back_empty.png' });
  await b.close();
})();
