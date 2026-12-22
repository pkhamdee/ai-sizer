// The speed model against published results it was NOT fitted to. Fails only on a gross miss.
// Usage: node tests/benchmarks-wide.js index.html [rows]   (add "rows" to list every data point)
// Sources, all read 2026-12-22:
//  N = NVIDIA NIM benchmarking docs, https://docs.nvidia.com/nim/benchmarking/llm/1.0.0/performance.html
//      (NIM 1.3-1.8, NVIDIA's own engine, not stock vLLM; TTFT / ITL statistic not stated)
//  X = InferenceX public API, https://inferencex.semianalysis.com/api/v1/benchmarks (vLLM or SGLang, closed loop,
//      mean TTFT / TPOT; nominal 1024 or 8192 in / 1024 out with a 0.8 random range, taken here as 926 or 7340 in / 918 out)
//  S = Spheron gpu-benchmarks, https://github.com/spheronai/gpu-benchmarks data/catalog.csv (vLLM bench serve, random
//      prompts, median TPOT; its TTFT is from bursts of prompts and is not compared)
// Row: [source, model id, bytes per weight, GPU id, tensor-parallel GPUs, concurrency, input tokens, output tokens,
//       total output tok/s, TTFT ms (0 = not compared), TPOT ms (0 = not stated)]
const fs=require('fs');const h=fs.readFileSync(process.argv[2],'utf8');
const A=new Function(h.split('/*CORE-START*/')[1].split('/*CORE-END*/')[0]+';return {K,GPUS,MODELS,perf};')();
const I=926,IL=7340,O=918;
const D=[
['N','llama33-70b',1,'h100',2,1,1000,1000,53.37,82.46,18.67],['N','llama33-70b',1,'h100',2,25,1000,1000,1102.23,250.49,22.45],['N','llama33-70b',1,'h100',2,100,1000,1000,2895.49,334.23,34.21],
['N','llama33-70b',1,'h100',2,25,5000,500,623.4,688.69,38.75],['N','llama33-70b',1,'h100',2,1,20000,2000,48.8,1833.01,19.58],
['N','llama33-70b',1,'h100',4,1,1000,1000,71.26,51.01,13.99],['N','llama33-70b',1,'h100',4,25,1000,1000,1639.43,503.84,14.76],['N','llama33-70b',1,'h100',4,100,1000,1000,4421.55,613.39,22.02],
['N','llama33-70b',1,'h100',4,25,5000,500,964.48,592.2,24.78],['N','llama33-70b',1,'h100',4,1,20000,2000,68.68,941.17,14.1],
['N','llama33-70b',2,'h100',4,1,1000,1000,64.3,78.59,15.49],['N','llama33-70b',2,'h100',4,100,1000,1000,2926.44,1091.68,33.11],
['N','llama33-70b',2,'h100',8,1,1000,1000,97.06,57.63,10.25],['N','llama33-70b',2,'h100',8,100,1000,1000,3801.4,655.12,25.67],
['N','llama33-70b',2,'a100-80',8,1,1000,1000,53.91,131.21,18.44],['N','llama33-70b',2,'a100-80',8,100,1000,1000,2080.95,1625.47,46.47],['N','llama33-70b',2,'a100-80',8,25,5000,500,457.61,1362.44,52],
['N','llama33-70b',1,'h200',2,1,1000,1000,59.56,81.45,16.72],['N','llama33-70b',1,'h200',2,100,1000,1000,3273.32,332.18,30.22],['N','llama33-70b',2,'h200',2,100,1000,1000,3252.32,1158.71,29.61],
['N','llama33-70b',1,'h100',4,1,1000,1000,69.98,59.89,14.24],['N','llama33-70b',1,'h100',4,100,1000,1000,3794.76,740,25.55],
['N','llama31-8b',1,'l40s',1,1,1000,1000,71.42,44.61,13.97],['N','llama31-8b',1,'l40s',1,25,1000,1000,1302.3,617.75,18.59],['N','llama31-8b',1,'l40s',1,100,1000,1000,2869.49,777.75,34.1],['N','llama31-8b',1,'l40s',1,1,5000,500,65.86,243.92,14.72],
['N','llama31-8b',2,'l40s',1,1,1000,1000,45.23,80.75,22.05],['N','llama31-8b',2,'l40s',1,25,1000,1000,799,269.84,31.04],['N','llama31-8b',2,'l40s',1,100,1000,1000,1613.38,2752.07,58.84],
['N','llama31-8b',2,'h200',1,1,1000,1000,140.14,28.82,7.11],['N','llama31-8b',2,'h200',1,100,1000,1000,6864.22,1125.65,13.45],
['N','llama31-8b',2,'h100',1,1,1000,1000,152.84,27.36,6.52],['N','llama31-8b',2,'h100',1,100,1000,1000,5914.93,922.41,15.99],['N','llama31-8b',1,'h100',1,1,20000,2000,189.96,403.2,5.06],
['X','llama33-70b',1,'h100',2,4,I,O,220.7,121.3,17.41],['X','llama33-70b',1,'h100',2,64,I,O,2122.6,415.1,28.77],['X','llama33-70b',1,'h100',2,4,IL,O,182.6,737.5,20.62],['X','llama33-70b',1,'h100',2,16,IL,O,432.8,1284.1,34.63],
['X','llama33-70b',1,'h100',4,64,I,O,3134.5,256.4,19.51],['X','llama33-70b',1,'h100',4,32,IL,O,922.7,1068.7,32.82],['X','llama33-70b',1,'h100',8,64,I,O,3961.8,184.8,15.45],
['X','llama33-70b',1,'h200',1,4,I,O,178.5,202.8,21.47],['X','llama33-70b',1,'h200',1,64,I,O,1623.5,729.7,37.44],['X','llama33-70b',1,'h200',1,16,IL,O,313.7,2163,47.48],
['X','llama33-70b',1,'b200',1,4,I,O,234.9,122.4,16.34],['X','llama33-70b',1,'b200',1,64,I,O,2626.8,385.2,23.1],['X','llama33-70b',1,'b200',1,32,IL,O,733,1740.9,40.88],
['X','llama33-70b',1,'mi300x',1,4,I,O,147.7,276.1,26],['X','llama33-70b',1,'mi300x',1,64,I,O,1221.3,1230.9,49.71],['X','llama33-70b',1,'mi300x',1,16,IL,O,283.1,3123.2,51.76],['X','llama33-70b',1,'mi325x',1,64,I,O,1640,903.6,36.98],
['X','gpt-oss-120b',0.5,'h100',2,4,I,O,746.1,70.4,5.14],['X','gpt-oss-120b',0.5,'h100',2,64,I,O,4158.6,215,14.83],['X','gpt-oss-120b',0.5,'h100',2,4,IL,O,657.9,277.9,5.65],['X','gpt-oss-120b',0.5,'h100',2,64,IL,O,2281.9,1073.3,26.5],
['X','gpt-oss-120b',0.5,'h200',1,4,IL,O,516.7,417.6,7.15],['X','gpt-oss-120b',0.5,'h200',1,64,IL,O,1452.3,1524,41.86],
['X','gpt-oss-120b',0.5,'b200',1,4,I,O,1120.4,34.3,3.44],['X','gpt-oss-120b',0.5,'b200',1,128,I,O,9801.8,136.4,12.61],['X','gpt-oss-120b',0.5,'b200',1,64,IL,O,4120.7,469.3,14.78],
['X','gpt-oss-120b',0.5,'mi300x',1,64,I,O,1981.1,321.6,31.32],['X','gpt-oss-120b',0.5,'mi300x',1,4,IL,O,362.2,470.9,10.32],['X','gpt-oss-120b',0.5,'mi300x',1,64,IL,O,1270.2,1415.6,48.11],
['X','deepseek-v4-pro',0.5,'b200',8,1,I,O,95.3,76.2,10.42],['X','deepseek-v4-pro',0.5,'b200',8,64,I,O,2552.9,246.3,24.13],
['X','deepseek-v4-pro',1,'h200',8,1,I,O,87.4,450,10.97],['X','deepseek-v4-pro',1,'h200',8,64,I,O,1286.8,1523,47.23],['X','deepseek-v4-pro',1,'h200',8,8,IL,O,243.2,3455.3,28.76],
['X','minimax-m3',1,'h100',8,1,I,O,142,104.4,6.93],['X','minimax-m3',1,'h100',8,16,I,O,1033.2,199.9,14.99],['X','minimax-m3',1,'h200',4,64,I,O,1831.4,466.7,33.8],['X','minimax-m3',1,'h200',4,8,IL,O,475.8,915.3,15.6],
['X','qwen35-397b',2,'b200',8,4,I,O,625.5,261.7,5.94],['X','qwen35-397b',2,'b200',8,64,I,O,3618.8,538.2,16.69],['X','qwen35-397b',2,'b200',8,64,IL,O,2790.2,1134.2,21.31],['X','qwen35-397b',2,'mi300x',8,64,I,O,2227.3,663.8,27.34],
['X','qwen35-397b',0.5,'rtxp6k',4,1,IL,O,73.3,799.8,12.79],['X','qwen35-397b',0.5,'rtxp6k',4,16,IL,O,430.4,2367.2,33.75],
['S','llama33-70b',1,'rtxp6k',1,1,1000,500,19.2,0,51.68],['S','llama33-70b',1,'rtxp6k',1,8,1000,500,144.3,0,53.71],['S','llama33-70b',1,'rtxp6k',1,32,1000,500,471.8,0,60.83],
['S','llama33-70b',1,'h100',1,1,1000,500,36.9,0,26.87],['S','llama33-70b',1,'h100',1,8,1000,500,178.3,0,28.41],
['S','llama33-70b',1,'h200',1,1,1000,500,47.6,0,20.79],['S','llama33-70b',1,'h200',1,16,1000,500,604.3,0,24.43],['S','llama33-70b',1,'h200',1,64,1000,500,1489.4,0,40.84],
['S','qwen38-27b',2,'h100',1,1,1000,500,50.3,0,19.69],['S','qwen38-27b',2,'h100',1,16,1000,500,652.4,0,22.35],['S','qwen38-27b',2,'h100',1,64,1000,500,1656.1,0,36.2],
['S','qwen38-27b',2,'rtxp6k',1,1,1000,500,27.1,0,36.65],['S','qwen38-27b',2,'rtxp6k',1,64,1000,500,891.2,0,68.68],
['S','qwen38-27b',1,'rtxp6k',1,1,1024,512,45,0,21.8],['S','qwen38-27b',1,'rtxp6k',1,64,1024,512,1266,0,46.2],['S','qwen38-27b',0.5,'rtxp6k',1,1,1024,512,68,0,14.4],['S','qwen38-27b',0.5,'rtxp6k',1,64,1024,512,1183,0,46.6]
];
// Closed loop: c requests always in flight on one Replica of tp GPUs.
function replay(model,gpu,tp,c,inTok,outTok,bpp){
  const L={tp,pp:1,frac:1,g:tp,crossNode:false},at=T=>A.perf(model,gpu,L,c,{inTok,outTok,bpp,ttftTarget:T,tpotTarget:0,cachedPct:0});
  let T=1;for(let i=0;i<200;i++){const p=at(T),t2=p.ttft+outTok*p.tpot;if(Math.abs(t2-T)<1e-7)break;T=(T+t2)/2;}
  const p=at(T);return {tps:c*outTok/(p.ttft+outTok*p.tpot),ttft:p.ttft*1000,tpot:p.tpot*1000};}
