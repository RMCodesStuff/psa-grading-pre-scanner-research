const { chromium } = require('playwright');const fs=require('fs'),path=require('path');
const ROOT=__dirname+'/../toploader',OUT=__dirname+'/out',W=+process.argv[2]||1280,H=W<500?844:900,TAG=W<500?'m':'d',FLOW=process.argv[3];
const cards=JSON.parse(fs.readFileSync(process.env.VAULT||__dirname+'/sample-vault.json'));
fs.mkdirSync(OUT,{recursive:true});
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:W,height:H},timezoneId:'UTC'});
await ctx.route('**/*',async r=>{const u=new URL(r.request().url());if(u.hostname!=='tl.test')return r.abort();
 let p=path.join(ROOT,decodeURIComponent(u.pathname));if(u.pathname==='/')p=path.join(ROOT,'index.html');if(u.pathname==='/blank')return r.fulfill({status:200,contentType:'text/html',body:'<p>x'});
 if(!fs.existsSync(p))return r.fulfill({status:404,body:'nf'});
 const ct=p.endsWith('.html')?'text/html':p.endsWith('.jpg')?'image/jpeg':p.endsWith('.json')?'application/json':'application/octet-stream';r.fulfill({status:200,contentType:ct,body:fs.readFileSync(p)})});

if(FLOW==='d'){await ctx.addInitScript(()=>{const page='PSA Certification Verification Cert Number 99887766 Item Grade GEM MT 10 Year 2026 Brand Pokemon 30th Celebration Subject MEW ex Card Number 152 PSA Population 512 Population Higher 0 '.repeat(8);window.__calls=[];
 const sample={limits:async()=>({images:{maxCount:4,mediaTypes:['image/jpeg']}}),json:async p=>{window.__calls.push(String(p).slice(0,60));return {found:!window.__nf,cert:'99887766',subject:window.__wrong?'PIKACHU':'MEW ex',grade:'GEM MT 10',year:2026,population:512,popHigher:0}}};
 const mcp={listTools:async()=>({servers:[{server:window.__srv||'host:claude_browser',tools:[]}]}),callTool:async(s,tool,i)=>{window.__calls.push(tool+' '+(i.url||''));return tool==='get_page_text'?{content:[{type:'text',text:page}]}:{structuredContent:{tabId:7}}}};
 window.claude={use:async n=>n==='sample'?sample:n==='mcp'?mcp:null}})}
const p=await ctx.newPage();p.setDefaultTimeout(4000);const errs=[];p.on('pageerror',e=>errs.push('page: '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/404|ERR_FAILED/.test(m.text()))errs.push('console: '+m.text())});
await p.goto('http://tl.test/blank');
await p.evaluate(async cs=>{const db=await new Promise(res=>{const q=indexedDB.open('toploader',1);q.onupgradeneeded=()=>q.result.createObjectStore('docs');q.onsuccess=()=>res(q.result)});const os=db.transaction('docs','readwrite').objectStore('docs');cs.forEach(c=>os.put(c,'cards/'+c.id));await new Promise(r=>os.transaction.oncomplete=r);db.close()},cards);
const get=async k=>p.evaluate(async k=>{const db=await new Promise(res=>{const q=indexedDB.open('toploader',1);q.onsuccess=()=>res(q.result)});const v=await new Promise(res=>{const r=db.transaction('docs').objectStore('docs').get(k);r.onsuccess=()=>res(r.result)});db.close();return v},k);
const all=async()=>p.evaluate(async()=>{const db=await new Promise(res=>{const q=indexedDB.open('toploader',1);q.onsuccess=()=>res(q.result)});const v=await new Promise(res=>{const r=db.transaction('docs').objectStore('docs').getAll();r.onsuccess=()=>res(r.result)});db.close();return v});
const shot=async n=>{await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(120);return p.screenshot({path:`${OUT}/${TAG}_${n}.png`,fullPage:true})};
const toast=async()=>(await p.locator('#toast').textContent().catch(()=>''))||'';
const flat=async l=>(await l.innerText()).replace(/\n+/g,' | ');

