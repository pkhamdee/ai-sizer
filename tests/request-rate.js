// Sizing from requests per second: the rate stays put, so longer output can only need more GPUs.
const fs=require('fs');const h=fs.readFileSync(process.argv[2],'utf8');
const core=h.split('/*CORE-START*/')[1].split('/*CORE-END*/')[0];
const A=new Function(core+';return {K,GPUS,MODELS,sizeCluster,perf,requestSeconds,atRate};')();
const fails={};let n=0,feasible=0;const fail=(k,d)=>(fails[k]=fails[k]||[]).push(d);
const outs=[10,50,200,400,1000,4000];
const base={mode:'inf',redundancy:false,cachedPct:0,parallel:'auto',tpotTarget:0.05};
const size=(inp,g)=>A.sizeCluster({...inp,...A.atRate(inp,inp.rps)},g);
const gpus=r=>r.feasible?r.gpus:Infinity;
for(const model of A.MODELS.filter(m=>!m.kind))for(const g of A.GPUS)for(const rps of [0.02,0.3,5,80])for(const inTok of [1000,64000])for(const [ttftTarget,headroomPct,sharing,extra] of [[1,20,'none',{}],[3,0,'mig',{}],[3,20,'none',{disagg:true}]]){
 let prev=0,prevOut=0;
 for(const outTok of outs){
  const inp={...base,...extra,model,bpp:2,rps,inTok,outTok,ttftTarget,headroomPct,sharing},r=size(inp,g);n++;
  const tag=`${model.id} on ${g.id} rps=${rps} in=${inTok} out=${outTok} ttft=${ttftTarget} ${sharing} ${JSON.stringify(extra)}`;
  if(gpus(r)<prev)fail('longer output needs fewer GPUs',`${tag}: ${prevOut}->${outTok} tokens, ${prev}->${gpus(r)} GPUs`);
  prev=gpus(r);prevOut=outTok;
  if(!r.feasible)continue;feasible++;
  if(r.tpot>inp.tpotTarget*1.0001)fail('TPOT over target',tag);
  if(r.ttft>ttftTarget*1.0001)fail('TTFT over target',tag);
  if(r.replicas*r.batchPerReplica<r.demand)fail('capacity below design load',tag);
  if(r.weightsGB+r.batchPerReplica*r.kvReqGB>r.usableGB*1.0001)fail('memory over VRAM',tag);
  if(Math.abs(r.peakOutTokS-rps*outTok)>1e-6*rps*outTok)fail('output demand is not rate x output tokens',tag);
  for(const k of ['ttft','tpot','capacityOutTokS','powerKW'])if(!isFinite(r[k]))fail('non-finite '+k,tag);
 }
}
// More requests per second never need fewer GPUs, and a GPU Count Override reports what it can carry.
for(const model of A.MODELS.filter(m=>!m.kind))for(const g of A.GPUS){let prev=0;
 for(const rps of [0.05,0.5,2,10,50]){const inp={...base,model,bpp:2,rps,inTok:4000,outTok:400,ttftTarget:1,headroomPct:20,sharing:'none'},r=size(inp,g);
  if(gpus(r)<prev)fail('more requests need fewer GPUs',`${model.id} on ${g.id} rps=${rps}`);prev=gpus(r);
  if(!r.feasible)continue;
  const same=size({...inp,gpuCount:r.gpus},g);if(!same.feasible||same.infShort)fail('override at the sized count falls short',`${model.id} on ${g.id} rps=${rps}`);}}
console.log(`ran ${n} sizings (${feasible} feasible)`);
const keys=Object.keys(fails);if(!keys.length)console.log('ok   request rate: no violations');else process.exitCode=1;
for(const k of keys){console.log(`FAIL ${k}: ${fails[k].length}`);for(const d of fails[k].slice(0,3))console.log('   '+d);}
