const fs=require('fs'),vm=require('vm');
const html=fs.readFileSync(process.argv[2],'utf8');
const ids=[...html.matchAll(/id="([^"]+)"/g)].map(m=>m[1]);
let fakeT=0;
const els={};
function mk(id){
  const e={id,_html:'',textContent:'',hidden:false,className:'',dataset:{},style:{setProperty(){}},attrs:{},listeners:{},children:[],
    classList:{_s:new Set(),add(...c){c.forEach(x=>this._s.add(x))},remove(...c){c.forEach(x=>this._s.delete(x))},toggle(c,v){(v??!this._s.has(c))?this._s.add(c):this._s.delete(c)},contains(c){return this._s.has(c)}},
    setAttribute(k,v){this.attrs[k]=String(v)},getAttribute(k){return this.attrs[k]},
    addEventListener(t,f){(this.listeners[t]=this.listeners[t]||[]).push(f)},
    append(...c){this.children.push(...c)}, focus(){}, scrollIntoView(){},
    querySelector(){return null}, querySelectorAll(){return []}, closest(){return null},
    get firstChild(){return {setAttribute(){}}},
  };
  Object.defineProperty(e,'innerHTML',{get(){return this._html},set(v){this._html=v;this.children=[]}});
  return e;
}
ids.forEach(i=>els[i]=mk(i));
const document={getElementById:i=>els[i]||(els[i]=mk(i)),querySelectorAll:()=>[],querySelector:()=>null,addEventListener(){},createElement:t=>mk(''),body:mk('body'),documentElement:{requestFullscreen:()=>Promise.resolve()}};
const ctx={document,console,setTimeout,clearTimeout,Promise,Math,JSON,Object,Array,String,Number,Set,Map,
  performance:{now:()=>fakeT},requestAnimationFrame:cb=>setImmediate(()=>{fakeT+=40;cb(fakeT)}),
  matchMedia:()=>({matches:false}),localStorage:{_d:{},getItem(k){return this._d[k]??null},setItem(k,v){this._d[k]=v}},
  speechSynthesis:{getVoices:()=>[],speak(){},cancel(){}},SpeechSynthesisUtterance:function(){},
  window:{},navigator:{},addEventListener(){}};
ctx.window=ctx;ctx.self=ctx;
vm.createContext(ctx);
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
vm.runInContext(scripts.join('\n;\n')+'\n;globalThis.__T={CARDS,parseSpec,solve};',ctx,{filename:'page.js'});
const click=id=>{const e=els[id]; if(e.onclick) e.onclick({target:e}); else throw new Error('no onclick '+id)};
const pal=c=>els.palette.listeners.click[0]({target:{closest:()=>({dataset:{cmd:c}})}});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function waitIdle(){for(let i=0;i<4000;i++){await sleep(5); if(!els.runBtn.hidden) return;} throw new Error('timeout')}
(async()=>{
  const st=els.stage.listeners.click; console.log('stage listeners',st&&st.length);
  st[0]({target:{closest:q=>q==='#clawG'?{}:null}}); console.log('hello open', !els.helloDlg.hidden);
  els.helloDlg.listeners.click[0]({}); console.log('hello closed', els.helloDlg.hidden);
  st[0]({target:{closest:()=>null}}); console.log('other click keeps closed', els.helloDlg.hidden);
  click('runBtn'); st[0]({target:{closest:q=>q==='#clawG'?{}:null}}); console.log('while running (empty prog) open?', !els.helloDlg.hidden);
  click('cheerBtn'); console.log('cheer open', !els.helloDlg.hidden, els.helloText.textContent, els.helloDlg.classList.contains('cheer'));
  els.helloDlg.listeners.click[0]({}); st[0]({target:{closest:q=>q==='#clawG'?{}:null}}); console.log('hello text again', els.helloText.textContent, els.helloDlg.classList.contains('cheer'));
  els.helloDlg.listeners.click[0]({}); click('stageFullBtn'); click('sbCheer'); console.log('sbCheer', !els.helloDlg.hidden, els.helloText.textContent);
  process.exit(0);
})().catch(e=>{console.error('FAIL',e);process.exit(1)});
