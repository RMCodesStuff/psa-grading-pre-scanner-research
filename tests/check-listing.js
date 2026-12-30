const { chromium } = require('playwright');const fs=require('fs'),path=require('path');
const HERE=__dirname,ROOT=HERE+'/../toploader',PHOTOS=process.env.PHOTOS||HERE+'/photos',OUT=HERE+'/out';require('fs').mkdirSync(OUT,{recursive:true});
const MODE=process.argv[2]||'desktop'; // desktop, phone or bulk
(async()=>{const b=await chromium.launch();const ctx=await b.newContext(MODE==='desktop'?{viewport:{width:1280,height:900}}:{viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
await ctx.route('**/*',async r=>{const u=new URL(r.request().url());
 if(u.hostname!=='tl.test'){return r.abort()}
 let p=path.join(ROOT,decodeURIComponent(u.pathname));if(u.pathname==='/')p=path.join(ROOT,'index.html');
 if(!fs.existsSync(p))return r.fulfill({status:404,body:'nf'});
 const ct=p.endsWith('.html')?'text/html':p.endsWith('.jpg')?'image/jpeg':p.endsWith('.json')?'application/json':'application/octet-stream';
 r.fulfill({status:200,contentType:ct,body:fs.readFileSync(p)})});
await ctx.addInitScript(()=>{
  const listing={card:{category:'pokemon',name:'Shining Charizard',year:2002,brand:'Wizards of the Coast',set:'Neo Destiny',number:'107/105',variant:'1st Edition Holo'},graded:false,grader:'',grade:'',cert:'',
   listing:{title:'Pokemon Shining Charizard 107/105 Neo Destiny Holo Secret Rare 2000',price:2025,type:'auction',bids:42,timeLeft:'3h 48m',shipping:6.03,condition:'Lightly played (Excellent)',authenticityGuarantee:true,vaultEligible:false,seller:'sample-seller',feedback:18},
   seen:{raw:null,psa8:null,psa9:null,psa10:null,note:''},photos:[{i:0,kind:'listing'},{i:1,kind:'front'},{i:2,kind:'closeup'},{i:3,kind:'back'}],flags:['Listed as lightly played; the back-edge close-up shows white chipping','No cancellations, final sale']};
  window.__aiCalls=[];
  const sample={limits:async()=>({images:{maxCount:4,mediaTypes:['image/jpeg','image/png']}}),
   json:async(prompt,opts)=>{window.__aiCalls.push({prompt:String(prompt).slice(0,80),images:opts&&opts.images?opts.images.length:0});await new Promise(r=>setTimeout(r,300));
     if(/decide whether to buy/.test(prompt))return JSON.parse(JSON.stringify(listing));if(/current US market value/.test(prompt))return {raw:[1900,1700,2100],slab:[480,430,520],'10':[42000,38000,45000],'9':[12000,11000,13000],'8':[8000,7000,9000],'7':[5000,4500,5500],confidence:.6};throw {code:'error'}}};
  window.claude={use:async n=>n==='sample'?sample:null};
});
const p=await ctx.newPage();p.setDefaultTimeout(5000);const errs=[];p.on('pageerror',e=>errs.push('page: '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});
await p.goto('http://tl.test/index.html#check');await p.waitForTimeout(2000);
await p.screenshot({path:OUT+'/check_'+MODE+'_01_empty.png'});
const files=['listing','front','closeup','back'].map(f=>PHOTOS+'/'+f+'.jpg');
await p.locator('.ck-drop input[type=file]').setInputFiles(files);
await p.waitForFunction(()=>{const a=document.querySelector('.ck-ans');return a&&/PSA|Likely grade|value/i.test(a.innerText)&&!a.querySelector('.ck-wait')},null,{timeout:20000});
const answer=(await p.locator('.ck-ans').innerText()).replace(/\n+/g,' | ');console.log('ANSWER',answer);
const more=p.locator('details.ck-more');if(!(await more.evaluate(d=>d.open)))await more.locator('summary').first().click();
await p.screenshot({path:OUT+'/check_'+MODE+'_02_read.png',fullPage:true});
const roles=await p.$$eval('.ck-thumbs select',ss=>ss.map(s=>s.value));console.log('roles',roles);
const name=await p.$eval('.ck-grid .field.wide input',e=>e.value);console.log('name',name,'ai calls',JSON.stringify(await p.evaluate(()=>window.__aiCalls)));
// prices
const fill=async(label,v)=>{await p.locator(`input[aria-label="${label}"]`).fill(String(v))};
await fill('PSA 10 value',42301);await fill('PSA 9 value',12625);await fill('PSA 8 value',8000);await fill('PSA 7 or lower value',5000);await fill('Raw value',1933);
// scan
await p.getByRole('button',{name:/Open the scan|Pre-grade the photos/}).click();
await p.waitForTimeout(1000);const fr=p.frameLocator('iframe[title="Pre-grade scanner"]');await p.waitForTimeout(7000);
console.log('scanner',await fr.locator('#eName').textContent(),'|',await fr.locator('#gLo').textContent(),await fr.locator('#gMid').textContent(),await fr.locator('#gHi').textContent(),'| save:',await fr.locator('#eSave').textContent(),'| toast:',(await fr.locator('#toast').textContent()).slice(0,120));
await p.screenshot({path:OUT+'/check_'+MODE+'_03_scanner.png'});
await fr.locator('#eSave').click();await p.waitForTimeout(1500);
console.log('dialog after',await p.locator('dialog.pg-dlg').count());
const odds=await p.$$eval('input[aria-label^="Chance of"]',ss=>ss.map(s=>s.value));console.log('odds',odds);
if(MODE==='bulk'){for(const [l,v] of [['PSA 10 value',420],['PSA 9 value',200],['PSA 8 value',150],['PSA 7 or lower value',90],['Raw value',100]])await fill(l,v);console.log('NOTE before',(await p.locator('.ck-result .note').last().textContent()));await p.getByLabel(/Send it with my bulk stack/).check();await p.waitForTimeout(300);console.log('shipping field shown',await p.getByLabel('Shipping to PSA and back').count());}
const res=await p.locator('.ck-result').innerText();console.log('RESULT:\n'+res);
await p.screenshot({path:OUT+'/check_'+MODE+'_04_result.png',fullPage:true});
// save to watching
await p.getByRole('button',{name:/Save to Watching/}).click();await p.waitForTimeout(2500);console.log('toast:',await p.locator('#toast').textContent());
console.log('watching:',(await p.locator('.ck-watch').innerText()).replace(/\n/g,' | '));
const more2=p.locator('details.ck-more');if(!(await more2.evaluate(d=>d.open)))await more2.locator('summary').first().click();
await p.getByRole('button',{name:'Check another'}).click();await p.waitForTimeout(500);
await p.screenshot({path:OUT+'/check_'+MODE+'_05_watching.png',fullPage:true});
// won
await p.getByRole('button',{name:'I won it'}).click();await p.waitForTimeout(500);
await p.locator('#sheet input').nth(0).fill('2600');await p.waitForTimeout(200);
console.log('sheet:',(await p.locator('#sheet').innerText()).replace(/\n/g,' | ').slice(0,400));
await p.screenshot({path:OUT+'/check_'+MODE+'_06_won.png'});
await p.getByRole('button',{name:'Add to collection'}).click();await p.waitForTimeout(1500);
console.log('hash',await p.evaluate(()=>location.hash));
const stored=await p.evaluate(async()=>{const db=await new Promise(res=>{const q=indexedDB.open('toploader',1);q.onsuccess=()=>res(q.result)});return await new Promise(res=>{const out=[];const r=db.transaction('docs').objectStore('docs').openCursor();r.onsuccess=()=>{const c=r.result;if(!c)return res(out);out.push([c.key,c.value]);c.continue()}})});
for(const [k,v] of stored){const vv=Object.assign({},v);['thumb','thumbBack'].forEach(x=>{if(vv[x])vv[x]=vv[x].slice(0,30)+'…'});console.log(k,JSON.stringify(vv).slice(0,700))}
const real=errs.filter(e=>!/404|ERR_FAILED/.test(e));if(!/PSA/.test(answer)||!/\$/.test(answer))real.push('the answer shows no grade or no value');
console.log('ERRS',JSON.stringify(real));await b.close();if(real.length)process.exit(1)})().catch(e=>{console.error('TEST FAILED',e.message);process.exit(1)});
