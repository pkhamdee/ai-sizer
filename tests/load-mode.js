// The Load section: sized from requests per second by default, or from users and ratio.
const fs=require('fs');const h=fs.readFileSync(process.argv[2],'utf8');
const script=h.split('<script>')[1].split('</script>')[0];
function open(hash){
 const els={},handlers={};
 const el=id=>{if(els[id])return els[id];
  const m=h.match(new RegExp('<(input|select)[^>]*id="'+id+'"[^>]*>'));
  const e={id,_html:'',type:m&&/type="checkbox"/.test(m[0])?'checkbox':'text',tagName:m?m[1].toUpperCase():'DIV',checked:false,hidden:false,disabled:false,textContent:'',dataset:{},options:[],
   classList:{toggle(){}},setAttribute(){},addEventListener(t,f){(handlers[id+':'+t]=handlers[id+':'+t]||[]).push(f)},insertAdjacentHTML(){},querySelectorAll(){return []},querySelector(){return null},closest(){return null},children:[],focus(){},
   set innerHTML(v){this._html=v;const o=[...v.matchAll(/<option value="([^"]*)"/g)].map(x=>({value:x[1]}));if(o.length){this.options=o;if(!o.some(x=>x.value===this.value))this.value=o[0].value;}},get innerHTML(){return this._html}};
  let val='';Object.defineProperty(e,'value',{get:()=>val,set:x=>{val=String(x)}});   // like a real input
  if(m){const v=m[0].match(/ value="([^"]*)"/);if(v)e.value=v[1];}
  if(m&&m[1]==='select'){const blk=h.slice(h.indexOf(m[0]));const o=[...blk.slice(0,blk.indexOf('</select>')).matchAll(/<option value="([^"]*)"/g)].map(x=>({value:x[1]}));if(o.length){e.options=o;e.value=o[0].value;}}
  return els[id]=e;};
 const loc={hash,href:''};
 const g={document:{getElementById:el,querySelectorAll:()=>[],querySelector:()=>null,documentElement:{dataset:{}}},location:loc,history:{replaceState(a,b,u){loc.hash=u}},
  window:{addEventListener(){},print(){}},localStorage:{getItem(){return null},setItem(){}},matchMedia:()=>({matches:false}),navigator:{}};
 new Function(...Object.keys(g),script)(...Object.values(g));
 return {el,loc,set(id,v){el(id).value=String(v);for(const f of handlers['form:input'])f({target:el(id)});},
  text(){return el('results').innerHTML.replace(/<[^>]+>/g,' ')},
  gpus(){const m=this.text().match(/([\d,]+) × (NVIDIA|AMD)/);return m?+m[1].replace(/,/g,''):null;},
  conc(){const m=el('derivedLoad').innerHTML.match(/Concurrent Requests: <b>([\d,]+)/);return m?+m[1].replace(/,/g,''):null;}};
}
let bad=0;const eq=(got,want,name)=>{const ok=JSON.stringify(got)===JSON.stringify(want);console.log((ok?'ok   ':'FAIL ')+name+(ok?'':` — got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`));if(!ok){bad++;process.exitCode=1;}};
const old='#gpu=rtxp6k&model=qwen36-35b-a3b&prec=8bit&users=10000&conc=0.2&preset=rag&in=64000&out=400&ttft=1&tpot=50&head=20';

// A new page sizes from requests per second.
const p=open('');
eq([p.el('load').value,p.el('rps').value,p.conc(),p.el('fConc').hidden,p.el('rpsWarn').hidden],['rate','6.25',100,true,true],'a new page sizes from 6.25 requests per second (100 Concurrent Requests)');
const base=p.gpus();const u=open('#load=users');
eq([u.el('load').value,u.conc(),u.gpus()],['users',100,base],'the default rate gives the same Sizing as 1,000 users at 10%');
const seen=[],cc=[];for(const o of [300,800,2000,4000]){p.set('out',o);seen.push(p.gpus());cc.push(p.conc());}
eq(seen.every((g,i)=>g!==null&&(!i||g>=seen[i-1])),true,'longer output never lowers the GPU count: '+seen.join(' → '));
eq(cc,[100,257,632,1257],'longer output raises Concurrent Requests');
p.set('rps','');eq([/Fix the highlighted inputs/.test(p.text()),p.gpus()],[true,null],'an empty rate asks for a number, it is not guessed');

// Links from before the choice existed keep their results.
const a=open(old);
eq([a.el('load').value,a.el('rps').value,a.gpus(),a.el('rpsWarn').hidden,a.el('fRps').hidden],['users','',8,false,true],'an old link without a rate opens on users and ratio, unchanged, with the warning');
a.set('out',2000);eq(a.gpus(),4,'(users and ratio still counts longer output as less traffic)');
const b=open(old.replace('out=400','out=2000')+'&rps=0.95');
eq([b.el('load').value,b.gpus()],['rate',8],'an old link with a rate opens on requests per second');

// Switching converts the load once, on request.
const s=open(old);s.set('load','rate');
eq([s.el('rps').value,s.conc(),s.gpus(),s.el('rpsWarn').hidden],['0.9523',20,8,true],'switching to requests per second starts from the rate the users implied');
s.set('out',2000);eq(s.gpus(),8,'and then longer output keeps 8 GPUs');
const again=open(s.loc.hash);eq([again.el('load').value,again.el('rps').value,again.gpus()],['rate','0.9523',8],'the choice is kept in the shared link');
s.set('rps','3');s.set('load','users');s.set('load','rate');eq(s.el('rps').value,'3','a rate you typed is kept when you switch back and forth');
s.set('load','users');eq([s.el('fConc').hidden,s.el('rpsWarn').hidden,s.conc()],[false,false,20],'switching back sizes from users and ratio again');

// Other Workload types are left alone.
const e=open('#mode=embed&model=bge-m3');eq(e.gpus()!==null,true,'embedding Workloads still size');
