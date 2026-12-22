// Longer output must not shrink the reported case, and a lone Replica must survive two prompts at once.
const fs=require('fs');const h=fs.readFileSync(process.argv[2],'utf8');
const core=h.split('/*CORE-START*/')[1].split('/*CORE-END*/')[0];
const A=new Function(core+';return {K,GPUS,MODELS,PRECISIONS,PRESETS,sizeOne,perf};')();
let failed=0;const check=(ok,name,detail)=>{console.log((ok?'ok   ':'FAIL ')+name+(ok?'':' — '+detail));if(!ok){failed++;process.exitCode=1;}};
const base={bpp:2,concurrent:2,headroomPct:20,inTok:64000,outTok:200,cachedPct:0,ttftTarget:1,tpotTarget:0.05,parallel:'auto',sharing:'none'};
const model=A.MODELS.find(m=>m.id==='qwen36-35b-a3b'),gpu=A.GPUS.find(g=>g.id==='rtxp6k');

// Reported case: 200 -> 400 output tokens went from 4 GPUs to 2.
const outs=[50,100,200,300,400,800,1600,3200];
for(const headroomPct of [0,20]){
 const got=outs.map(outTok=>{const r=A.sizeOne({...base,model,headroomPct,outTok},gpu);return r.feasible?r.gpus:Infinity;});
 check(got.every((g,i)=>!i||g>=got[i-1]),`64,000-token input, ${headroomPct}% Headroom: longer output never needs fewer GPUs`,outs.map((o,i)=>o+':'+got[i]).join(' '));
}

// Across the catalog: two prompts arriving together on a lone Replica both meet the TTFT target.
let n=0;const bad=[];
for(const m of A.MODELS.filter(x=>!x.kind))for(const g of A.GPUS)for(const inTok of [1000,8000,64000])for(const outTok of [200,2000])for(const concurrent of [1,2,20]){
 const inp={...base,model:m,inTok,outTok,concurrent},r=A.sizeOne(inp,g);
 if(!r.feasible||r.replicas>1||concurrent<2)continue;
 n++;const p=A.perf(m,g,r.layout,r.opBatch,inp),second=A.K.BASE_TTFT_S+p.step+2*p.prefill;
 if(second>inp.ttftTarget*1.0001)bad.push(`${m.id} on ${g.id} in=${inTok} out=${outTok} conc=${concurrent}: ${second.toFixed(2)} s`);
}
check(n>0&&!bad.length,`two prompts at once meet TTFT on a lone Replica (${n} sizings)`,`${bad.length} of ${n} miss, e.g. ${bad[0]}`);

// One request at a time cannot collide with another, so the rule must not add GPUs there.
const one=A.sizeOne({...base,model,concurrent:1,headroomPct:0,outTok:400},gpu);
check(one.feasible&&one.gpus===2,'a single Concurrent Request is not charged for a burst',`gpus=${one.gpus}`);
