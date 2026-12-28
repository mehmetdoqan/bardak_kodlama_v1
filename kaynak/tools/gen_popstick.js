const vm=require('vm'),fs=require('fs');
const ctx={console,module:{}};vm.createContext(ctx);
const src='/tmp/bk_build/src/';
vm.runInContext(['logic.js','render.js','popstick.js'].map(f=>fs.readFileSync(src+f,'utf8')).join('\n')+'\nglobalThis.PS=module.exports;',ctx);
const PS=ctx.PS, T=PS.T;
let seed=(+process.argv[2]||7)>>>0; const rnd=()=>{seed=(seed+0x6D2B79F5)>>>0;let t=seed;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};
function stickInfo(q,y,cups,sticks){ // stick at height y: two-sided?
  const sup=[]; for(const c of cups) if(Math.abs(c.pos-q)<=2 && Math.abs(c.y+1-y)<0.15) sup.push(c.pos-q);
  for(const s of sticks) if(Math.abs(s.pos-q)<=2 && Math.abs(s.y+T-y)<0.15) sup.push(s.pos-q);
  return {two: sup.some(d=>d<0)&&sup.some(d=>d>0)};
}
function moves(st,N,SMAX,LIM){
  const out=[]; const {cups,sticks}=st;
  if(cups.length<N) for(let p=1;p<=9;p++) for(const up of [false,true]){
    const L=PS.cupLand(p,up,cups,sticks); if(!L.stable||L.y+1>LIM) continue;
    // no nesting on mat
    if(cups.some(c=>c.pos===p&&c.up===up&&Math.abs(c.y+0.12-L.y)<0.01)) continue;
    // resting on a one-sided stick only at its centre
    const ons=sticks.filter(s=>Math.abs(s.pos-p)<=2&&Math.abs(s.y+T-L.y)<0.01);
    if(ons.some(s=>!s.two && s.pos!==p)) continue;
    // must not sit on a stick only by side + nothing else? allowed
    out.push({k:'c',p,up,y:L.y});
  }
  if(sticks.length<SMAX) for(let q=1;q<=9;q++){
    const L=PS.stickLand(q,cups,sticks); if(!L.stable||L.y===0||L.y+T>LIM-0.9) continue;
    if(sticks.some(s=>Math.abs(s.pos-q)<=2&&Math.abs(s.y-L.y)<0.6)) continue;
    // no stick directly on a stick
    if(sticks.some(s=>Math.abs(s.pos-q)<=2&&Math.abs(s.y+T-L.y)<0.01)) continue;
    // stick must not be on top of nothing-to-hold: fine
    const inf=stickInfo(q,L.y,cups,sticks);
    out.push({k:'s',p:q,y:L.y,two:inf.two});
  }
  return out;
}
function gen(N,SMIN,SMAX,LIM,upP){
  for(let tries=0;tries<400;tries++){
    const st={cups:[],sticks:[]},seq=[];
    let ok=true;
    while(st.cups.length<N){
      const ms=moves(st,N,SMAX,LIM).filter(m=>m.k==='s'||!m.up||rnd()<upP);
      if(!ms.length){ok=false;break;}
      // weights: lower first; sticks attractive when wanted
      const need=SMIN-st.sticks.length, left=N-st.cups.length;
      const w=ms.map(m=>{ let w=Math.exp(-m.y*(N>8?1.1:0.5)); if(m.k==='s') w*= need>0? (2.5+ (left<=need+1?20:0)) : 0.6; if(m.k==='s'&&!m.two) w*=0.5; if(m.k==='c'&&m.up) w*=0.6; return w;});
      let r=rnd()*w.reduce((a,b)=>a+b),i=0; while((r-=w[i])>0) i++;
      const m=ms[i];
      if(m.k==='c'){ st.cups.push({pos:m.p,up:m.up,y:m.y}); seq.push(m.p+(m.up?'U':'D')); }
      else { const ci=Math.floor(rnd()*6); st.sticks.push({pos:m.p,y:m.y,two:m.two,ci}); seq.push('S'+m.p+':'+ci); }
    }
    if(!ok) continue;
    if(st.sticks.length<SMIN) continue;
    // every stick carries a cup, except possibly none
    const carry=s=>st.cups.some(c=>Math.abs(c.pos-s.pos)<=2&&Math.abs(c.y-(s.y+T))<0.01);
    if(!st.sticks.every(carry)) continue;
    // trailing sticks after last cup not possible (loop ends at cups)
    return {seq,st};
  }
  return null;
}
const GA=[[3,1,1,4.4,0.25],[4,1,2,4.6,0.25],[5,1,2,5.5,0.2],[6,2,3,5.5,0.2],[12,3,5,6.4,0.12],[18,4,6,+(process.env.LIM||6.4),0.08]]; const G=GA.filter(g=>(process.argv[3]||"3,4,5,6,12,18").split(",").includes(String(g[0])));
const hand={3:[['3D','5D','S4:0','4D'],['5D','S5:1','5D','S5:3','5D']],4:[['3D','5D','S4:2','4D','S4:5','4D'],['3U','5U','S4:3','4U','S4:4','4U'],['5D','S5:2','5U','S5:0','5D','S5:4','5U']],
 5:[['4D','6D','S5:5','5D','S5:1','5U','S5:4','5D']],6:[['2D','4D','6D','8D','S3:0','S7:2','3D','7D'],['3D','5D','S4:2','4D','S4:3','3D','5D','S4:5','4D']]};
const out={}; const seen=new Set();
const key=seq=>{ const b=PS.buildCard(seq); return PS.keysOf(b.cups,b.sticks); };
for(const [N,a,b,L,u] of G){
  const list=[]; for(const h of (hand[N]||[])){ list.push(h); seen.add(key(h)); }
  let guard=0;
  while(list.length<+(process.env.WANT||10) && guard++<5000){ const g=gen(N,a,b,L,u); if(!g) continue; const k=key(g.seq); if(seen.has(k)) continue;
    // mirror duplicate check
    const mir=g.seq.map(it=>it[0]==='S'? 'S'+(10-+it.slice(1).split(':')[0])+':'+it.split(':')[1] : (10-+it.slice(0,-1))+it.slice(-1));
    if(seen.has(key(mir))) continue;
    seen.add(k); list.push(g.seq); }
  out[N]=list; console.log(N,list.length);
}
fs.writeFileSync(process.argv[4]||"cards.json",JSON.stringify(out));
