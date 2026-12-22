// Editing Output tokens holds the request rate, driven through the page's own input handler.
const fs=require('fs');const h=fs.readFileSync(process.argv[2],'utf8');
const script=h.split('<script>')[1].split('</script>')[0];
function open(hash){
 const els={},handlers={};
 const el=id=>{if(els[id])return els[id];
  const m=h.match(new RegExp('<(input|select)[^>]*id="'+id+'"[^>]*>'));
  const e={id,_html:'',value:'',type:m&&/type="checkbox"/.test(m[0])?'checkbox':'text',tagName:m?m[1].toUpperCase():'DIV',checked:false,hidden:false,disabled:false,textContent:'',dataset:{},options:[],
   classList:{toggle(){}},setAttribute(){},addEventListener(t,f){(handlers[id+':'+t]=handlers[id+':'+t]||[]).push(f)},insertAdjacentHTML(){},querySelectorAll(){return []},querySelector(){return null},closest(){return null},children:[],focus(){},
   set innerHTML(v){this._html=v;const o=[...v.matchAll(/<option value="([^"]*)"/g)].map(x=>({value:x[1]}));if(o.length){this.options=o;if(!o.some(x=>x.value===this.value))this.value=o[0].value;}},get innerHTML(){return this._html}};
  if(m){const v=m[0].match(/ value="([^"]*)"/);if(v)e.value=v[1];}
  if(m&&m[1]==='select'){const blk=h.slice(h.indexOf(m[0]));const o=[...blk.slice(0,blk.indexOf('</select>')).matchAll(/<option value="([^"]*)"/g)].map(x=>({value:x[1]}));if(o.length){e.options=o;e.value=o[0].value;}}
  let val=String(e.value);Object.defineProperty(e,'value',{get:()=>val,set:x=>{val=String(x)}});   // like a real input
  return els[id]=e;};
 const loc={hash,href:''};
 const g={document:{getElementById:el,querySelectorAll:()=>[],querySelector:()=>null,documentElement:{dataset:{}}},location:loc,history:{replaceState(a,b,u){loc.hash=u}},
  window:{addEventListener(){},print(){}},localStorage:{getItem(){return null},setItem(){}},matchMedia:()=>({matches:false}),navigator:{}};
 new Function(...Object.keys(g),script)(...Object.values(g));
 return {el,loc,set(id,v){el(id).value=String(v);for(const f of handlers['form:input'])f({target:el(id)});},
  type(id,v){this.set(id,'');for(let i=1;i<=String(v).length;i++)this.set(id,String(v).slice(0,i));},
  gpus(){const m=el('results').innerHTML.replace(/<[^>]+>/g,' ').match(/([\d,]+) × (NVIDIA|AMD)/);return m?+m[1].replace(/,/g,''):null;}};
}
let bad=0;const eq=(got,want,name)=>{const ok=JSON.stringify(got)===JSON.stringify(want);console.log((ok?'ok   ':'FAIL ')+name+(ok?'':` — got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`));if(!ok){bad++;process.exitCode=1;}};
const link='#gpu=rtxp6k&model=qwen36-35b-a3b&prec=8bit&users=10000&conc=0.2&preset=rag&in=64000&out=400&ttft=1&tpot=50&head=20';
const p=open(link);
eq([p.gpus(),p.el('rps').value],[8,''],'a link without a rate opens unchanged');
const seen=[];for(const o of [800,2000,4000,8000]){p.type('out',o);seen.push(p.gpus());}
eq(seen,[8,8,12,20],'typing longer output holds the rate, so GPUs never drop');
eq(Math.abs(p.el('rps').value-20/21)<1e-4,true,'the held rate is the one before the edit');
p.type('out',400);eq(p.gpus(),8,'going back to the first output length gives the first result');
eq(p.el('conc').disabled,true,'the Concurrency Ratio is off while a rate is held');
const again=open(p.loc.hash);again.set('users',20000);eq(Math.abs(again.el('rps').value-40/21)<1e-4,true,'a held rate follows Total Users, also from a shared link');
p.set('rps','');p.set('in',64000);eq([p.gpus(),p.el('rps').value,p.el('conc').disabled],[8,'',false],'clearing the rate returns to users and ratio');
p.set('rps','3');p.set('users',50000);p.type('out',500);eq(p.el('rps').value,'3','a rate you typed is never changed');
const q=open(link);q.type('out',2000);q.set('preset','chat');eq(q.el('rps').value,'','a new preset starts from users and ratio');
const e=open(link+'&mode=embed&model=bge-m3');e.set('out',900);eq(e.el('rps').value,'','other Workload types are left alone');
