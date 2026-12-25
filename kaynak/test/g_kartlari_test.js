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
  const ev=x=>vm.runInContext(x,ctx);
  const seen=[]; const orig=ctx.say; 
  for(const name of ['G12-1','G12-2','G12-3','G12-4','G12-5','G12-6','G12-7','G12-8','G18-1','G18-2','G18-3','G18-4','G18-5','G18-6','G18-7','G18-8','G24-1','G24-2','G24-3','G24-4','G24-5','G24-6','G24-7','G24-8']){
    while(els.cardTitle.textContent!=='Kart '+name) click('nextCard');
    console.log(name,'start depot cups', (els.cupsG.innerHTML.match(/<g transform/g)||[]).length, 'body', els.botBody.attrs.fill);
    click('egtBtn'); click('solBtn'); if(!els.askDlg.hidden) click('askOk');
    click('runBtn');
    const cols=new Set(); for(let i=0;i<40000 && els.runBtn.hidden;i++){ await sleep(3); cols.add(els.botBody.attrs.fill); }
    console.log(name,'run:',els.bubble.children.map(c=>c.textContent)[0],'| robot colors',[...cols].join(' '),'| score',els.score.innerHTML);
  }
  // Kart 18 (yeşil değil, 6 bardak): bayrak yok
  while(els.cardTitle.textContent!=='Kart 18') click('nextCard');
  console.log('18 body', els.botBody.attrs.fill);
  click('egtBtn'); click('solBtn'); if(!els.askDlg.hidden) click('askOk'); click('runBtn'); await waitIdle(); console.log('18 run:',els.bubble.children.map(c=>c.textContent)[0]);
  // G12 Adım ile
  while(els.cardTitle.textContent!=='Kart G24-3') click('nextCard');
  click('egtBtn'); click('solBtn'); if(!els.askDlg.hidden) click('askOk');
  let n=0; for(let i=0;i<400;i++){ click('stepBtn'); await waitIdle(); n++; const t=els.bubble.children.map(c=>c.textContent)[0]||''; if(/Harika|satır/.test(t)){ console.log('G24-3 step done after',n,':',t); break; } }
  process.exit(0);
})().catch(e=>{console.error('FAIL',e);process.exit(1)});
