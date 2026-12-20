const L=require(__dirname+'/../logic.js');
const fs=require('fs');
eval(fs.readFileSync(__dirname+'/../cards.js','utf8').replace('const CARDS','global.CARDS'));
let bad=0,tot=0,lens=[];
for(const [k,s] of Object.entries(CARDS)){
  const spec=L.parseSpec(s); const target=L.buildCups(spec);
  const prog=L.solve(spec); const r=L.runProgram(spec.length,prog);
  tot++;
  const ok=!r.err && L.sameState(r.g.cups,target);
  lens.push(prog.length);
  if(!ok){bad++;console.log('FAIL',k,s,r.err,L.matchCount(r.g.cups,target));}
}
console.log('cards',tot,'fail',bad,'slots min/max',Math.min(...lens),Math.max(...lens));
// error cases
const g=L.makeGame(3);
console.log(L.step(g,'birak'),L.step(g,'cevir'),L.step(g,'al'),L.step(g,'al'));
for(let i=0;i<9;i++)L.step(g,'sag'); console.log(L.step(g,'sag'));
L.step(g,'birak'); console.log('placed at 9',g.cups.map(c=>c.pos+':'+c.y));
L.step(g,'basa');L.step(g,'al');L.step(g,'sag');L.step(g,'sag');L.step(g,'sag');L.step(g,'sag');L.step(g,'sag');L.step(g,'sag');L.step(g,'sag');L.step(g,'sag');
console.log('unstable on 8 next to 9:',L.step(g,'birak'), g.cups.map(c=>c.pos+':'+c.y));
