const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  p.on('pageerror', e => console.log('pageerror:', e.message, '\n', e.stack));
  await p.route('**/fonts.*/**', r => r.abort());
  await p.goto('file://'+__dirname+'/../scanner/index.html');
  await p.waitForTimeout(3000);
  await b.close();
})();
