// Komut simgeleri
const ARROW = `<path d="M0-46 34-10H13V44H-13V-10H-34Z"/>`;
const CUPSIDE = (y, f) => `<path d="M-17 ${y}H17L22 ${y - 30}H-22Z" fill="#fff" stroke="#1d1d1b" stroke-width="4" stroke-linejoin="round"/><path d="M-17 ${y}H17L18 ${y - 6}H-18Z" fill="${f}"/>`;
const TURN = (dir, col) => `<g transform="scale(${dir} 1)"><path d="M18 40V-2A16 16 0 0 0 2-18H-14" fill="none" stroke="${col}" stroke-width="15" stroke-linecap="round"/><path d="M-40-18-12-42V6Z" fill="${col}"/></g>`;
const ICONS = {
  ileri: `<g fill="#ef7d00">${ARROW}</g>`,
  sol: TURN(1, '#6d4bb3'),
  sag: TURN(-1, '#c2185b'),
  yukari: `<g fill="#146f78">${ARROW}</g>`,
  asagi: `<g fill="#146f78" transform="rotate(180)">${ARROW}</g>`,
  solagit: `<g fill="#146f78" transform="rotate(-90)">${ARROW}</g>`,
  sagagit: `<g fill="#146f78" transform="rotate(90)">${ARROW}</g>`,
  al: CUPSIDE(46, '#ef7d00') + `<path d="M0-46 24-20H9V2H-9V-20H-24Z" fill="#009640"/>`,
  birak: CUPSIDE(46, '#ef7d00') + `<path d="M0 6 24-20H9V-46H-9V-20H-24Z" fill="#009fe3"/>`,
};
function iconSVG(c, cls) { return `<svg viewBox="-50 -50 100 100" class="${cls || 'ic'}" aria-hidden="true">${ICONS[c]}</svg>`; }
if (typeof module !== 'undefined') module.exports = { ICONS, iconSVG };
