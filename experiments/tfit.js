const { chromium } = require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.goto('file://'+__dirname+'/../scanner/index.html');
await p.waitForFunction(()=>window.__pg&&window.__pg.S.last);
const r=await p.evaluate(()=>{
 // vertical line points x=275 for y in 180..340 with a few outliers
 const pts=[];for(let y=180;y<340;y++)pts.push([275+(y%7===0?-30:0),y+0.5]);
 const L=fitLine(pts,1.5);return {typeofFit:typeof fitLine,L}});
console.log(JSON.stringify(r));await b.close()})();
