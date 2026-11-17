const fs=require('fs');const h=fs.readFileSync(process.argv[2],'utf8');
let script=h.split('<script>')[1].split('</script>')[0];
const links=process.argv.slice(3);let bad=0;
for (const hash of links){
 const els={};
 function el(id){ if(els[id])return els[id];
  const m=h.match(new RegExp('<(input|select)[^>]*id="'+id+'"[^>]*>'));
  const e={id,_html:'',value:'',type:m&&/type="checkbox"/.test(m[0])?'checkbox':'text',tagName:m?m[1].toUpperCase():'DIV',checked:false,hidden:false,textContent:'',dataset:{},options:[],
   classList:{toggle(){}},setAttribute(){},getAttribute(){return null},addEventListener(){},insertAdjacentHTML(){},querySelectorAll(){return []},querySelector(){return null},children:[],focus(){},appendChild(){},
   set innerHTML(v){this._html=v;const o=[...v.matchAll(/<option value="([^"]*)"/g)].map(x=>({value:x[1]}));if(o.length){this.options=o;this.value=o[0].value;}},get innerHTML(){return this._html}};
  if(m){const v=m[0].match(/ value="([^"]*)"/);if(v)e.value=v[1];}
  if(m&&m[1]==='select'){const blk=h.slice(h.indexOf(m[0]));const inner=blk.slice(0,blk.indexOf('</select>'));const o=[...inner.matchAll(/<option value="([^"]*)"/g)].map(x=>({value:x[1]}));if(o.length){e.options=o;e.value=o[0].value;}}
  return els[id]=e;}
 global.document={getElementById:el,querySelectorAll:()=>[],querySelector:()=>null,documentElement:{dataset:{}},createElement:()=>({}),head:{appendChild(){}}};
 global.location={hash,href:''};global.history={replaceState(){},pushState(){}};
 global.window={addEventListener(){},print(){}};global.localStorage={getItem(){return null},setItem(){}};
 global.matchMedia=()=>({matches:false});global.navigator={};
 const probe='\n;globalThis.__probe=()=>{saveActive();const cur=clusterSolve(readInputs(null,false),selected);const C=cur.C;if(!C||!C.feasible)return {infeasible:C&&C.reason};return {C,plan:placeCluster(C)};};';
 new Function(script+probe)();
 const res=globalThis.__probe();
 if(res.infeasible!==undefined){console.log('INFEASIBLE',hash,res.infeasible);continue;}
 const {C,plan}=res;let ok=true;const lines=[];
 for(const p of plan.pools){const gp=p.nodes.flat().filter(s=>s.kind!=='empty').length;
  if(p.nodes.length!==p.q.nodes||(!C.short&&gp!==p.q.gpus))ok=false;
  lines.push(`   pool ${p.q.gpu.id}: totals ${p.q.gpus} GPUs / ${p.q.nodes} Nodes | drawn ${gp} GPUs / ${p.nodes.length} Nodes`);
  lines.push('   '+p.nodes.map(n=>'['+n.map(s=>s.kind==='rep'?'W'+s.w+'R'+s.rep:s.kind==='gpu'?'W'+s.w+(s.note?':'+s.note:''):s.kind==='shared'?'('+s.parts.map(x=>'W'+x.w+'='+x.frac.toFixed(2)).join('+')+')':s.kind==='empty'?'.':s.kind).join(' ')+']').join(' '));}
 lines.push('   Workload Nodes: '+Object.entries(plan.where).map(([w,s])=>'W'+w+'→'+[...s].sort((a,b)=>a-b).join(',')).join('  '));
 if(!ok)bad++;
 console.log((ok?'ok  ':'BAD ')+hash);for(const l of lines)console.log(l.slice(0,330));
 const html=els.results.innerHTML;if(!/How \d+ Workloads share/.test(html)){console.log('   (cluster picture missing)');bad++;}
 if(/undefined|NaN/.test(html.replace(/TEI or Infinity/g,''))){console.log('   undefined/NaN in page');bad++;}
}
console.log(bad?'FAIL cluster plans: '+bad+' problems':'ok   cluster plans match the totals');if(bad)process.exitCode=1;
