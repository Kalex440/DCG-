import { couleur } from './commun.js?v=1796789456';

const NS = 'http://www.w3.org/2000/svg';
const s = (tag, attrs = {}, ...enfants) => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  el.append(...enfants);
  return el;
};

// series : { ue: [{ date, note }] }
export function courbeNotes(series) {
  const L = 640, H = 240, g = 34, d = 50, hautM = 12, basM = 28;
  const dates = [...new Set(Object.values(series).flat().map((p) => p.date))].sort();
  const x = (date) => g + (dates.length < 2 ? (L - g - d) / 2 : (dates.indexOf(date) / (dates.length - 1)) * (L - g - d));
  const y = (n) => hautM + (1 - n / 20) * (H - hautM - basM);
  const svg = s('svg', { viewBox: `0 0 ${L} ${H}`, width: '100%', role: 'img', 'aria-label': 'Courbe des notes par UE' });
  for (const v of [0, 5, 10, 15, 20]) {
    svg.append(s('line', { x1: g, x2: L - d, y1: y(v), y2: y(v), stroke: '#e2e8f0' }), s('text', { x: g - 8, y: y(v) + 4, 'text-anchor': 'end', 'font-size': 11, fill: '#64748b' }, String(v)));
  }
  svg.append(s('line', { x1: g, x2: L - d, y1: y(15), y2: y(15), stroke: '#16a34a', 'stroke-dasharray': '4 4' }),
    s('text', { x: g + 4, y: y(15) - 5, 'font-size': 11, fill: '#16a34a', 'font-weight': 700 }, 'objectif 15/20'));
  const pas = Math.max(1, Math.ceil(dates.length / 6));
  dates.forEach((dt, i) => { if (i % pas === 0) svg.append(s('text', { x: x(dt), y: H - 8, 'text-anchor': 'middle', 'font-size': 11, fill: '#64748b' }, dt.slice(8, 10) + '/' + dt.slice(5, 7))); });
  for (const [ue, pts] of Object.entries(series)) {
    if (!pts.length) continue;
    svg.append(s('polyline', { points: pts.map((p) => `${x(p.date)},${y(p.note)}`).join(' '), fill: 'none', stroke: couleur(ue), 'stroke-width': 2.5, 'stroke-linejoin': 'round' }));
    for (const p of pts) svg.append(s('circle', { cx: x(p.date), cy: y(p.note), r: 4, fill: couleur(ue) }, s('title', {}, `${p.date} : ${p.note}/20`)));
    const der = pts.at(-1);
    svg.append(s('text', { x: x(der.date) + 8, y: y(der.note) + 4, 'font-size': 11, 'font-weight': 700, fill: '#334155' }, ue.toUpperCase()));
  }
  return svg;
}

export function anneau(pourcent) {
  const r = 46, c = 2 * Math.PI * r;
  return s('svg', { viewBox: '0 0 120 120', width: 120, height: 120, role: 'img', 'aria-label': `${pourcent} %` },
    s('circle', { cx: 60, cy: 60, r, fill: 'none', stroke: '#e2e8f0', 'stroke-width': 12 }),
    s('circle', { cx: 60, cy: 60, r, fill: 'none', stroke: '#16a34a', 'stroke-width': 12, 'stroke-linecap': 'round', 'stroke-dasharray': `${(c * pourcent) / 100} ${c}`, transform: 'rotate(-90 60 60)' }),
    s('text', { x: 60, y: 68, 'text-anchor': 'middle', 'font-size': 24, 'font-weight': 800, fill: '#0f172a' }, `${pourcent} %`));
}

export function illustration() {
  return s('svg', { viewBox: '0 0 300 190', 'aria-hidden': 'true' },
    s('ellipse', { cx: 150, cy: 178, rx: 120, ry: 8, fill: '#c7d2fe', opacity: .6 }),
    s('rect', { x: 40, y: 140, width: 220, height: 10, rx: 4, fill: '#1e293b' }),
    s('rect', { x: 60, y: 150, width: 8, height: 26, fill: '#1e293b' }), s('rect', { x: 232, y: 150, width: 8, height: 26, fill: '#1e293b' }),
    s('rect', { x: 55, y: 124, width: 70, height: 14, rx: 3, fill: '#f97316' }), s('rect', { x: 60, y: 110, width: 62, height: 14, rx: 3, fill: '#16a34a' }), s('rect', { x: 52, y: 96, width: 66, height: 14, rx: 3, fill: '#2563eb' }),
    s('rect', { x: 150, y: 74, width: 92, height: 62, rx: 6, fill: '#1e3a8a' }), s('rect', { x: 140, y: 134, width: 112, height: 6, rx: 3, fill: '#334155' }),
    s('polyline', { points: '160,122 180,110 196,114 214,96 232,86', fill: 'none', stroke: '#4ade80', 'stroke-width': 4, 'stroke-linecap': 'round' }),
    s('rect', { x: 34, y: 18, width: 74, height: 54, rx: 10, fill: '#fff' }),
    s('rect', { x: 46, y: 48, width: 10, height: 14, rx: 2, fill: '#93c5fd' }), s('rect', { x: 62, y: 38, width: 10, height: 24, rx: 2, fill: '#60a5fa' }), s('rect', { x: 78, y: 28, width: 10, height: 34, rx: 2, fill: '#2563eb' }), s('rect', { x: 94, y: 22, width: 6, height: 40, rx: 2, fill: '#16a34a' }),
    s('circle', { cx: 252, cy: 34, r: 18, fill: '#facc15' }), s('text', { x: 252, y: 41, 'text-anchor': 'middle', 'font-size': 20, 'font-weight': 800, fill: '#a16207' }, '€'));
}
