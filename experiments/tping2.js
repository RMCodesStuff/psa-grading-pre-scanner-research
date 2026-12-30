const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>console.log('LOG',m.text().slice(0,200)));
const t0=Date.now();await p.goto('file://'+__dirname+'/../scanner/index.html',{waitUntil:'domcontentloaded'});console.log('dom',Date.now()-t0);
for(let i=0;i<20;i++){const s=await p.evaluate(()=>({pg:!!window.__pg,last:!!(window.__pg&&window.__pg.S.last)})).catch(e=>'x '+e.message);console.log(Date.now()-t0,JSON.stringify(s));if(s.last)break;await new Promise(r=>setTimeout(r,1000))}
await b.close()})();
