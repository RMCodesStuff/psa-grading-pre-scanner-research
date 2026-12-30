const { chromium } = require('playwright');
(async()=>{console.log('start');const b=await chromium.launch();console.log('launched');const p=await b.newPage();await p.goto('about:blank');console.log('ok');await b.close()})();