const card=(await all()).find(c=>c&&c.name==='Jirachi ex');
const put=async c=>p.evaluate(async c=>{const db=await new Promise(res=>{const q=indexedDB.open('toploader',1);q.onsuccess=()=>res(q.result)});const os=db.transaction('docs','readwrite').objectStore('docs');os.put(c,'cards/'+c.id);await new Promise(r=>os.transaction.oncomplete=r);db.close()},c);
const pg=(o,lo,mid,hi)=>({lo,mid,hi,conf:.6,odds:o,at:'2026-12-21',history:'fresh'});
if(FLOW==='c'){
 const cs=await all(),by=(n,num)=>cs.find(c=>c&&c.name===n&&String(c.number).startsWith(num));
 const vic=by('Victini','012'),zor=by('Zoroark','062'),typ=by('Typhlosion','17');
 await put({...card,pregrade:pg({10:.35,9:.45,8:.15,7:.05},8,9,10)});await put({...zor,pregrade:pg({10:.02,9:.2,8:.5,7:.28},7,8,9),qty:3});await put({...vic,grading:{stage:'stack',at:'2026-12-21'},pregrade:pg({10:.2,9:.5,8:.2,7:.1},8,9,10)});await put({...typ,grading:{stage:'stack',at:'2026-12-21'}});
 await p.emulateMedia({colorScheme:'dark'});
 await p.goto('http://tl.test/index.html#grading');await p.waitForTimeout(1200);
 console.log('STACK',await flat(p.locator('.gr section').first()));
 console.log('CAND1',(await flat(p.locator('.gr section',{hasText:'Worth a look'}).locator('.gr-row').first())));
 console.log('zoroark listed (scan says it loses)?',await p.locator('.gr section',{hasText:'Worth a look'}).locator('.gr-row',{hasText:'Zoroark'}).count());
 await shot('c1_dark');
 await p.evaluate(()=>location.hash='collection');await p.waitForTimeout(400);await p.locator('#coll-q').fill('zoroark 062');await p.waitForTimeout(400);await p.locator('.tile').first().click();await p.waitForTimeout(400);
 await p.locator('#sheet .fold',{hasText:'Pre-grade scan'}).locator('summary').click();console.log('CARD',(await flat(p.locator('#sheet .fold',{hasText:'Pre-grade scan'}))).slice(0,900));
 await p.locator('#sheet').getByRole('button',{name:'Add to bulk stack'}).click();await p.waitForTimeout(600);console.log('toast',await toast());
 console.log('zoroarks',(await all()).filter(c=>c&&c.name==='Zoroark'&&String(c.number).startsWith('062')).map(c=>[c.id===zor.id?'orig':'new',c.qty||1,c.grading&&c.grading.stage]));
 await p.keyboard.press('Escape');await p.evaluate(()=>location.hash='grading');await p.waitForTimeout(500);
 await p.locator('.gr-row',{hasText:'Typhlosion'}).getByRole('button',{name:/out of the stack/}).click();await p.waitForTimeout(400);console.log('stack now',await p.locator('.gr .note').first().textContent(),'|',await toast());
}
if(FLOW==='d'){
 const mew=(await all()).find(c=>c&&c.name==='Mew ex'&&c.location==='Out for grading');await put({...mew,grading:{stage:'out',co:'PSA',sentAt:'2026-06-01',backBy:'2026-12-01'},pregrade:pg({10:.35,9:.45,8:.15,7:.05},8,9,10)});
 await p.goto('http://tl.test/index.html#vault');await p.waitForTimeout(1300);console.log('late:',(await flat(p.locator('.atts').first())).slice(0,220));
 await p.evaluate(()=>location.hash='grading');await p.waitForTimeout(500);const o=p.locator('.gr-order',{hasText:'sent Jun 1'});console.log('HEAD',await flat(o.locator('.gr-ohead')));await o.getByRole('button',{name:"It's back"}).click();await p.waitForTimeout(300);
 await p.locator('#sheet').getByLabel('Cert number').fill('99887766');await p.locator('#sheet').getByRole('button',{name:'Look up the grade'}).click();await p.waitForTimeout(3000);
 console.log('status',await p.locator('#sheet [role=status]:not(#toast)').textContent(),'| grade',await p.locator('#sheet').getByLabel('Grade',{exact:true}).inputValue(),'| value',await p.locator('#sheet').getByLabel('Value now').inputValue());console.log('calls',JSON.stringify(await p.evaluate(()=>window.__calls)));
 await p.evaluate(()=>window.__wrong=1);await p.locator('#sheet').getByRole('button',{name:'Look up the grade'}).click();await p.waitForTimeout(3000);console.log('wrong card:',await p.locator('#sheet [role=status]:not(#toast)').textContent());
 await p.evaluate(()=>window.__nf=1);await p.locator('#sheet').getByRole('button',{name:'Look up the grade'}).click();await p.waitForTimeout(3000);console.log('not found:',await p.locator('#sheet [role=status]:not(#toast)').textContent());
 await p.locator('#sheet').getByRole('button',{name:'Save'}).click();await p.waitForTimeout(500);console.log('toast',await toast());console.log('BACK',await flat(p.locator('.gr section',{hasText:'Back from grading'})));
 // memorabilia
 await p.locator('.gr-row',{hasText:'Sample Slugger'}).first().getByRole('button',{name:"It's back"}).click();await p.waitForTimeout(300);console.log('MEMO',(await flat(p.locator('#sheet'))).slice(0,260));await p.locator('#sheet').getByLabel('Certificate number').fill('AB123');await p.locator('#sheet').getByRole('button',{name:'Save'}).click();await p.waitForTimeout(500);const b=(await all()).find(c=>c&&c.cert==='AB123');console.log('ball',b.grader,b.grade,b.value,JSON.stringify(b.grading));
}
console.log('ERRS',JSON.stringify(errs));await b.close()})().catch(e=>{console.error('TEST FAILED',e.message);process.exit(1)});
