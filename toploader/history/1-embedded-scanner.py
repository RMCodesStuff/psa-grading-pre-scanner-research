import re,sys
src=open('../../../scanner/index.html').read()
def rep(old,new,count=1):
    global src
    n=src.count(old)
    if n!=count: sys.exit(f'anchor count {n} for: {old[:70]!r}')
    src=src.replace(old,new)

# 1. title
rep('<title>Card Pre-Grade Scanner</title>','<title>Pre-grade scan</title>')
# 2. embed CSS
rep('</style><script>new MutationObserver','''/* Inside Toploader: a bar with Back and Save, no page header or long reference. */
.ebar{display:none}
body.embed .ebar{display:flex;position:sticky;top:0;z-index:30;align-items:center;gap:10px;padding:10px max(4vw,12px);background:var(--bg);border-bottom:1px solid var(--line)}
.ebar .et{flex:1;display:grid;line-height:1.2}.ebar .et small{font-size:13px;color:var(--mute)}.ebar .et b{font:600 20px "Barlow Condensed","Arial Narrow",sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.emsg{margin:0;padding:10px max(4vw,12px);background:var(--accsoft);font-size:15px}.emsg[hidden]{display:none}
body.embed header.head,body.embed section.ref,body.embed #sampleNote{display:none}
body.embed .tool{padding-top:16px}
@media(max-width:600px){body.embed .ebar .btn{padding:0 12px}.ebar .et b{font-size:18px}}
</style><script>new MutationObserver''')
# 3. embed bar markup
rep('</script></head><body>\n','''</script></head><body>
<div class="ebar" id="ebar"><button class="btn" id="eClose" type="button" aria-label="Back to the card">&larr; Back</button><div class="et"><small>Pre-grade scan</small><b id="eName">Your card</b></div><button class="btn primary" id="eSave" type="button" disabled>Save to card</button></div>
<p class="emsg" id="eMsg" hidden></p>
''')
# 4. EMBED flag after S defined
rep("if(!PRIOR[S.history])S.history='fresh';","if(!PRIOR[S.history])S.history='fresh';\nconst EMBED=window.parent!==window&&/embed/.test(location.hash);const pgNew={front:null,back:null};")
# 5. loadSide: blobs have no name; keep the card title in embed mode; remember photos added here
rep("async function loadSide(which,file){","async function loadSide(which,file,fromCard){")
rep("if(which==='front'||!S.name)S.name=file.name.replace(/\\.[a-z0-9]+$/i,'');S.side=which;",
    "if(!EMBED&&(which==='front'||!S.name))S.name=(file.name||'').replace(/\\.[a-z0-9]+$/i,'');if(EMBED&&!fromCard)pgNew[which]=file;S.side=which;")
# 6. claude sample only outside embed (inside, the parent page lends its own)
rep("(async()=>{try{if(!window.claude||!claude.use)return;","(async()=>{try{if(EMBED||!window.claude||!claude.use)return;")
# 7. start-up: sample card outside, wait for the card's photos inside
rep("(async()=>{busy(true);await tick();try{S.front=build('front',genSample('front'));S.back=build('back',genSample('back'));}catch(e){toast('The sample card failed to load. Add your own photo to start.');console.error(e)}busy(false);renderAll()})();",
r"""if(!EMBED)(async()=>{busy(true);await tick();try{S.front=build('front',genSample('front'));S.back=build('back',genSample('back'));}catch(e){toast('The sample card failed to load. Add your own photo to start.');console.error(e)}busy(false);renderAll()})();
else{
 // Toploader opens this page in a frame: it sends the card's photos, lends its Claude access, and keeps the result.
 document.body.classList.add('embed');S.sample=false;S.name='Your card';busy(true);
 const post=m=>{try{window.parent.postMessage(m,'*')}catch(e){}};
 const pend=new Map();let seq=0;
 const proxy={limits:async()=>({images:{maxCount:aiMax}}),json:(prompt,o={})=>new Promise((res,rej)=>{const id=++seq;pend.set(id,{res,rej});post({type:'pg:ai',id,prompt:String(prompt),images:o.images||[]});
  if(o.signal)o.signal.addEventListener('abort',()=>{if(!pend.has(id))return;pend.delete(id);post({type:'pg:ai-cancel',id});rej({code:'cancelled'})},{once:true})})};
 const msg=t=>{const e=$('#eMsg');e.textContent=t||'';e.hidden=!t};
 const syncSave=()=>{$('#eSave').disabled=!S.front;$('#eSave').textContent=pgNew.front||pgNew.back?'Save with new photos':'Save to card'};
 const r3=v=>Math.round((+v||0)*1000)/1000;
 const cen=c=>c?{lr:+(+c.lr).toFixed(1),tb:+(+c.tb).toFixed(1),okLR:!!c.okLR,okTB:!!c.okTB}:null;
 $('#eClose').onclick=()=>post({type:'pg:close'});
 $('#eSave').onclick=()=>{if(!S.front)return;const R=result(),P=R.P;let p7=0;for(const g of GR)if(g<8)p7+=P[g]||0;
  $('#eSave').disabled=true;msg('Saving…');
  post({type:'pg:save',result:{lo:R.lo,mid:R.mid,hi:R.hi,conf:r3(R.conf),odds:{'10':r3(P[10]),'9':r3(P[9]),'8':r3(P[8]),'7':r3(p7)},
   front:cen(centering(S.front)),back:S.back?cen(centering(S.back)):null,history:S.history,checks:[...S.checks],
   drivers:[...document.querySelectorAll('#drivers li')].slice(0,3).map(li=>li.textContent.trim()).filter(Boolean),ai:S.ai&&S.ai.summary?String(S.ai.summary):''},
   photos:{front:pgNew.front,back:pgNew.back}})};
 window.addEventListener('message',async e=>{if(e.source!==window.parent)return;const m=e.data||{};
  if(m.type==='pg:init'){
   if(m.theme==='dark'||m.theme==='light')document.documentElement.setAttribute('data-theme',m.theme);
   S.name=String(m.title||'Your card').slice(0,120);$('#eName').textContent=S.name;
   if(m.history&&PRIOR[m.history]){S.history=m.history;$('#hist').value=m.history}
   if(m.ai){sample=proxy;aiMax=Math.max(1,Math.min(4,+m.ai.max||1));$('#aiBox').hidden=false}
   busy(false);
   if(m.front)await loadSide('front',m.front,true);
   if(m.back)await loadSide('back',m.back,true);
   setSide(S.front&&!S.back&&m.front?'front':S.front?'front':'front');renderAll();syncSave();
   msg(!m.front?'This card has no photo yet. Add the front, then the back.':!m.back?'Scanning the front photo. Add a back photo for a fuller read: PSA grades the back too.':'');
  }else if(m.type==='pg:ai-res'){const p=pend.get(m.id);if(!p)return;pend.delete(m.id);if(m.error)p.rej(m.error);else p.res(m.result)}
  else if(m.type==='pg:error'){msg(String(m.text||'Could not save.'));syncSave()}
 });
 const fileIn=$('#file');fileIn.addEventListener('change',()=>setTimeout(syncSave,0));
 const obs=new MutationObserver(syncSave);obs.observe($('#busy'),{attributes:true});
 post({type:'pg:ready'});
}""")
open('pregrade.html','w').write(src)
print('ok',len(src))
