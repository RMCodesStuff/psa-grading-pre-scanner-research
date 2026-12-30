const fs=require('fs');
const src=fs.readFileSync(__dirname+'/index.live3.html','utf8');
const m=src.match(/<script>([\s\S]*?)<\/script>/);const mod={exports:{}};
new Function('module','exports','window','self',m[1]+'\n;return (typeof TL!=="undefined"&&TL)||module.exports').call({},mod,mod.exports,{}, {});
const TL=mod.exports.num?mod.exports:null;
if(!TL){console.log('no TL',Object.keys(mod.exports).slice(0,5));process.exit()}
const f=process.env.VAULT_EXPORT; // a private database export, not in this repo
const D=fs.readFileSync(f,'utf8').split('\n').map(l=>{const i=l.indexOf('{');if(i<0)return null;try{return JSON.parse(l.slice(i))}catch(e){return null}}).filter(Boolean).map(d=>Object.assign({},d.data,{id:d.id,_v:d.version}));
console.log('cards',D.length);
const now='2026-12-21T12:00:00Z';
const raw=D.filter(c=>!c.grader&&!c.sealed&&c.category!=='memorabilia');
let full=0;const cand=[];
raw.forEach(c=>{const i=TL.gradeInputs(c,now);if(i.raw&&i.vals['10']&&i.vals['9']){full++;cand.push({n:TL.cardTitle(c),raw:i.raw.v,nine:i.vals['9'].v,ten:i.vals['10'].v,at:i.vals['10'].at,src:i.vals['10'].src,pg:c.pregrade&&c.pregrade.mid,loc:c.location})}});
cand.sort((a,b)=>(b.ten-b.raw)-(a.ten-a.raw));
console.log('raw',raw.length,'with raw+9+10',full);cand.slice(0,30).forEach(x=>console.log(JSON.stringify(x)));
console.log('pregrades',D.filter(c=>c.pregrade).length);
console.log('slabs without cert',D.filter(c=>c.grader&&!c.cert).map(c=>[TL.cardTitle(c),c.grader,c.grade,c.value]));
const nop=D.filter(c=>!(c.photo||c.thumb||c.photoPath||c.ptcg||c.img));console.log('no photo',nop.length,'worth 20+',nop.filter(c=>c.value>=20).map(c=>TL.cardTitle(c)+' $'+c.value));
const key=c=>[c.category,TL.norm(c.name),TL.norm(c.set||c.brand),TL.normNum?TL.normNum(c.number):c.number,TL.norm(c.variant),c.year,c.grader||'',c.grade||'',c.sealed?1:0,c.serial||''].join('|');
const g={};D.forEach(c=>{(g[key(c)]=g[key(c)]||[]).push(c)});
Object.entries(g).filter(e=>e[1].length>1).forEach(([k,l])=>console.log('DUP',l.map(c=>TL.cardTitle(c)+' $'+c.value+' ['+(c.location||'')+'] cert '+(c.cert||'-')).join('  ||  ')));
const g2={};D.forEach(c=>{const k=[c.category,TL.norm(c.name),TL.norm(c.set||c.brand),String(c.number||'').split('/')[0].replace(/^0+/,''),c.grader||'',c.grade||''].join('|');(g2[k]=g2[k]||[]).push(c)});
console.log('loose dups',Object.values(g2).filter(l=>l.length>1).length);Object.values(g2).filter(l=>l.length>1).forEach(l=>console.log('LOOSE',l.map(c=>TL.cardTitle(c)+' v:'+(c.variant||'')+' $'+c.value+' ['+(c.location||'')+']').join('  ||  ').slice(0,330)));
D.filter(c=>/list(ing)? (at|for|it)|auto-?accept|auto-?decline|sell (at|plan|for)|floor/i.test(c.notes||'')).forEach(c=>console.log('PLAN',c.id,'v',c._v,c.value,c.valueSrc,c.valueAt,'::',c.notes));
console.log('fresh',JSON.stringify(TL.priceFreshness(D,'2026-12-21')));
console.log('grader list',TL.GRADERS,TL.AUTHENTICATORS);
