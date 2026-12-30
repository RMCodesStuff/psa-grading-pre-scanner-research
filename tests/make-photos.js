// Draws made-up card photos with the scanner's own sample generator, so the tests need no real photos.
// Skips any file that already exists. Point PHOTOS at your own folder to test real ones.
const { chromium } = require('playwright');const fs=require('fs');
const OUT=process.env.PHOTOS||__dirname+'/photos';
(async()=>{fs.mkdirSync(OUT,{recursive:true});const b=await chromium.launch();const p=await b.newPage();
await p.route('**/fonts.*/**',r=>r.abort());
await p.goto('file://'+__dirname+'/../scanner/index.html');await p.waitForFunction(()=>window.__pg);
for(const [name,face,o] of [['front','front',{lr:54,tb:52}],['back','back',{lr:60,tb:51}],['listing','front',{lr:54,tb:52,rot:4}],['closeup','front',{lr:54,tb:52,cw:1300}]]){
 const f=OUT+'/'+name+'.jpg';if(fs.existsSync(f))continue;
 const url=await p.evaluate(([face,o])=>window.__pg.genSample(face,o).toDataURL('image/jpeg',.9),[face,o]);
 fs.writeFileSync(f,Buffer.from(url.split(',')[1],'base64'))}
await b.close()})().catch(e=>{console.error('PHOTOS FAILED',e.message);process.exit(1)});
