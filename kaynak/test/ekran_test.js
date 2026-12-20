const fs=require('fs'),vm=require('vm');
const html=fs.readFileSync(process.argv[2],'utf8');
const ids=[...html.matchAll(/id="([^"]+)"/g)].map(m=>m[1]);
let fakeT=0;const els={};
function mk(id){
  const e={id,_html:'',textContent:'',hidden:false,className:'',dataset:{},style:{setProperty(){}},attrs:{},listeners:{},children:[],
    classList:{_s:new Set(),add(...c){c.forEach(x=>this._s.add(x))},remove(...c){c.forEach(x=>this._s.delete(x))},toggle(c,v){(v??!this._s.has(c))?this._s.add(c):this._s.delete(c)},contains(c){return this._s.has(c)}},
    setAttribute(k,v){this.attrs[k]=String(v)},getAttribute(k){return this.attrs[k]},
    addEventListener(t,f){(this.listeners[t]=this.listeners[t]||[]).push(f)},
    append(...c){this.children.push(...c)}, focus(){}, scrollIntoView(){},remove(){},
    querySelector(){return null}, querySelectorAll(){return []}, closest(){return null},
  };
  Object.defineProperty(e,'innerHTML',{get(){return this._html},set(v){this._html=v;this.children=[]}});
  return e;
}
ids.forEach(i=>els[i]=mk(i));
const inputs={cmdset:['robot','ok'].map(v=>Object.assign(mk(''),{value:v})),speed:['yavas','normal','hizli'].map(v=>Object.assign(mk(''),{value:v}))};
const tools=['bardak','hedef','kaya','robot','sil'].map(t=>Object.assign(mk(''),{dataset:{tool:t}}));
const document={getElementById:i=>els[i]||(els[i]=mk(i)),querySelectorAll:s=>{const m=s.match(/name=(\w+)/);if(m)return inputs[m[1]]||[];if(s==='.tool')return tools;if(s==='.dlg')return ['lvlDlg','helpDlg','setDlg','egtDlg','askDlg'].map(i=>els[i]);return [];},querySelector:()=>null,addEventListener(){},createElement:t=>mk(''),body:mk('body'),documentElement:{requestFullscreen:()=>Promise.resolve()}};
const ctx={document,console,setTimeout,clearTimeout,Promise,Math,JSON,Object,Array,String,Number,Set,Map,
  performance:{now:()=>fakeT},requestAnimationFrame:cb=>setImmediate(()=>{fakeT+=60;cb(fakeT)}),
  matchMedia:()=>({matches:false}),localStorage:{_d:{},getItem(k){return this._d[k]??null},setItem(k,v){this._d[k]=v}},
  speechSynthesis:{getVoices:()=>[],speak(){},cancel(){}},SpeechSynthesisUtterance:function(){},
  window:{},navigator:{},addEventListener(){}};
ctx.window=ctx;ctx.self=ctx;
vm.createContext(ctx);
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
vm.runInContext(scripts.join('\n;\n'),ctx,{filename:'page.js'});
const click=id=>{const e=els[id]; if(e.onclick) e.onclick({target:e}); else throw new Error('no onclick '+id)};
const pal=c=>els.palette.listeners.click[0]({target:{closest:()=>({dataset:{cmd:c}})}});
const cell=k=>els.stage.listeners.click[0]({target:{closest:()=>({dataset:{cell:k}})}});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const bub=()=>els.bubble.children.map(c=>c.textContent).join('|');
async function waitIdle(){for(let i=0;i<20000;i++){await sleep(2); if(!els.runBtn.hidden) return;} throw new Error('timeout')}
(async()=>{
  console.log('start:',bub(),'|',els.lvlTitle.textContent,'|',els.goalText.innerHTML.replace(/<[^>]+>/g,''));
  console.log('palette cmds',(els.palette.innerHTML.match(/data-cmd="(\w+)"/g)||[]).join(' '));
  // 1) bölüm 1 elle
  pal('ileri'); pal('al'); pal('ileri'); pal('birak'); click('runBtn'); await waitIdle(); console.log('L1 manual:',els.bubble.className,bub());
  // 2) hata: kenar
  click('nextLvl'); pal('sol'); pal('ileri'); click('runBtn'); await waitIdle(); console.log('kenar?',bub());
  click('delBtn'); click('delBtn'); pal('al'); click('runBtn'); await waitIdle(); console.log('bos?',bub());
  // 3) tüm bölümler, iki komut türüyle
  for(const set of ['robot','ok']){
    inputs.cmdset.find(i=>i.value===set).onchange({target:{value:set}});
    let okc=0,bad=[];
    for(let i=0;i<30;i++){
      while(els.lvlTitle.textContent!=='Bölüm '+(i+1)) click('nextLvl');
      click('egtBtn'); click('solBtn'); if(!els.askDlg.hidden) click('askOk');
      click('runBtn'); await waitIdle();
      if(els.bubble.className.includes('ok')) okc++; else bad.push(i+1+':'+bub());
    }
    console.log(set,'solved',okc,'/30',bad.join(' ; '), 'palette', (els.palette.innerHTML.match(/data-cmd="(\w+)"/g)||[]).length);
  }
  // 4) yıldız
  console.log('star note',els.starNote.textContent);
  // 5) kumanda (ok modu)
  click('kumandaBtn'); click('prevLvl'); console.log('lvl',els.lvlTitle.textContent);
  // 6) serbest + düzenleyici
  inputs.cmdset[0].onchange({target:{value:'robot'}});
  click('modeSerbest'); console.log('free:',els.goalText.innerHTML.replace(/<[^>]+>/g,'').slice(0,90));
  tools[2].onclick(); cell('0,3'); console.log('rock added', els.sceneG.innerHTML.includes('#9aa3a8'));
  pal('ileri'); click('runBtn'); await waitIdle(); console.log('engel?',bub());
  tools[4].onclick(); cell('0,3'); tools[1].onclick(); cell('2,0');
  click('egtBtn'); click('solBtn'); if(!els.askDlg.hidden) click('askOk'); console.log('free sol lines',els.progInfo.textContent,'/',bub());
  click('runBtn'); await waitIdle(); console.log('free run:',bub());
  tools[3].onclick(); cell('0,4'); console.log('rotated start:', els.sceneG.innerHTML.includes('Başla'), JSON.parse(ctx.localStorage._d['bardakRobotu5.v1']).free);
  // 7) step + kumanda
  click('modeBolum'); click('kumandaBtn'); 
  console.log('prog after kumanda',els.prog.innerHTML.slice(0,40));
  process.exit(0);
})().catch(e=>{console.error('FAIL',e);process.exit(1)});
