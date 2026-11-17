const fs=require('fs');const h=fs.readFileSync(process.argv[2],'utf8');
const core=h.split('/*CORE-START*/')[1].split('/*CORE-END*/')[0];
const A=new Function(core+';return {K,GPUS,MODELS,perf,layouts};')();
const over=process.argv[3]?JSON.parse(process.argv[3]):{};Object.assign(A.K,over);
const G=id=>A.GPUS.find(g=>g.id===id),M=id=>A.MODELS.find(m=>m.id===id);
// Closed loop: B requests always in flight. Returns output tok/s, TPOT, TTFT.
function replay(model,gpu,tp,B,inTok,outTok,bpp){
  const L={tp,pp:1,frac:1,g:tp,crossNode:false};let T=1;
  for(let i=0;i<60;i++){const p=A.perf(model,gpu,L,B,{inTok,outTok,bpp,ttftTarget:T,tpotTarget:0,cachedPct:0});
    const t2=p.ttft+outTok*p.tpot;if(Math.abs(t2-T)<1e-6)break;T=(T+t2)/2;}
  const p=A.perf(model,gpu,L,B,{inTok,outTok,bpp,ttftTarget:T,tpotTarget:0,cachedPct:0});
  return {tps:B*outTok/(p.ttft+outTok*p.tpot),tpot:p.tpot,ttft:p.ttft};}
const L8=M('llama31-8b'),L70=M('llama33-70b'),H=G('h100');
const rows=[];
const add=(src,label,measured,pred,unit)=>rows.push({src,label,measured,pred,unit,err:pred/measured-1});
// RunInfra (via search summary): H100 BF16 Llama 3.1 8B; lengths not stated -> 1024 in / 1024 out assumed
for(const [c,m] of [[1,158],[8,1096],[64,4040],[256,5333]]) add('RunInfra',`8B H100 c=${c} total tok/s`,m,replay(L8,H,1,c,1024,1024,2).tps,'tok/s');
add('RunInfra','8B H100 c=1 TTFT',0.035,replay(L8,H,1,1,1024,1024,2).ttft,'s');
// Winder.ai second vLLM row: H100, 8B; lengths not stated
for(const [c,m] of [[1,150],[10,1235],[50,3688]]) add('Winder',`8B H100 c=${c} total tok/s`,m,replay(L8,H,1,c,1024,1024,2).tps,'tok/s');
const lg=rows.map(r=>Math.log(r.pred/r.measured));
const gm=Math.exp(lg.reduce((a,b)=>a+b,0)/lg.length)-1, mae=lg.map(Math.abs).reduce((a,b)=>a+b,0)/lg.length;
if(process.argv[4]!=='quiet'){for(const r of rows)console.log(r.src.padEnd(11),r.label.padEnd(44),'measured',String(r.unit==='s'?(r.measured*1000).toFixed(1)+' ms':Math.round(r.measured)).padStart(9),' tool',String(r.unit==='s'?(r.pred*1000).toFixed(1)+' ms':Math.round(r.pred)).padStart(9),'  ',(r.err>=0?'+':'')+(r.err*100).toFixed(0)+'%');}
if(mae>0.2){process.exitCode=1;console.log('FAIL benchmark error above 20%');}
console.log(`n=${rows.length}  bias ${(gm*100).toFixed(0)}%  mean |log error| ${(mae*100).toFixed(0)}% (≈ typical miss)  worst ${(Math.max(...rows.map(r=>Math.abs(r.err)))*100).toFixed(0)}%`);
