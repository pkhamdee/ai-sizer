// Calibration fit: after fitting, the replay must match the measurement it was fitted to,
// and fitting must leave the calibration table as it found it.
const fs=require('fs');const h=fs.readFileSync(process.argv[2],'utf8');
const core=h.split('/*CORE-START*/')[1].split('/*CORE-END*/')[0];
const A=new Function(core+';return {GPUS,MODELS,fitCalibration,CALIBRATION};')();
const M=id=>A.MODELS.find(m=>m.id===id),G=id=>A.GPUS.find(g=>g.id===id);
let bad=0;
const cases=[
  ['throughput only',{model:M('llama31-8b'),gpu:G('h100'),tp:1,c:64,inTok:1024,outTok:1024,bpp:2,tps:4040},['tps']],
  ['throughput and TTFT',{model:M('llama31-8b'),gpu:G('h100'),tp:1,c:1,inTok:1024,outTok:1024,bpp:2,tps:158,ttft:0.035},['tps','ttft']],
  ['all three',{model:M('qwen38-27b'),gpu:G('l40s'),tp:2,c:16,inTok:2000,outTok:500,bpp:2,tps:350,tpot:0.045,ttft:0.6},['tpot','ttft']],
  ['TPOT and throughput',{model:M('llama33-70b'),gpu:G('h100'),tp:4,c:32,inTok:1000,outTok:300,bpp:2,tps:900,tpot:0.03},['tps']]];
for(const [label,m,checks] of cases){
  const f=A.fitCalibration(m);
  const errs=checks.map(k=>Math.abs(f.after[k]/m[k]-1));
  const ok=errs.every(e=>e<0.03)&&f.decode>0&&f.prefill>0;
  if(!ok)bad++;
  console.log((ok?'ok   ':'FAIL ')+label.padEnd(22)+checks.map((k,i)=>`${k} off by ${(errs[i]*100).toFixed(1)}%`).join(', '));
}
if(Object.keys(A.CALIBRATION).length){bad++;console.log('FAIL fitting left entries in the calibration table');}
console.log(bad?'FAIL calibration':'ok   calibration fits match their measurements');
if(bad)process.exitCode=1;
