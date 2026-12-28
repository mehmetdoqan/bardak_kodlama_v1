const fs=require('fs'),vm=require('vm');
const html=fs.readFileSync(process.argv[2],'utf8');
const ids=[...html.matchAll(/id="([^"]+)"/g)].map(m=>m[1]);
let fakeT=0; const els={};
function mk(id){
  const e={id,_html:'',textContent:'',hidden:false,className:'',dataset:{},style:{setProperty(){}},attrs:{},listeners:{},children:[],
    classList:{_s:new Set(),add(...c){c.forEach(x=>this._s.add(x))},remove(...c){c.forEach(x=>this._s.delete(x))},toggle(c,v){(v??!this._s.has(c))?this._s.add(c):this._s.delete(c)},contains(c){return this._s.has(c)}},
    setAttribute(k,v){this.attrs[k]=String(v)},getAttribute(k){return this.attrs[k]},
    addEventListener(t,f){(this.listeners[t]=this.listeners[t]||[]).push(f)},
    append(...c){this.children.push(...c)}, focus(){}, scrollIntoView(){}, setPointerCapture(){},
    querySelector(){return null}, querySelectorAll(){return []}, closest(){return null},
    getScreenCTM(){return {inverse(){return 'I'}}},
    get firstChild(){return {setAttribute(){}}},
  };
  Object.defineProperty(e,'innerHTML',{get(){return this._html},set(v){this._html=v;this.children=[]}});
  return e;
}
ids.forEach(i=>els[i]=mk(i));
class DOMPoint{constructor(x,y){this.x=x;this.y=y}matrixTransform(){return this}}
const document={getElementById:i=>els[i]||(els[i]=mk(i)),querySelectorAll:()=>[],querySelector:()=>null,addEventListener(){},createElement:t=>mk(''),body:mk('body'),documentElement:{requestFullscreen:()=>Promise.resolve()}};
const ctx={document,console,setTimeout,clearTimeout,Promise,Math,JSON,Object,Array,String,Number,Set,Map,DOMPoint,
  performance:{now:()=>fakeT},requestAnimationFrame:cb=>setImmediate(()=>{fakeT+=40;cb(fakeT);}),
  matchMedia:()=>({matches:false}),localStorage:{_d:{},getItem(k){return this._d[k]??null},setItem(k,v){this._d[k]=v}},
  speechSynthesis:{getVoices:()=>[],speak(){},cancel(){}},SpeechSynthesisUtterance:function(){},
  window:{},navigator:{},addEventListener(){}};
ctx.window=ctx;ctx.self=ctx;
vm.createContext(ctx);
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
vm.runInContext(scripts.join('\n;\n'),ctx,{filename:'page.js'});
const click=id=>{const e=els[id]; if(e.onclick) e.onclick({target:{closest:()=>null}}); else throw new Error('no onclick '+id)};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const st=els.psStage;
const fire=(t,ev)=>st.listeners[t].forEach(f=>f(ev));
const tgt=(kind,data)=>({closest:()=>({classList:{contains:c=>c===kind},dataset:data})});
const ev=(x,y,target)=>({clientX:x,clientY:y,pointerId:1,target:target||{closest:()=>null},preventDefault(){}});
const X1=178,U=40,xOf=p=>p===0?72:X1+(p-1)*U;
async function dragCup(fromPos,cid,toPos,toY=150){ fire('pointerdown',ev(xOf(fromPos),400,tgt('psCup',{c:String(cid)}))); fire('pointermove',ev(xOf(toPos),toY)); fire('pointerup',ev(xOf(toPos),toY)); await sleep(80); }
async function dragStick(ci,toPos,toY=100){ fire('pointerdown',ev(-100,200,tgt('psPal',{p:String(ci)}))); fire('pointermove',ev(xOf(toPos),toY)); fire('pointerup',ev(xOf(toPos),toY)); await sleep(80); }
const msg=()=>els.psMsg.hidden?'(gizli)':els.psMsg.textContent;
const depotId=()=>{ const m=[...els.psItems.innerHTML.matchAll(/data-c="(\d+)"/g)].map(m=>m[1]); return m[0]; };
const save=(fn)=>{ const h=els.psStage.innerHTML.replace('<g id="psItems"></g>','<g id="psItems">'+els.psItems.innerHTML+'</g>');
  fs.writeFileSync(fn,'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-196 0 756 680" width="756" height="680"><rect x="-196" width="756" height="680" fill="#fff"/>'+h+'</svg>'); };
(async()=>{ click('modePop');
const PC=vm.runInContext('typeof PCARDS',ctx); let ok=0;
const specs=JSON.parse(fs.readFileSync(require('path').join(__dirname,'specs.json')));
for(let k=1;k<=specs.length;k++){ els.psList.onclick({target:{closest:()=>({dataset:{k:String(k)}})}});
  for(const it of specs[k-1]){
    if(it[0]==='S'){ await dragStick(+it.split(':')[1], +it[1]); }
    else { if(it[1]==='U'){ const id=depotId(); fire('pointerdown',ev(72,400,tgt('psCup',{c:id}))); fire('pointerup',ev(72,400)); await sleep(10);} 
      const ids=[...els.psItems.innerHTML.matchAll(/class="psCup[^"]*" data-c="(\d+)"/g)].map(m=>m[1]);
      const depot=[...els.psItems.innerHTML.matchAll(/data-c="(\d+)"><g transform="translate\(72\.0/g)].map(m=>m[1]);
      await dragCup(0,depot[0]||ids[0],+it[0]); }
  }
  const m=els.psMsg.textContent; if(/tamam/.test(m)) ok++; if(!/tamam/.test(m)) console.log("FAIL",k,m); 
  await sleep(50); click("psCollect"); await sleep(900);
}
console.log('ok',ok); process.exit(0);})();