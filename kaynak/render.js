// Çizim: mat, halkalar ve bardaklar (Mehmet Öğretmen'in kart görünümü)
const U = 40;            // iki nokta arası
const STEP = 79.6;       // bir kat yüksekliği
const CUPH = 80.7;       // bardak boyu
const X1 = 178, X0 = 72; // 1. halka ve 0 halkası
const GROUND = 600;
const VBW = 560, VBH = 680;
const RING_COL = ['#1d1d1b', '#e30613', '#a8c813', '#ef7d00', '#f4afcf', '#f5d800', '#a54a8a', '#009640', '#312783', '#009fe3'];
const NUM_COL = ['#1d1d1b', '#e30613', '#93b10f', '#ef7d00', '#ea8fbb', '#e2c400', '#a54a8a', '#009640', '#312783', '#009fe3'];
const SETS = [
  { id: 'yesil', ad: 'Yeşil kartlar', alt: '2 kat, 6 bardak', from: 1, to: 12, frame: '#00963f', line: '#18834f', bg: '#d7ead8' },
  { id: 'mavi', ad: 'Mavi kartlar', alt: '2 kat, depoda bardak kalabilir', from: 13, to: 24, frame: '#009ee3', line: '#2f2483', bg: '#a1d9f8' },
  { id: 'kirmizi', ad: 'Kırmızı kartlar', alt: '3 katlı piramitler', from: 25, to: 36, frame: '#e3000f', line: '#a21705', bg: '#fad6d5' },
  { id: 'kahve', ad: 'Kahverengi kartlar', alt: 'iç içe ve ağız ağıza', from: 37, to: 44, frame: '#565549', line: '#d1945f', bg: '#fcd5a5' },
  { id: 'turuncu', ad: 'Turuncu kartlar', alt: 'yüksek kuleler', from: 45, to: 60, frame: '#ef7c00', line: '#a65a44', bg: '#fcd9ca' },
  { id: 'kule', ad: 'Gri kartlar', alt: '5 ve 6 katlı kuleler', from: 61, to: 72, frame: '#6b7280', line: '#374151', bg: '#e5e7eb' },
  { id: 'g12', ad: 'Grup kartları 12', alt: '12 bardak, 2 robot', grp: 'G12-', frame: '#a65e7f', line: '#814897', bg: '#e3d3e6' },
  { id: 'g18', ad: 'Grup kartları 18', alt: '18 bardak, 3 robot', grp: 'G18-', frame: '#6d4c9f', line: '#4a2f7a', bg: '#d8cdeb' },
  { id: 'g24', ad: 'Grup kartları 24', alt: '24 bardak, 4 robot', grp: 'G24-', frame: '#3f3a8a', line: '#27225f', bg: '#cfd0ec' },
];
function setOf(name) {
  if (name[0] === 'G') return SETS.find(s => s.grp && name.startsWith(s.grp)) || SETS[6];
  const n = +name; return SETS.find(s => typeof s.from === 'number' && n >= s.from && n <= s.to) || SETS[0];
}
function xOf(p) { return p === 0 ? X0 : X1 + (p - 1) * U; }
function yOf(level) { return GROUND - level * STEP; }

// tek bardak (taban noktası: x, yb). up=true: ağzı yukarı
function cupShape(cls) {
  return `<g class="${cls || ''}">` +
    `<path class="cb" d="M-23.9 0H23.9L33.1-75.4H-33.1Z"/>` +
    `<path class="co" d="M-23.9 0H23.9L25-8.9H-25Z"/>` +
    `<path class="cl" d="M-32.2-67.4H32.2L33.1-74.8H-33.1Z"/>` +
    `<rect class="cr" x="-37.4" y="-80.7" width="74.8" height="6" rx="2.2"/></g>`;
}
function cupSVG(x, yb, up, cls) {
  const t = up ? `translate(${x.toFixed(1)} ${yb.toFixed(1)})` : `translate(${x.toFixed(1)} ${(yb - CUPH).toFixed(1)}) scale(1 -1)`;
  return `<g transform="${t}">${cupShape(cls)}</g>`;
}

