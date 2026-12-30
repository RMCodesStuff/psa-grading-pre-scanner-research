const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  await p.goto('file://'+__dirname+'/../scanner/index.html');
  await p.waitForFunction(() => window.__pg && window.__pg.S.last && document.querySelector('#busy').hidden, null, { timeout: 30000 });
  await p.waitForTimeout(400);
  const el = await p.$('#fgrid');
  await el.screenshot({ path: 'v_factors.png' });
  await b.close();
})();
