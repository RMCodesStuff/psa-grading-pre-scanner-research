const fs=require('fs');
function load(p){const s=fs.readFileSync(p,'utf8');const m=s.match(/<script>([\s\S]*?)<\/script>/);const mod={exports:{}};new Function('module','exports','window','self',m[1]).call({},mod,mod.exports,{},{});return mod.exports}
const O=load(__dirname+'/../toploader/history/3-base.html'),T=load(__dirname+'/../toploader/index.html');
let ok=0,bad=0;const eq=(n,a,b)=>{const A=JSON.stringify(a),B=JSON.stringify(b);if(A===B)ok++;else{bad++;console.log('FAIL',n,A,B)}};
// old gradeMath unchanged when rows carry no fee
for(let i=0;i<400;i++){const r=()=>Math.round(Math.random()*1000);const rows=['10','9','8','7'].map(g=>({g,p:r(),v:r()}));const raw=r(),f=r()/10;const a=O.gradeMath(rows,raw,f),b=T.gradeMath(rows,raw,f);eq('gm'+i,[a.ev,a.net,a.verdict,a.need10],[b.ev,b.net,b.verdict,b.need10])}
// levels
const lv=(v,b)=>T.psaLevel(v,null,b).name;
eq('lv',[lv(10),lv(10,1),lv(500,1),lv(500.01,1),lv(1000),lv(1200),lv(2500),lv(4000),lv(9000),lv(50000)],['Value','Bulk','Bulk','Standard','Standard','Priority','Express','Super Express','Premier','Premium 1']);
eq('typed table',T.psaLevel(10,T.feeTable({bulk:{fee:20}}),true).fee,20);
eq('table keeps defaults',T.feeTable({bulk:{fee:20}})[1],T.PSA_FEES[1]);
// need10 check: at the break-even chance the net is 0
{const mk=p=>{const rows=[{g:'10',p,v:1200},{g:'9',p:(1-p)*.65,v:35},{g:'8',p:(1-p)*.25,v:2},{g:'7',p:(1-p)*.1,v:1.5}];rows.forEach(x=>{x.f=T.psaLevel(x.v,null,true).fee});return T.gradeMath(rows,2,2.67)};const n=mk(.1).need10;const z=mk(n);console.log('need10',n,'net there',z.net,'fees',z.fees);eq('be',Math.abs(z.net)<1.5,true)}
eq('biz',[T.addBizDays('2026-12-18',1),T.addBizDays('2026-12-21',110)],['2026-12-21','2027-05-24']);
eq('days',T.daysBetween('2026-12-21','2027-01-01'),11);
// stages
eq('stage',[{location:'Out for grading'},{location:'Out for grading',grader:'PSA'},{grading:{stage:'stack'}},{grading:{stage:'stack'},sealed:true},{grading:{stage:'stack'},grader:'PSA',grade:'9'},{grading:{stage:'out'}},{grading:{stage:'back'},grader:'PSA'},{},{category:'memorabilia',location:'Out for grading'}].map(T.gradingStage),['out','','stack','','','out','back','','out']);
// sell signal
eq('sig',[T.sellSignal({value:999,sell:{accept:800,list:999}}).kind,T.sellSignal({value:700,sell:{accept:800,floor:600}}),T.sellSignal({value:500,sell:{accept:800,floor:600}}).kind,T.sellSignal({value:700,sell:{accept:800,at:'2026-12-01'},market:[{d:'2026-12-10',v:850}]}).by,T.sellSignal({value:700,sell:{accept:800,at:'2026-12-11'},market:[{d:'2026-12-10',v:850}]}),T.sellSignal({value:5})],['hit',null,'low','sale',null,null]);
console.log('ok',ok,'bad',bad);
process.exit(bad?1:0);
