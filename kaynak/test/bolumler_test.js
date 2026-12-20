// node kaynak/test/bolumler_test.js : her bölümün örnek çözümü iki komut türüyle de bölümü bitiriyor mu?
const path = require('path');
const L = require(path.join(__dirname, '../src/logic.js'));
const { LEVELS } = require(path.join(__dirname, '../src/levels.js'));
let bad = 0;
LEVELS.forEach((lv, i) => {
  for (const k of ['r', 'o']) {
    const g = L.makeGame(L.parseLevel(lv.s));
    for (const c of lv[k].split(' ')) { const r = L.step(g, c); if (r.err) { bad++; console.log('Bölüm', i + 1, k, 'hata', r.err); break; } }
    if (!L.isWon(g)) { bad++; console.log('Bölüm', i + 1, k, 'bitmedi'); }
  }
});
console.log(bad ? bad + ' sorun' : LEVELS.length + ' bölümün hepsi iki komut türüyle de çözülüyor.');
process.exit(bad ? 1 : 0);
