const { chromium } = require('playwright');const fs=require('fs'),path=require('path');
const ROOT=__dirname+'/../toploader',OUT=__dirname+'/out',W=+process.argv[2]||1280,H=W<500?844:900,TAG=W<500?'m':'d',FLOW=process.argv[3];
const cards=JSON.parse(fs.readFileSync(process.env.VAULT||__dirname+'/sample-vault.json'));
fs.mkdirSync(OUT,{recursive:true});
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:W,height:H},timezoneId:'UTC'});
await ctx.route('**/*',async r=>{const u=new URL(r.request().url());if(u.hostname!=='tl.test')return r.abort();
 let p=path.join(ROOT,decodeURIComponent(u.pathname));if(u.pathname==='/')p=path.join(ROOT,'index.html');if(u.pathname==='/blank')return r.fulfill({status:200,contentType:'text/html',body:'<p>x'});
 if(!fs.existsSync(p))return r.fulfill({status:404,body:'nf'});
 const ct=p.endsWith('.html')?'text/html':p.endsWith('.jpg')?'image/jpeg':p.endsWith('.json')?'application/json':'application/octet-stream';r.fulfill({status:200,contentType:ct,body:fs.readFileSync(p)})});
const p=await ctx.newPage();p.setDefaultTimeout(4000);const errs=[];p.on('pageerror',e=>errs.push('page: '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/404|ERR_FAILED/.test(m.text()))errs.push('console: '+m.text())});
await p.goto('http://tl.test/blank');
await p.evaluate(async cs=>{const db=await new Promise(res=>{const q=indexedDB.open('toploader',1);q.onupgradeneeded=()=>q.result.createObjectStore('docs');q.onsuccess=()=>res(q.result)});const os=db.transaction('docs','readwrite').objectStore('docs');cs.forEach(c=>os.put(c,'cards/'+c.id));await new Promise(r=>os.transaction.oncomplete=r);db.close()},cards);
const get=async k=>p.evaluate(async k=>{const db=await new Promise(res=>{const q=indexedDB.open('toploader',1);q.onsuccess=()=>res(q.result)});const v=await new Promise(res=>{const r=db.transaction('docs').objectStore('docs').get(k);r.onsuccess=()=>res(r.result)});db.close();return v},k);
const all=async()=>p.evaluate(async()=>{const db=await new Promise(res=>{const q=indexedDB.open('toploader',1);q.onsuccess=()=>res(q.result)});const v=await new Promise(res=>{const r=db.transaction('docs').objectStore('docs').getAll();r.onsuccess=()=>res(r.result)});db.close();return v});
const shot=async n=>{await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(120);return p.screenshot({path:`${OUT}/${TAG}_${n}.png`,fullPage:true})};
const toast=async()=>(await p.locator('#toast').textContent().catch(()=>''))||'';
const flat=async l=>(await l.innerText()).replace(/\n+/g,' | ');
if(FLOW==='a'){await p.goto('http://tl.test/index.html#vault');await p.waitForTimeout(1500);
console.log('ATT:',await flat(p.locator('.atts').first()));await shot('1_vault');
console.log('overflow',await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth), 'tabs', await p.evaluate(()=>{const t=document.querySelector('.tabs');return t?[t.scrollWidth,t.clientWidth,getComputedStyle(t).display]:null}));
await p.goto('http://tl.test/index.html#grading');await p.waitForTimeout(700);await shot('2_grading');
console.log('GRADING:',(await flat(p.locator('.gr'))).slice(0,1500));
// add four
const add=p.locator('.gr section',{hasText:'Worth a look'}).locator('.gr-row');
for(let i=0;i<4;i++){await add.nth(0).getByRole('button',{name:'Add'}).click();await p.waitForTimeout(250)}
console.log('toast',await toast());
console.log('STACK:',await flat(p.locator('.gr section').first()));await shot('3_stack');
// give one a scan and reload
const st=(await all()).filter(c=>c&&c.grading&&c.grading.stage==='stack');console.log('stacked',st.map(c=>c.name+' '+c.number));
// mark as sent
await p.getByRole('button',{name:'Mark as sent'}).click();await p.waitForTimeout(300);console.log('SHEET:',(await flat(p.locator('#sheet'))).slice(0,600));await p.screenshot({path:`${OUT}/${TAG}_4_sent.png`});
const v=async l=>p.locator('#sheet').getByLabel(l,{exact:false}).first().inputValue();
console.log('due(value)',await v('Due back by'),'bill',await v('Total bill'));
await p.locator('#sheet select').nth(1).selectOption('bulk');console.log('due(bulk)',await v('Due back by'),'bill',await v('Total bill'));
await p.locator('#sheet').getByLabel('Total bill').fill('200');await p.locator('#sheet').getByLabel('Order number').fill('12345');
await p.locator('#sheet').getByRole('button',{name:'Mark as sent'}).click();await p.waitForTimeout(700);console.log('toast',await toast());
let now=await all();for(const c of st){const n=now.find(x=>x&&x.id===c.id);console.log(' sent',n.name,JSON.stringify(n.grading),n.location,'paid',c.paid,'->',n.paid)}
await shot('5_out');
// it's back
const g=st[0];await p.locator('.gr-order',{hasText:'order 12345'}).getByRole('button',{name:"It's back"}).first().click();await p.waitForTimeout(300);
await p.locator('#sheet').getByLabel('Grade',{exact:true}).fill('10');console.log('value for 10',await v('Value now'));await p.locator('#sheet').getByLabel('Grade',{exact:true}).fill('9');console.log('value for 9',await v('Value now'));
await p.locator('#sheet').getByLabel('Cert number').fill('99887766');await p.locator('#sheet').getByLabel('Where it is').fill('Home');await p.screenshot({path:`${OUT}/${TAG}_6_back.png`});
await p.locator('#sheet').getByRole('button',{name:'Save'}).click();await p.waitForTimeout(600);console.log('toast',await toast());
now=await all();const bk=now.find(c=>c&&c.cert==='99887766');console.log(' back',JSON.stringify({grader:bk.grader,grade:bk.grade,value:bk.value,src:bk.valueSrc,note:bk.valueNote,loc:bk.location,cond:bk.condition,g:bk.grading,mn:bk.marketNote}));
// undo sent
await p.locator('.gr-order',{hasText:'order 12345'}).getByRole('button',{name:'Edit'}).click();await p.waitForTimeout(300);await p.locator('#sheet').getByRole('button',{name:/back to the stack/}).click();await p.waitForTimeout(700);
now=await all();for(const c of st){const n=now.find(x=>x&&x.id===c.id);console.log(' after undo',n.name,JSON.stringify(n.grading),n.location,'paid',n.paid,'orig',c.paid,c.location)}
// details for the Beckett order
await p.locator('.gr-order',{hasText:'not set'}).getByRole('button',{name:'Add details'}).click();await p.waitForTimeout(300);
await p.locator('#sheet select').first().selectOption('BGS');await p.locator('#sheet').getByLabel('Date sent').fill('2026-12-12');await p.locator('#sheet').getByLabel('Due back by').fill('2027-06-12');await p.locator('#sheet').getByRole('button',{name:'Save'}).click();await p.waitForTimeout(800);
console.log('OUT:',(await flat(p.locator('.gr section',{hasText:'Out for grading'}).first())).slice(0,500));
}
if(FLOW==='b'){await p.goto('http://tl.test/index.html#grading');await p.waitForTimeout(1200);
// fees
await p.locator('.gr .fold summary').click();await p.waitForTimeout(200);await p.getByLabel('Bulk fee').fill('28');await p.getByLabel('Bulk fee').blur();await p.waitForTimeout(500);console.log('toast',await toast(),'meta fees',JSON.stringify((await get('meta')).fees),'| note:',(await flat(p.locator('.gr section').first())).slice(0,260));
await shot('7_fees');
await p.getByRole('button',{name:'Undo my changes'}).click();await p.waitForTimeout(400);console.log('meta fees',JSON.stringify((await get('meta')).fees));
// sell plan
await p.goto('http://tl.test/index.html#vault');await p.waitForTimeout(600);
await p.evaluate(()=>location.hash='collection');await p.waitForTimeout(400);await p.locator('#coll-q').fill('sample quarterback');await p.waitForTimeout(400);await p.locator('.tile,.row').first().click();await p.waitForTimeout(400);
await p.locator('#sheet .fold',{hasText:'Sell plan'}).locator('summary').click();
await p.locator('#sheet').getByLabel('List it at').fill('500');await p.locator('#sheet').getByLabel('Accept offers from').fill('450');await p.locator('#sheet').getByLabel('Turn down offers under').fill('400');
console.log('SELL:',await flat(p.locator('#sheet .fold',{hasText:'Sell plan'})));await p.locator('#sheet').getByRole('button',{name:'Save plan'}).click();await p.waitForTimeout(500);
console.log('SELL after:',(await flat(p.locator('#sheet .fold',{hasText:'Sell plan'}))).slice(0,200));await p.locator('#sheet .fold',{hasText:'Sell plan'}).scrollIntoViewIfNeeded();await p.screenshot({path:`${OUT}/${TAG}_8_sell.png`});
await p.keyboard.press('Escape');await p.goto('http://tl.test/index.html#vault');await p.waitForTimeout(800);console.log('ATT2:',await flat(p.locator('.atts').first()));await shot('9_vault2');
// duplicates
await p.getByRole('button',{name:'Check',exact:true}).click();await p.waitForTimeout(400);await p.screenshot({path:`${OUT}/${TAG}_10_dups.png`});const before=await p.locator('#sheet .gr-order').count();await p.locator('#sheet').getByRole('button',{name:'I own 2'}).first().click();await p.waitForTimeout(500);console.log('dups',before,'->',await p.locator('#sheet .gr-order').count());
await p.keyboard.press('Escape');
// price check: one says the value holds, the next gets a new price
await p.locator('.att',{hasText:'to check'}).getByRole('button',{name:'Price check'}).click();await p.waitForTimeout(400);
console.log('PRICE CHECK',(await flat(p.locator('#sheet'))).slice(0,260));
await p.locator('#sheet').getByRole('button',{name:'Still right'}).click();await p.waitForTimeout(500);
const held=(await all()).filter(c=>c&&c.checkedAt);console.log('still right:',held.map(c=>c.name+' '+c.checkedAt));if(held.length!==1)errs.push('price check did not save "Still right"');
}
console.log('ERRS',JSON.stringify(errs));await b.close();if(errs.length)process.exit(1)})().catch(e=>{console.error('TEST FAILED',e.message);process.exit(1)});