const rows=D.map(([src,mid,bpp,gid,tp,c,i,o,tps,ttft,tpot])=>{const m=A.MODELS.find(x=>x.id===mid),g=A.GPUS.find(x=>x.id===gid);if(!m||!g)throw new Error('not in the catalog: '+mid+' '+gid);
  const r=replay(m,g,tp,c,i,o,bpp);return {src,mid,bpp,gid,tp,c,i,o,moe:m.activeB!==m.paramsB,e:{tps:Math.log(r.tps/tps),ttft:ttft?Math.log(r.ttft/ttft):null,tpot:tpot?Math.log(r.tpot/tpot):null},r,tps,ttft,tpot};});
const pc=x=>(x>=0?'+':'')+((Math.exp(x)-1)*100).toFixed(0)+'%';
if(process.argv[3]==='rows')for(const r of rows)console.log(r.src,r.mid.padEnd(16),(r.bpp+'B').padEnd(5),(r.tp+'x'+r.gid).padEnd(10),('c='+r.c).padEnd(6),(r.i+'/'+r.o).padEnd(11),'tok/s',String(Math.round(r.tps)).padStart(5),'→',String(Math.round(r.r.tps)).padStart(5),pc(r.e.tps).padStart(6),' TPOT',pc(r.e.tpot??0).padStart(6),' TTFT',r.e.ttft===null?'     –':pc(r.e.ttft).padStart(6));
const stat=(name,f)=>{const g=rows.filter(f);const col=k=>{const v=g.map(r=>r.e[k]).filter(x=>x!==null);if(!v.length)return '       –        ';const mean=v.reduce((a,b)=>a+b,0)/v.length,miss=v.reduce((a,b)=>a+Math.abs(b),0)/v.length;return (pc(mean).padStart(6)+' ±'+(miss*100).toFixed(0)+'%').padEnd(16);};
  console.log(name.padEnd(34),String(g.length).padStart(3),'  ',col('tps'),col('tpot'),col('ttft'));};
