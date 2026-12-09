// Roue de révision du samedi : tire au sort un chapitre vu dans la semaine, puis examen de 70 questions.
import { h, aujourdhui } from '../dom.js?v=1796798606';
import { CONFIG } from '../config.js?v=1796798606';
import { chapitresDeLaSemaine, tirer } from '../tableau.js?v=1796798606';
import { estSamedi, joursAvantSamedi } from '../examen.js?v=1796798606';
import { chargerTout, COURT } from './commun.js?v=1796798606';
import { examensDisponibles, historiqueExamens } from './examen.js?v=1796798606';

const NS = 'http://www.w3.org/2000/svg';
const s = (tag, attrs = {}, ...enfants) => { const el = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v); el.append(...enfants); return el; };
export const COULEURS = { ue5: '#14a39a', ue1: '#2563eb', ue8: '#9333ea', ue9: '#ea580c' };

export async function roue({ store }) {
  const jour = aujourdhui();
  const intro = [h('h1', {}, 'Roue de révision'),
    h('p', { class: 'muted' }, 'Chaque samedi, la roue tire au sort un chapitre vu dans la semaine. Tu passes alors un examen blanc de 70 questions en 90 minutes, avec points négatifs, indices et corrections expliquées.')];
  const historique = cartesHistorique();

  if (!estSamedi(jour)) {
    const n = joursAvantSamedi(jour);
    return h('div', {}, intro,
      h('div', { class: 'carte roue-fermee' },
        h('div', { class: 'roue-cadenas', 'aria-hidden': 'true' }, '🔒'),
        h('h2', {}, 'La roue ouvre le samedi'),
        h('p', {}, n === 1 ? 'Rendez-vous demain !' : `Encore ${n} jours : rendez-vous samedi.`),
        h('p', { class: 'muted' }, 'D\'ici là, travaille tes chapitres du jour : ce sont eux qui seront sur la roue.')),
      historique);
  }

  const [ues, { tentatives }, dispo] = await Promise.all([chargerTout(), store.lireTout(), examensDisponibles()]);
  const semaine = chapitresDeLaSemaine(ues, tentatives, jour, CONFIG);
  const secteurs = semaine.filter((c) => dispo.has(`${c.ue}/${c.id}`));
  const manquants = semaine.filter((c) => !dispo.has(`${c.ue}/${c.id}`));

  if (!secteurs.length) {
    return h('div', {}, intro, h('div', { class: 'alerte' }, semaine.length
      ? 'Les examens des chapitres de cette semaine ne sont pas encore prêts. Demande à Claude de les rédiger.'
      : 'Aucun chapitre vu cette semaine : la roue est vide.'), historique);
  }

  const n = secteurs.length;
  const part = 360 / n;
  const R = 150, C = 160;
  const point = (a, r = R) => [C + r * Math.sin((a * Math.PI) / 180), C - r * Math.cos((a * Math.PI) / 180)];
  const disque = s('g', { class: 'roue-disque' });
  secteurs.forEach((x, i) => {
    if (n === 1) disque.append(s('circle', { cx: C, cy: C, r: R, fill: COULEURS[x.ue], stroke: '#fff', 'stroke-width': 2 }));
    else {
      const [x1, y1] = point(i * part), [x2, y2] = point((i + 1) * part);
      disque.append(s('path', { d: `M${C},${C} L${x1},${y1} A${R},${R} 0 ${part > 180 ? 1 : 0} 1 ${x2},${y2} Z`, fill: COULEURS[x.ue] || '#64748b', stroke: '#fff', 'stroke-width': 2 }));
    }
    const milieu = i * part + part / 2;
    const [tx, ty] = point(milieu, R * 0.6);
    disque.append(s('text', { x: tx, y: ty, transform: `rotate(${milieu > 180 ? milieu + 90 : milieu - 90} ${tx} ${ty})`, 'text-anchor': 'middle', 'dominant-baseline': 'middle', fill: '#fff', 'font-size': 14, 'font-weight': 800 }, `${(COURT[x.ue] || x.ue).split(' ').slice(0, 2).join(' ')} · ${x.id}`));
  });
  const svg = s('svg', { viewBox: '0 0 320 330', class: 'roue-svg', role: 'img', 'aria-label': `Roue de ${n} chapitres` },
    disque,
    s('circle', { cx: C, cy: C, r: 26, fill: '#101d42', stroke: '#fff', 'stroke-width': 4 }),
    s('text', { x: C, y: C + 1, 'text-anchor': 'middle', 'dominant-baseline': 'middle', fill: '#fff', 'font-size': 12, 'font-weight': 800 }, 'DCG'),
    s('path', { d: `M${C - 14},2 L${C + 14},2 L${C},30 Z`, fill: '#f97316', stroke: '#fff', 'stroke-width': 2 }));

  const resultat = h('div', { class: 'roue-resultat', 'aria-live': 'polite' });
  let angle = 0;
  const bouton = h('button', { class: 'bouton roue-bouton', type: 'button', onclick: () => {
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
      h('ul', { class: 'examen-regles' },
        h('li', {}, '70 questions · 90 minutes (le chrono démarre quand tu commences)'),
        h('li', {}, 'Bonne réponse : +1 · avec indice : +0,5 · fausse : −0,5 · sans réponse : 0'),
        h('li', {}, 'Correction expliquée de chaque question à la fin')),
      h('a', { class: 'bouton', href: `#/examen/${x.ue}/${x.id}` }, 'Passer l\'examen →')));
  }

  return h('div', {}, intro,
    h('div', { class: 'roue-page' },
      h('div', { class: 'carte roue-zone' }, svg, bouton),
      h('div', {}, resultat,
        h('section', { class: 'carte' }, h('h2', {}, `Sur la roue cette semaine (${n})`),
          h('ul', { class: 'roue-liste' }, secteurs.map((x) => h('li', {}, h('span', { class: 'pastille', style: `background:${COULEURS[x.ue]}` }),
            h('span', {}, `${COURT[x.ue]} · ${x.id} · ${x.titre}`), h('small', { class: 'muted' }, '70 Q')))),
          manquants.length ? h('p', { class: 'muted', style: 'margin:10px 0 0' }, `Pas encore d'examen pour : ${manquants.map((x) => `${COURT[x.ue]} ${x.id}`).join(', ')}.`) : null),
        historique)));
}

function cartesHistorique() {
  const liste = historiqueExamens().slice(0, 5);
  if (!liste.length) return null;
  return h('section', { class: 'carte' }, h('h2', {}, 'Mes derniers examens'),
    h('ul', { class: 'roue-liste' }, liste.map((e) => h('li', {}, h('span', { class: 'pastille', style: `background:${COULEURS[e.ue]}` }),
      h('span', {}, `${e.date.slice(8, 10)}/${e.date.slice(5, 7)} · ${COURT[e.ue]} · ${e.id} · ${e.titre}`),
      h('strong', {}, `${String(e.sur20).replace('.', ',')}/20`)))));
}
