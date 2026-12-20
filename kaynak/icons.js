// Komut simgeleri (matın altındaki simgelerden)
const ICONS = {
  basa: `<g transform="rotate(45)" fill="#244a75">${[0, 90, 180, 270].map(r => `<path transform="rotate(${r})" d="M0-47 19-27H7V-5H-7V-27H-19Z"/>`).join('')}<rect x="-8" y="-8" width="16" height="16"/></g>`,
  al: `<path d="M0-47 35-12H14V47H-14V-12H-35Z" fill="#009640"/><path d="M-14 26H14V47H-14Z" fill="#7cbf6a"/>`,
  birak: `<path d="M0 47 35 12H14V-47H-14V12H-35Z" fill="#009fe3"/><path d="M-14-47H14V-30H-14Z" fill="#5ec3ef"/>`,
  cevir: `<g fill="none" stroke-width="11" stroke-linecap="round"><path d="M-33-4A34 34 0 0 1 29-17" stroke="#f08a24"/><path d="M33 6A34 34 0 0 1-29 18" stroke="#9fcf5c"/></g><path d="M-44-14-38 13-19-6Z" fill="#f08a24" transform="translate(4 -6)"/><path d="M44 14 38-13 19 6Z" fill="#9fcf5c" transform="translate(-4 6)"/>`,
  sag: `<path d="M-44-13H10V-34L45 0 10 34V13H-44Z" fill="#8a776c" stroke="#fff" stroke-width="5" stroke-linejoin="round"/>`,
};
function iconSVG(c, cls) {
  return `<svg viewBox="-50 -50 100 100" class="${cls || 'ic'}" aria-hidden="true">${ICONS[c]}</svg>`;
}
if (typeof module !== 'undefined') module.exports = { ICONS, iconSVG };
