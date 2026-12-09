// Roue de révision : tire au sort un chapitre à réviser, en priorité parmi les plus fragiles.
import { h, aujourdhui } from '../dom.js?v=1796795307';
import { CONFIG } from '../config.js?v=1796795307';
import { secteursRoue, tirer } from '../tableau.js?v=1796795307';
import { chargerTout, COURT } from './commun.js?v=1796795307';

const NS = 'http://www.w3.org/2000/svg';
const s = (tag, attrs = {}, ...enfants) => { const el = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v); el.append(...enfants); return el; };
const COULEURS = { ue5: '#14a39a', ue1: '#2563eb', ue8: '#9333ea', ue9: '#ea580c' };

export async function roue({ store }) {
  const [ues, { tentatives, chapitres }] = await Promise.all([chargerTout(), store.lireTout()]);
  const secteurs = secteursRoue(ues, chapitres, tentatives, aujourdhui(), CONFIG, 8);
  const n = secteurs.length;
  const part = 360 / n;
  const R = 150, C = 160;
  const point = (a, r = R) => [C + r * Math.sin((a * Math.PI) / 180), C - r * Math.cos((a * Math.PI) / 180)];

  const disque = s('g', { class: 'roue-disque' });
  secteurs.forEach((x, i) => {
    const [x1, y1] = point(i * part), [x2, y2] = point((i + 1) * part);
    disque.append(s('path', { d: `M${C},${C} L${x1},${y1} A${R},${R} 0 ${part > 180 ? 1 : 0} 1 ${x2},${y2} Z`, fill: COULEURS[x.ue] || '#64748b', stroke: '#fff', 'stroke-width': 2 }));
    const milieu = i * part + part / 2;
    const [tx, ty] = point(milieu, R * 0.62);
    disque.append(s('text', { x: tx, y: ty, transform: `rotate(${milieu > 180 ? milieu + 90 : milieu - 90} ${tx} ${ty})`, 'text-anchor': 'middle', 'dominant-baseline': 'middle', fill: '#fff', 'font-size': 13, 'font-weight': 800 }, `${(COURT[x.ue] || x.ue).split(' ').slice(0, 2).join(' ')} · ${x.id}`));
  });
  const svg = s('svg', { viewBox: '0 0 320 330', class: 'roue-svg', role: 'img', 'aria-label': `Roue de ${n} chapitres` },
    disque,
    s('circle', { cx: C, cy: C, r: 26, fill: '#101d42', stroke: '#fff', 'stroke-width': 4 }),
    s('text', { x: C, y: C + 1, 'text-anchor': 'middle', 'dominant-baseline': 'middle', fill: '#fff', 'font-size': 12, 'font-weight': 800 }, 'DCG'),
    s('path', { d: `M${C - 14},2 L${C + 14},2 L${C},30 Z`, fill: '#f97316', stroke: '#fff', 'stroke-width': 2 }));

  const resultat = h('div', { class: 'roue-resultat', 'aria-live': 'polite' });
  let angle = 0;
  const bouton = h('button', { class: 'bouton roue-bouton', type: 'button', onclick: () => {
    if (n < 1) return;
    bouton.disabled = true;
    resultat.replaceChildren(h('p', { class: 'muted' }, 'La roue tourne…'));
    const t = tirer(n);
    angle += t.angle - (angle % 360);
    const lent = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    disque.style.transition = lent ? 'transform 4s cubic-bezier(.17,.67,.12,1)' : 'none';
    disque.style.transform = `rotate(${angle}deg)`;
    setTimeout(() => { bouton.disabled = false; bouton.textContent = '🎯 Relancer la roue'; afficher(secteurs[t.i]); }, lent ? 4100 : 50);
  } }, '🎯 Lancer la roue');

  function afficher(x) {
    resultat.replaceChildren(h('div', { class: 'carte roue-choix', style: `border-left:6px solid ${COULEURS[x.ue]}` },
      h('p', { class: 'muted', style: 'margin:0' }, `${COURT[x.ue]} · chapitre ${x.id}`),
      h('h2', { style: 'margin:.2em 0 .4em' }, x.titre),
      h('p', { class: 'muted' }, x.vu ? `Déjà validé (meilleur score ${Math.round(x.score / 5 * 10) / 10}/20) : une révision pour ne pas l'oublier.` : x.score ? `Meilleur score : ${Math.round(x.score / 5 * 10) / 10}/20, à renforcer.` : 'Pas encore travaillé : c\'est le moment de t\'y mettre.'),
      h('div', { style: 'display:flex;gap:10px;flex-wrap:wrap' },
        h('a', { class: 'bouton', href: `#/seance/${x.ue}/${x.id}` }, 'Faire la séance →'),
        h('a', { class: 'bouton secondaire', href: '#/revision' }, 'Réviser mes erreurs'))));
  }

  return h('div', {},
    h('h1', {}, 'Roue de révision'),
    h('p', { class: 'muted' }, 'Pas d\'idée de quoi réviser ? Lance la roue : elle choisit parmi les chapitres déjà au programme, en mettant en premier ceux où tu as le plus de mal.'),
    h('div', { class: 'roue-page' },
      h('div', { class: 'carte roue-zone' }, svg, bouton),
      h('div', {}, resultat,
        h('section', { class: 'carte' }, h('h2', {}, `Sur la roue (${n})`),
          h('ul', { class: 'roue-liste' }, secteurs.map((x) => h('li', {}, h('span', { class: 'pastille', style: `background:${COULEURS[x.ue]}` }),
            h('span', {}, `${COURT[x.ue]} · ${x.id} · ${x.titre}`), h('small', { class: 'muted' }, x.vu ? 'validé' : x.score ? `${Math.round(x.score / 5 * 10) / 10}/20` : 'à faire'))))))));
}
