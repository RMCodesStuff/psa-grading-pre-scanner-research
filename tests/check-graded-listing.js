const { chromium } = require('playwright');const fs=require('fs'),path=require('path');
const HERE=__dirname,ROOT=HERE+'/../toploader',PHOTOS=process.env.PHOTOS||HERE+'/photos',OUT=HERE+'/out';require('fs').mkdirSync(OUT,{recursive:true});
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1280,height:900}});
await ctx.route('**/*',async r=>{const u=new URL(r.request().url());
 if(u.hostname!=='tl.test'){return r.abort()}
 let p=path.join(ROOT,decodeURIComponent(u.pathname));if(u.pathname==='/')p=path.join(ROOT,'index.html');
 if(!fs.existsSync(p))return r.fulfill({status:404,body:'nf'});
 const ct=p.endsWith('.html')?'text/html':p.endsWith('.jpg')?'image/jpeg':p.endsWith('.json')?'application/json':'application/octet-stream';
 r.fulfill({status:200,contentType:ct,body:fs.readFileSync(p)})});
await ctx.addInitScript(()=>{
  const listing={card:{category:'football',name:'Sample Quarterback',year:2022,brand:'Panini',set:'Prizm',number:'353',variant:'Silver Prizm',rookie:true},graded:true,grader:'PSA',grade:'10',cert:'12345678',
   listing:{title:'Pokemon Shining Charizard 107/105 Neo Destiny Holo Secret Rare 2000',price:2025,type:'auction',bids:42,timeLeft:'3h 48m',shipping:6.03,condition:'Lightly played (Excellent)',authenticityGuarantee:true,vaultEligible:false,seller:'sample-seller',feedback:18},
   seen:{raw:null,psa8:null,psa9:null,psa10:1800,note:'last sale'},photos:[{i:0,kind:'front'}],flags:['Listed as lightly played; the back-edge close-up shows white chipping','No cancellations, final sale']};
  window.__aiCalls=[];
  const sample={limits:async()=>({images:{maxCount:4,mediaTypes:['image/jpeg','image/png']}}),
   json:async(prompt,opts)=>{window.__aiCalls.push({prompt:String(prompt).slice(0,80),images:opts&&opts.images?opts.images.length:0});await new Promise(r=>setTimeout(r,300));
     if(/decide whether to buy/.test(prompt))return JSON.parse(JSON.stringify(listing));if(/current US market value/.test(prompt))return {raw:[1900,1700,2100],slab:[480,430,520],'10':[42000,38000,45000],'9':[12000,11000,13000],'8':[8000,7000,9000],'7':[5000,4500,5500],confidence:.6};throw {code:'error'}}};
  window.claude={use:async n=>n==='sample'?sample:null};
});
const p=await ctx.newPage();p.setDefaultTimeout(5000);const errs=[];p.on('pageerror',e=>errs.push('page: '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});
await p.goto('http://tl.test/index.html#check');await p.waitForTimeout(2000);
await p.screenshot({path:OUT+'/graded_01_empty.png'});
await p.locator('.ck-drop input[type=file]').setInputFiles([PHOTOS+'/front.jpg']);
await p.waitForFunction(()=>{const a=document.querySelector('.ck-ans');return a&&/PSA|Likely grade|value/i.test(a.innerText)&&!a.querySelector('.ck-wait')},null,{timeout:20000});
const answer=(await p.locator('.ck-ans').innerText()).replace(/\n+/g,' | ');console.log('ANSWER',answer);
const more=p.locator('details.ck-more');if(!(await more.evaluate(d=>d.open)))await more.locator('summary').first().click();
console.log('graded box',await p.$eval('.ck-check input',e=>e.checked));
console.log('RESULT:\n'+await p.locator('.ck-result').innerText());
await p.screenshot({path:OUT+'/graded_g_result.png',fullPage:true});
// save to watching
await p.getByRole('button',{name:/Save to Watching/}).click();await p.waitForTimeout(2500);console.log('toast:',await p.locator('#toast').textContent());
console.log('watching:',(await p.locator('.ck-watch').innerText()).replace(/\n/g,' | '));
const more2=p.locator('details.ck-more');if(!(await more2.evaluate(d=>d.open)))await more2.locator('summary').first().click();
await p.getByRole('button',{name:'Check another'}).click();await p.waitForTimeout(500);
await p.screenshot({path:OUT+'/graded_05_watching.png',fullPage:true});
// won
await p.getByRole('button',{name:'I won it'}).click();await p.waitForTimeout(500);
await p.locator('#sheet input').nth(0).fill('2600');await p.waitForTimeout(200);
console.log('sheet:',(await p.locator('#sheet').innerText()).replace(/\n/g,' | ').slice(0,400));
await p.screenshot({path:OUT+'/graded_06_won.png'});
await p.getByRole('button',{name:'Add to collection'}).click();await p.waitForTimeout(1500);
console.log('hash',await p.evaluate(()=>location.hash));
const stored=await p.evaluate(async()=>{const db=await new Promise(res=>{const q=indexedDB.open('toploader',1);q.onsuccess=()=>res(q.result)});return await new Promise(res=>{const out=[];const r=db.transaction('docs').objectStore('docs').openCursor();r.onsuccess=()=>{const c=r.result;if(!c)return res(out);out.push([c.key,c.value]);c.continue()}})});
for(const [k,v] of stored){const vv=Object.assign({},v);['thumb','thumbBack'].forEach(x=>{if(vv[x])vv[x]=vv[x].slice(0,30)+'…'});console.log(k,JSON.stringify(vv).slice(0,700))}
const real=errs.filter(e=>!/404|ERR_FAILED/.test(e));if(!/\$/.test(answer))real.push('the answer shows no value');
console.log('ERRS',JSON.stringify(real));await b.close();if(real.length)process.exit(1)})().catch(e=>{console.error('TEST FAILED',e.message);process.exit(1)});
