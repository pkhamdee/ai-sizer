const fs=require('fs');const h=fs.readFileSync(process.argv[2],'utf8');
const script=h.split('<script>')[1].split('</script>')[0];
const els={};
function el(id){ if(els[id])return els[id];
  const m=h.match(new RegExp('<(input|select)[^>]*id="'+id+'"[^>]*>'));
  const e={id,_html:'',value:'',type:m&&/type="checkbox"/.test(m[0])?'checkbox':'text',tagName:m?m[1].toUpperCase():'DIV',checked:false,hidden:false,textContent:'',dataset:{},options:[],
    classList:{toggle(){}},setAttribute(){},addEventListener(){},insertAdjacentHTML(){},querySelectorAll(){return []},querySelector(){return null},children:[],focus(){},
    set innerHTML(v){this._html=v;const o=[...v.matchAll(/<option value="([^"]*)"/g)].map(x=>({value:x[1]}));if(o.length){this.options=o;this.value=o[0].value;}},get innerHTML(){return this._html}};
  if(m){const v=m[0].match(/ value="([^"]*)"/);if(v)e.value=v[1];}
  if(m&&m[1]==='select'){const blk=h.slice(h.indexOf(m[0]));const inner=blk.slice(0,blk.indexOf('</select>'));const o=[...inner.matchAll(/<option value="([^"]*)"/g)].map(x=>({value:x[1]}));if(o.length){e.options=o;e.value=o[0].value;}}
  return els[id]=e;}
global.document={getElementById:el,querySelectorAll:()=>[],querySelector:()=>null,documentElement:{dataset:{}}};
global.location={hash:process.argv[3]||'',href:''};global.history={replaceState(){}};
global.window={addEventListener(){},print(){}};global.localStorage={getItem(){return null},setItem(){}};
global.matchMedia=()=>({matches:false});global.navigator={};
new Function(script)();
const out=els.results.innerHTML;
const clean=out.replace(/TEI or Infinity|Infinity Fabric/g,'');
const bad=/undefined|NaN|Infinity/.test(clean);
console.log((bad?'FAIL':'ok  ')+' '+(process.argv[3]||'(defaults)')+' — '+out.length+' chars');
if(bad){const m=clean.match(/.{0,80}(undefined|NaN|Infinity).{0,40}/);console.log('   near: '+(m?m[0].replace(/<[^>]+>/g,' '):''));process.exitCode=1;}
if(process.argv[4]==='--text')
console.log(out.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').slice(0,200000));
