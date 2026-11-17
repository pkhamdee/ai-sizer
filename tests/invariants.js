const fs=require('fs');const h=fs.readFileSync(process.argv[2],'utf8');
const core=h.split('/*CORE-START*/')[1].split('/*CORE-END*/')[0];
const A=new Function(core+';return {K,GPUS,MODELS,PRECISIONS,PRESETS,TRAIN_METHODS,sizeCluster,sizeAll,sizeOnGpu,perf,kvGBPerRequest,isEnc};')();
let seed=12345;const rnd=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648;
const pick=a=>a[Math.floor(rnd()*a.length)];const rint=(a,b)=>Math.floor(a+rnd()*(b-a+1));
const llms=A.MODELS.filter(m=>!m.kind),encs=A.MODELS.filter(m=>m.kind);
const fails={};const fail=(k,d)=>{(fails[k]=fails[k]||[]).push(d)};
const finite=(o,path='')=>{for(const k in o){const v=o[k];if(typeof v==='number'&&!isFinite(v))return path+k;if(v&&typeof v==='object'&&!Array.isArray(v)&&k!=='gpu'&&k!=='layout'&&k!=='method'&&k!=='model'){const r=finite(v,path+k+'.');if(r)return r;}}return null};
function mk(){const mode=pick(['inf','inf','inf','train','both','embed','rerank']);const enc=A.isEnc(mode);
 const model=enc?pick(encs.filter(m=>m.kind===mode)):pick(llms);const prec=pick(A.PRECISIONS);
 const users=pick([1,5,50,500,5000,50000]),conc=pick([1,5,10,30,100]);
 return {mode,model,prec,bpp:prec.bpp,totalUsers:users,concurrencyPct:conc,concurrent:Math.max(1,Math.ceil(users*conc/100)),headroomPct:pick([0,20,50]),redundancy:rnd()<0.3,
  inTok:pick([50,1000,4000,20000]),outTok:pick([10,300,2000]),rpd:40,cachedPct:pick([0,0,60]),preset:A.PRESETS[0],ttftTarget:pick([0.3,1,5]),tpotTarget:pick([0.02,0.05,0.1]),
  parallel:pick(['auto','auto','tp','pp']),sharing:pick(['none','none','mig','timeslice']),vendor:'',gpuId:'',gpusPerNode:pick([null,null,1,2,4,8]),pools:'one',ownGpuId:'',
  gpuCount:rnd()<0.15?rint(1,40):null,
  train:{method:pick(A.TRAIN_METHODS),datasetTokens:pick([1e6,5e7,5e9]),epochs:pick([1,3]),seqLen:pick([512,2048,8192]),targetHours:pick([null,null,2,24,200]),schedule:pick(['shared','dedicated']),offpeakHours:pick([4,10,24])},
  enc:{rps:pick([0.5,20,500]),items:mode==='rerank'?pick([5,20,100]):pick([1,8]),tokens:pick([64,512,4096]),latTarget:pick([0.05,0.2,1])}};}