console.log('tool compared with measured: bias ± typical miss'.padEnd(34),'  n','  ','tok/s'.padEnd(16),'TPOT'.padEnd(16),'TTFT');
stat('all',()=>true);
stat('vLLM / SGLang (X, S)',r=>r.src!=='N');stat('NVIDIA NIM (N)',r=>r.src==='N');
stat('dense Models',r=>!r.moe);stat('mixture-of-experts Models',r=>r.moe);
stat('one request at a time',r=>r.c===1);stat('4 to 32 at once',r=>r.c>1&&r.c<=32);stat('64 or more at once',r=>r.c>=64);
stat('short prompts (about 1,000)',r=>r.i<3000);stat('long prompts (5,000 and more)',r=>r.i>=3000);
stat('FP16 / BF16',r=>r.bpp===2);stat('8-bit',r=>r.bpp===1);stat('4-bit',r=>r.bpp===0.5);
stat('1 GPU',r=>r.tp===1);stat('TP 2',r=>r.tp===2);stat('TP 4',r=>r.tp===4);stat('TP 8',r=>r.tp===8);
for(const g of [...new Set(rows.map(r=>r.gid))])stat('GPU '+g,r=>r.gid===g);
const miss=f=>{const v=rows.filter(f).map(r=>r.e.tps);return [v.reduce((a,b)=>a+b,0)/v.length,v.reduce((a,b)=>a+Math.abs(b),0)/v.length];};
const [dense,dmiss]=miss(r=>!r.moe),[moe]=miss(r=>r.moe);
if(Math.abs(dense)>0.4){process.exitCode=1;console.log('FAIL dense Models: throughput is off by more than 40% against the independent results');}
else console.log('ok   dense Models within 40% of '+rows.filter(r=>!r.moe).length+' independent results (bias '+pc(dense)+', typical miss '+(dmiss*100).toFixed(0)+'%). KNOWN GAP, not failed: mixture-of-experts throughput '+pc(moe)+', and TTFT at high concurrency is too low');
