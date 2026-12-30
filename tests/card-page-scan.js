const { chromium } = require('playwright');const fs=require('fs'),path=require('path');
const HERE=__dirname,ROOT=HERE+'/../toploader',PHOTOS=process.env.PHOTOS||HERE+'/photos',OUT=HERE+'/out';require('fs').mkdirSync(OUT,{recursive:true});
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1280,height:900}});
await ctx.route('**/*',async r=>{const u=new URL(r.request().url());
 if(u.hostname!=='tl.test'){return r.abort()}
 let p=path.join(ROOT,decodeURIComponent(u.pathname));if(u.pathname==='/')p=path.join(ROOT,'index.html');
 if(u.pathname.startsWith('/photos/'))p=path.join(PHOTOS,path.basename(p));
 if(!fs.existsSync(p))return r.fulfill({status:404,body:'nf'});
 const ct=p.endsWith('.html')?'text/html':p.endsWith('.jpg')?'image/jpeg':p.endsWith('.json')?'application/json':'application/octet-stream';
 r.fulfill({status:200,contentType:ct,body:fs.readFileSync(p)})});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push('page: '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});
await p.goto('http://tl.test/index.html');await p.waitForTimeout(1500);
// seed a card into the local IndexedDB store, then reload
await p.evaluate(async()=>{const db=await new Promise((res,rej)=>{const q=indexedDB.open('toploader',1);q.onupgradeneeded=()=>q.result.createObjectStore('docs');q.onsuccess=()=>res(q.result);q.onerror=rej});
 const card={id:'tmew',name:'Mew ex',category:'pokemon',brand:'The Pokémon Company',set:'30th Celebration',number:'152/128',year:2026,rarity:'Special Illustration Rare',value:70,valueAt:'2026-12-01',valueSrc:'Other',paid:62,
  grades:{'10':{v:331,src:'PriceCharting',at:'2026-11-30'},'9':{v:105,src:'TCGIndex, CardPrice',at:'2026-12-01'}},photoPath:'photos/front.jpg',photoPathBack:'photos/back.jpg',at:'2026-12-01T03:14:22Z',upd:'2026-12-01T04:20:00Z'};
 await new Promise((res,rej)=>{const t=db.transaction('docs','readwrite');t.objectStore('docs').put(card,'cards/tmew');t.oncomplete=res;t.onerror=rej})});
await p.reload();await p.waitForTimeout(2000);
await p.goto('http://tl.test/index.html#collection');await p.waitForTimeout(1500);
await p.getByText('Mew ex').first().click();await p.waitForTimeout(800);
await p.screenshot({path:OUT+'/tl_card.png'});
const sec=await p.locator('text=Pre-grade scan').count();console.log('section',sec);
await p.locator('summary:has(h3:text("Pre-grade scan"))').click();await p.waitForTimeout(300);await p.getByRole('button',{name:/Scan the photos/}).click();
await p.waitForTimeout(500);
const fr=p.frameLocator('iframe[title="Pre-grade scanner"]');
await p.waitForTimeout(6000);
const name=await fr.locator('#eName').textContent();const mid=await fr.locator('#gMid').textContent();const lo=await fr.locator('#gLo').textContent();const hi=await fr.locator('#gHi').textContent();
const msg=await fr.locator('#eMsg').textContent();const toast=await fr.locator('#toast').textContent();const save=await fr.locator('#eSave').textContent();
console.log({name,lo,mid,hi,msg,toast,save});
await p.screenshot({path:OUT+'/tl_scan.png'});
await fr.locator('#eSave').click();await p.waitForTimeout(1500);
console.log('dialog open after save',await p.locator('dialog.pg-dlg').count());
const sect=await p.locator('details.fold:has(h3:text("Pre-grade scan"))').innerText();console.log('SECTION:\n'+sect);
await p.screenshot({path:OUT+'/tl_after.png'});
const stored=await p.evaluate(async()=>{const db=await new Promise(res=>{const q=indexedDB.open('toploader',1);q.onsuccess=()=>res(q.result)});return await new Promise(res=>{const r=db.transaction('docs').objectStore('docs').get('cards/tmew');r.onsuccess=()=>res(r.result)})});
console.log('stored pregrade',JSON.stringify(stored.pregrade));
console.log('errors',errs.slice(0,10));await b.close()})();
