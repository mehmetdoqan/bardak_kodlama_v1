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
  performance:{now:()=>fakeT},requestAnimationFrame:cb=>setImmediate(()=>{fakeT+=40;cb(fakeT);if(global.__hook)global.__hook();}),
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
  const fs=require('fs');
  const snap=(fn)=>{ let h=els.stage.innerHTML; h=h.replace('<g id="cupsG"></g>','<g id="cupsG">'+els.cupsG.innerHTML+'</g>').replace('<g id="parkG"></g>','<g id="parkG">'+els.parkG.innerHTML+'</g>').replace('<g id="heldG"></g>','<g id="heldG">'+els.heldG.innerHTML+'</g>').replace('<g id="clawG">','<g id="clawG" transform="'+els.clawG.attrs.transform+'">').replace(/id="botBody"([^>]*?)fill="[^"]*" stroke="[^"]*"/,'id="botBody"$1fill="'+els.botBody.attrs.fill+'" stroke="'+els.botBody.attrs.stroke+'"').replace('<g id="fL">','<g id="fL" transform="'+(els.fL.attrs.transform||'')+'">').replace('<g id="fR">','<g id="fR" transform="'+(els.fR.attrs.transform||'')+'">');
    fs.writeFileSync(fn,'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 680" width="560" height="680"><rect width="560" height="680" fill="#fff"/>'+h+'</svg>'); };
  while(els.cardTitle.textContent!=='Kart G24-1') click('nextCard');
  click('egtBtn'); click('solBtn'); if(!els.askDlg.hidden) click('askOk'); click('runBtn');
  let got=0; global.__hook=()=>{ if(!got && (els.parkG.innerHTML.match(/scale\(1.000\)/g)||[]).length===3 && /Hep|hep/.test(els.bubble.children.map(c=>c.textContent)[0]||'')){ const ys=[...els.parkG.innerHTML.matchAll(/translate\(([\d.]+) ([\d.]+)\)/g)].map(m=>+m[2]); if(ys.every(y=>y<165)){ snap('/tmp/bk_test/team.svg'); got=1; console.log('team snap', els.bubble.children.map(c=>c.textContent)[0]); } } }; await waitIdle(); global.__hook=null;
  const ys=()=>[...els.parkG.innerHTML.matchAll(/translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+)\)/g)].map(m=>(+m[2]).toFixed(0)+'@'+m[3]).join(' ');
  console.log('after cheer idle:', ys(), '| claw', els.clawG.attrs.transform);
  await sleep(300); console.log('still lined:', ys());
  click('collectBtn'); await waitIdle(); console.log('collect after:', els.bubble.children.map(c=>c.textContent)[0], '| park', ys(), '| claw', els.clawG.attrs.transform);
  await sleep(300); console.log('still lined after collect:', ys());
  click('runBtn'); await waitIdle(); console.log('rerun:', els.bubble.children.map(c=>c.textContent)[0]);
  process.exit(0);

  process.exit(0);
  const ev=x=>vm.runInContext(x,ctx);
  const seen=[]; const orig=ctx.say; 
  for(const name of ['G1','G2','G3','G4','G5','G6','G7','G8','G9','G10','G11','G12']){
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
  while(els.cardTitle.textContent!=='Kart G24-1') click('nextCard');
  click('egtBtn'); click('solBtn'); if(!els.askDlg.hidden) click('askOk');
  let n=0; for(let i=0;i<200;i++){ click('stepBtn'); await waitIdle(); n++; const t=els.bubble.children.map(c=>c.textContent)[0]||''; if(/Harika|satır/.test(t)){ console.log('G12 step done after',n,':',t); break; } }
  process.exit(0);
})().catch(e=>{console.error('FAIL',e);process.exit(1)});