let n=0,feas=0;const t0=Date.now();
for(let i=0;i<6000;i++){const inp=mk();const gpu=pick(A.GPUS);let r;
 try{r=A.sizeCluster(inp,gpu);}catch(e){fail('CRASH',`${inp.mode} ${inp.model.id} ${gpu.id}: ${e.message}`);continue;}
 n++;if(!r.feasible){if(!r.reason||/undefined|NaN/.test(r.reason))fail('bad reason',`${inp.mode} ${inp.model.id} ${gpu.id}: ${r.reason}`);continue;}
 feas++;const tag=`${inp.mode} ${inp.model.id} on ${gpu.id} gpn=${inp.gpusPerNode} share=${inp.sharing} par=${inp.parallel} ovr=${inp.gpuCount} red=${inp.redundancy}`;
 const nf=finite(r);if(nf)fail('non-finite field',tag+' -> '+nf);
 const gpn=inp.gpusPerNode||gpu.node.gpus;
 if(!(r.gpus>=1)||r.gpus!==Math.round(r.gpus))fail('gpus not positive integer',tag+' gpus='+r.gpus);
 if(!(r.nodes>=1)||Math.abs(r.nodes-Math.round(r.nodes))>1e-9)fail('nodes not positive integer',tag+' nodes='+r.nodes);
 if(r.nodes*gpn<r.gpus-1e-9)fail('more GPUs than the Nodes can hold',tag+` gpus=${r.gpus} nodes=${r.nodes} gpn=${gpn}`);
 if(Math.abs(r.vramGB-r.gpus*gpu.vram)>1e-6)fail('vram mismatch',tag);
 const pw=(r.gpus*gpu.tdp+r.nodes*gpu.node.overheadW)/1000;if(Math.abs(pw-r.powerKW)>1e-6)fail('power mismatch',tag);
 const hasInf=!A.isEnc(inp.mode)&&inp.mode!=='train';
 if(hasInf&&!r.override){
  if(r.tpot>inp.tpotTarget*1.0001)fail('TPOT over target on a feasible result',tag+` tpot=${r.tpot} target=${inp.tpotTarget} queue=${r.queueWait}`);
  if(r.ttft>inp.ttftTarget*1.0001)fail('TTFT over target on a feasible result',tag+` ttft=${r.ttft}`);
  const usable=r.gpusPerReplica*gpu.vram*(1-A.K.VRAM_OVERHEAD);const need=r.weightsGB+r.batchPerReplica*r.kvReqGB;
  if(need>usable*1.0001)fail('Replica memory over VRAM',tag+` need=${need.toFixed(1)} usable=${usable.toFixed(1)}`);
  if(r.replicas*r.batchPerReplica<r.demand)fail('capacity below design load',tag+` cap=${r.replicas*r.batchPerReplica} demand=${r.demand}`);
  if(r.used!==undefined&&r.used>r.loadGpus+1e-9)fail('used exceeds load GPUs',tag);
  if(r.layout.g>gpn&&r.layout.g%gpn!==0)fail('replica straddles nodes unevenly',tag);
  if(inp.parallel==='tp'&&r.pp>1)fail('PP used with TP-only',tag);
  if(inp.parallel==='pp'&&r.tp>1)fail('TP used with PP-only',tag);
  if(r.slices&&inp.sharing==='none')fail('share used without sharing',tag);
  if(r.slices&&inp.sharing==='mig'&&r.slices>(gpu.mig||0))fail('MIG slices beyond GPU support',tag);
 }
 if(r.enc){if(r.latency>inp.enc.latTarget*1.0001)fail('encoder latency over target',tag+` lat=${r.latency}`);
  if(r.util>A.K.ENC_UTIL+0.4)fail('encoder util high',tag+' util='+r.util);
  if(r.weightsGB+A.K.ENC_WORK_GB>r.gpusPerReplica*gpu.vram*(1-A.K.VRAM_OVERHEAD)*1.0001)fail('encoder memory over share',tag);}
 if(r.train){const t=r.train;if(t.targetHours&&!r.override&&t.hours>t.targetHours*1.0001)fail('training over Time to Finish',tag+` hours=${t.hours} target=${t.targetHours}`);
  if(!(t.gpus>=t.gpusPerCopy))fail('training gpus below one copy',tag);
  if(t.gpus>r.gpus)fail('training GPUs exceed cluster',tag+` t=${t.gpus} c=${r.gpus}`);
  if(t.fixedGB+t.microBatch*t.actGB>t.gpusPerCopy*gpu.vram*(1-A.K.VRAM_OVERHEAD)*1.0001)fail('training memory over VRAM',tag);}
 // monotonicity: more load never needs fewer GPUs; looser targets never need more
 if(hasInf&&!inp.gpuCount&&inp.mode==='inf'){
  const more=A.sizeCluster(Object.assign({},inp,{concurrent:inp.concurrent*2}),gpu);
  if(more.feasible&&more.gpus<r.gpus)fail('doubling load reduced GPUs',tag+` ${r.gpus}->${more.gpus}`);
  const loose=A.sizeCluster(Object.assign({},inp,{tpotTarget:inp.tpotTarget*2,ttftTarget:inp.ttftTarget*2}),gpu);
  if(!loose.feasible)fail('loosening targets made it infeasible',tag);else if(loose.gpus>r.gpus)fail('loosening targets increased GPUs',tag+` ${r.gpus}->${loose.gpus}`);
  const lowp=A.sizeCluster(Object.assign({},inp,{bpp:inp.bpp/2}),gpu);
  if(lowp.feasible&&lowp.gpus>r.gpus)fail('halving weight bytes increased GPUs',tag+` ${r.gpus}->${lowp.gpus}`);
 }
}
console.log(`ran ${n} sizings (${feas} feasible) in ${Date.now()-t0} ms`);
const keys=Object.keys(fails);if(!keys.length)console.log('ok   invariants: no violations');else process.exitCode=1;
for(const k of keys){console.log(`\n### ${k}: ${fails[k].length}`);for(const d of fails[k].slice(0,3))console.log('   '+d);}