function cupsSVG(cups, cls) {
  return [...cups].sort((a, b) => a.y - b.y || a.pos - b.pos).map(c => cupSVG(xOf(c.pos), yOf(c.y), c.up, cls)).join('') + (cls ? '' : nestBadges(cups));
}
// iç içe geçmiş bardakların yanına kaç bardak olduğunu yazar (iç içe olanlar resimde tek bardak gibi görünür)
function nestBadges(cups) {
  const byPos = {};
  for (const c of cups) (byPos[c.pos] = byPos[c.pos] || []).push(c);
  let s = '';
  for (const p in byPos) {
    const l = byPos[p].sort((a, b) => a.y - b.y);
    let i = 0;
    while (i < l.length) {
      let j = i;
      while (j + 1 < l.length && l[j + 1].up === l[i].up && Math.abs(l[j + 1].y - l[j].y - NEST) < 0.02) j++;
      const n = j - i + 1;
      if (n > 1) {
        const x = xOf(+p) + 36, y = yOf(l[j].y) - CUPH * 0.62;
        s += `<g class="nb"><circle cx="${x}" cy="${y.toFixed(1)}" r="15" fill="#fff" stroke="#1d1d1b" stroke-width="2.5"/>` +
          `<text x="${x}" y="${(y + 7).toFixed(1)}" text-anchor="middle" font-size="20" font-weight="800" font-family="'Baloo 2',sans-serif" fill="#1d1d1b">${n}</text></g>`;
      }
      i = j + 1;
    }
  }
  return s;
}

function ringsSVG(opt = {}) {
  let s = '';
  // 0 halkası
  s += `<ellipse cx="${X0}" cy="${GROUND}" rx="37" ry="12" fill="none" stroke="${RING_COL[0]}" stroke-width="5"/>`;
  for (let p = 1; p <= 9; p++) s += `<ellipse cx="${xOf(p)}" cy="${GROUND}" rx="39" ry="13" fill="none" stroke="${RING_COL[p]}" stroke-width="5"/>`;
  for (let p = 1; p <= 9; p++) s += `<ellipse cx="${xOf(p)}" cy="${GROUND}" rx="3.6" ry="2.4" fill="#111"/>`;
  if (!opt.noNums) {
    s += `<text class="num" x="${X0}" y="${GROUND + 46}" fill="#1d1d1b">0</text>`;
    for (let p = 1; p <= 9; p++) s += `<text class="num" x="${xOf(p)}" y="${GROUND + 46}" fill="${NUM_COL[p]}">${p}</text>`;
  }
  return s;
}

// Kart görünümü (çerçeveli). name: '12' veya 'G3'
function cardSVG(name, spec, opt = {}) {
  const st = opt.set || setOf(name);
  const cups = buildCups(spec);
  const top = Math.max(1, ...cups.map(c => c.y + 1));
  const y0 = Math.min(GROUND - top * STEP - 70, 290);
  const h = VBH - y0 - 12;
  const w = VBW;
  const fw = 16;
  return `<svg viewBox="0 ${y0} ${w} ${h}" class="card" role="img" aria-label="Kart ${name}">` +
    `<rect x="0" y="${y0}" width="${w}" height="${h}" fill="${st.frame}"/>` +
    `<rect x="${fw - 3}" y="${y0 + fw - 3}" width="${w - 2 * fw + 6}" height="${h - 2 * fw + 6}" fill="${st.line}"/>` +
    `<rect x="${fw}" y="${y0 + fw}" width="${w - 2 * fw}" height="${h - 2 * fw}" fill="${st.bg}"/>` +
    `<text class="cardno" x="${fw + 8}" y="${y0 + fw + 58}">${name}</text>` +
    ringsSVG() + cupsSVG(cups) + `</svg>`;
}

if (typeof module !== 'undefined') module.exports = { U, STEP, CUPH, X1, X0, GROUND, VBW, VBH, SETS, setOf, xOf, yOf, cupSVG, cupsSVG, ringsSVG, cardSVG };
