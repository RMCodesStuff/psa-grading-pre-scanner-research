const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const [name, vp, theme] of [['desk', { width: 1280, height: 900 }, null], ['phone', { width: 390, height: 844 }, null], ['dark', { width: 1280, height: 900 }, 'dark']]) {
    const p = await b.newPage({ viewport: vp, deviceScaleFactor: 1 });
    p.on('pageerror', e => console.log(name, 'pageerror:', e.message));
    await p.goto('file://'+__dirname+'/../scanner/index.html');
    if (theme) await p.evaluate(t => document.documentElement.setAttribute('data-theme', t), theme);
    await p.waitForFunction(() => window.__pg && window.__pg.S.last && document.querySelector('#busy').hidden, null, { timeout: 30000 });
    await p.waitForTimeout(600);
    await p.screenshot({ path: `v_${name}.png` });
    await p.screenshot({ path: `v_${name}_full.png`, fullPage: true });
    const ow = await p.evaluate(() => document.documentElement.scrollWidth);
    console.log(name, 'scrollWidth', ow, 'vs', vp.width);
    await p.close();
  }
  await b.close();
})();
