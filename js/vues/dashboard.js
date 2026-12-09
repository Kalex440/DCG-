// Dashboard (menu du bouton K) : aux couleurs du site (bleu, clair / sombre), données de révision de Kendji.
import { h, aujourdhui } from '../dom.js?v=1796806931';
import { CONFIG } from '../config.js?v=1796806931';
import { missionsDuJour } from '../missions.js?v=1796806931';
import { serieJours, dernieresSeances, progressionUes, progressionHebdo } from '../tableau.js?v=1796806931';
import { chargerTout, COURT } from './commun.js?v=1796806931';

const NS = 'http://www.w3.org/2000/svg';
const s = (tag, attrs = {}, ...enfants) => { const el = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v); el.append(...enfants); return el; };
const decaler = (iso, n) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const jjmm = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const fmt = (n) => (n === null || n === undefined ? '–' : String(n).replace('.', ','));
const PERIODES = { 7: '7 jours', 30: '30 jours', 90: '90 jours' };

export async function dashboard({ store }) {
  const [ues, { tentatives, chapitres }] = await Promise.all([chargerTout(), store.lireTout()]);
  const jour = aujourdhui();
  const semaine = tentatives.filter((t) => t.date >= decaler(jour, -6)).length;
  const prog = progressionUes(ues, chapitres, tentatives, jour);
  const jRestants = Math.max(0, Math.round((Date.parse(CONFIG.fin) - Date.parse(jour)) / 86400000));
  const duJour = missionsDuJour({ ues, chapitres, tentatives, jour, plan: CONFIG }).aujourdhui;
  const prochain = duJour.find((m) => !m.fait) || duJour[0];

  return h('div', { class: 'dash' },
    h('div', { class: 'dash-tete' },
      h('div', {}, h('h1', {}, 'Bonjour Kendji 👋'), h('p', {}, 'Voici où tu en es dans ton DCG aujourd\'hui.')),
      h('div', { class: 'dash-tete-droite' },
        h('span', { class: 'dash-pastille' }, '📅 ', new Date(jour + 'T12:00:00').toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })),
        h('span', { class: 'dash-pastille accent' }, `J-${jRestants} avant le 15/02`))),

    h('div', { class: 'dash-kpis' }, ues.map((u) => carteUe(u, progressionHebdo(u, chapitres, tentatives, jour, CONFIG)))),

    activite(tentatives, jour),

    h('div', { class: 'dash-bas' },
      h('section', { class: 'dash-carte' },
        h('div', { class: 'dash-entete' }, h('h2', {}, 'Dernières séances'), h('a', { href: '#/progression' }, 'Tout voir')),
        seances(ues, tentatives)),
      h('section', { class: 'dash-carte' },
        h('div', { class: 'dash-entete' }, h('h2', {}, 'Progression par UE'), h('span', { class: 'dash-gris' }, 'leçons validées')),
        h('div', { class: 'dash-ues' }, prog.map((p) => h('div', { class: 'dash-ue' },
          h('div', { class: 'dash-ue-tete' }, h('strong', {}, COURT[p.ue] || p.titre), h('span', {}, `${p.valides}/${p.total}`, h('small', {}, p.note === null ? ' · pas de note' : ` · ${fmt(p.note)}/20`))),
          h('div', { class: 'dash-jauge' }, h('span', { style: `width:${p.total ? (p.valides / p.total) * 100 : 0}%` }))))))),

    h('section', { class: 'dash-banniere' },
      h('div', {},
        h('strong', {}, tentatives.length ? (semaine ? `Tu as répondu à ${semaine} questions cette semaine, continue !` : 'Pas de révision cette semaine : on s\'y remet aujourd\'hui ?') : 'Ton tableau de bord se remplira dès ton premier QCM.'),
        h('p', {}, prochain ? `Prochaine séance : ${COURT[prochain.ue]} · ${prochain.titre}` : 'Pas de chapitre prévu aujourd\'hui : profite-en pour faire une révision.')),
      h('a', { class: 'dash-bouton', href: prochain ? `#/seance/${prochain.ue}/${prochain.id}` : '#/revision' }, prochain ? 'Commencer la séance →' : 'Réviser →')));
}

const ICONES = { ue5: '📊', ue1: '⚖️', ue8: '💻', ue9: '🧮' };

// Carte d'une UE : % de leçons validées, et courbe hebdomadaire comparée au plan.
function carteUe(u, semaines) {
  const ic = Math.max(0, semaines.findLastIndex((w) => w.pct !== null));
  const der = semaines[ic], avant = semaines[ic - 1];
  const gain = der.valides - (avant?.valides ?? 0);
  const ecart = der.pct - der.prevu;
  const total = u.chapitres.filter((c) => !String(c.id).startsWith('0-')).length;
  return h('div', { class: 'dash-carte dash-kpi' },
    h('div', { class: 'dash-kpi-tete' }, h('span', {}, u.titre), h('span', { class: 'dash-icone', 'aria-hidden': 'true' }, ICONES[u.id] || '📘')),
    h('div', { class: 'dash-valeur' }, `${der.pct} %`, h('small', { class: 'dash-sous-valeur' }, ` ${der.valides}/${total} leçons`)),
    h('div', { class: `dash-tendance ${gain > 0 ? 'hausse' : ''}` }, gain > 0 ? `↑ +${gain} leçon${gain > 1 ? 's' : ''} validée${gain > 1 ? 's' : ''} cette semaine` : 'aucune leçon validée cette semaine'),
    h('div', { class: `dash-tendance ${ecart >= 0 ? 'hausse' : 'baisse'}` }, ecart >= 0 ? (ecart ? `en avance de ${ecart} pts sur le plan` : 'pile dans le plan') : `en retard de ${-ecart} pts sur le plan`),
    courbeHebdo(semaines, COURT[u.id] || u.titre),
    h('div', { class: 'dash-legende' }, h('span', {}, h('i', { class: 'trait' }), 'ta progression'), h('span', {}, h('i', { class: 'pointille' }), 'plan')));
}

// Progression cumulée par semaine (0 → 100 %) sur toute la période, avec le plan en pointillés.
function courbeHebdo(semaines, nom) {
  const L = 240, H = 84, hm = 6, b = 16;
  const x = (i) => 4 + (i / Math.max(1, semaines.length - 1)) * (L - 8);
  const y = (v) => hm + (1 - v / 100) * (H - hm - b);
  const faites = semaines.map((w, i) => [i, w]).filter(([, w]) => w.pct !== null);
  const ligne = faites.map(([i, w]) => `${x(i)},${y(w.pct)}`).join(' ');
  const id = `deg${Math.random().toString(36).slice(2, 8)}`;
  const der = faites.at(-1);
  const svg = s('svg', { viewBox: `0 0 ${L} ${H}`, class: 'dash-hebdo', role: 'img', 'aria-label': `${nom} : ${der ? der[1].pct : 0} % des leçons validées` },
    s('defs', {}, s('linearGradient', { id, x1: 0, x2: 0, y1: 0, y2: 1 }, s('stop', { offset: '0', style: 'stop-color:var(--d-accent)', 'stop-opacity': '.3' }), s('stop', { offset: '1', style: 'stop-color:var(--d-accent)', 'stop-opacity': '0' }))),
    s('line', { x1: 0, x2: L, y1: y(0), y2: y(0), style: 'stroke:var(--d-grille)' }), s('line', { x1: 0, x2: L, y1: y(100), y2: y(100), style: 'stroke:var(--d-grille)', 'stroke-dasharray': '2 4' }),
    s('polyline', { points: semaines.map((w, i) => `${x(i)},${y(w.prevu)}`).join(' '), fill: 'none', style: 'stroke:var(--d-gris)', 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }),
    s('text', { x: 2, y: H - 3, 'font-size': 9, style: 'fill:var(--d-gris)' }, jjmm(semaines[0].debut)),
    s('text', { x: L - 2, y: H - 3, 'font-size': 9, style: 'fill:var(--d-gris)', 'text-anchor': 'end' }, '15/02'));
  if (faites.length > 1) svg.append(s('polygon', { points: `${x(faites[0][0])},${y(0)} ${ligne} ${x(der[0])},${y(0)}`, fill: `url(#${id})` }), s('polyline', { points: ligne, fill: 'none', style: 'stroke:var(--d-accent)', 'stroke-width': 2, 'stroke-linejoin': 'round' }));
  semaines.forEach((w, i) => {
    const titre = `Semaine du ${jjmm(w.debut)} au ${jjmm(w.fin)} : ${w.pct === null ? 'à venir' : `${w.pct} % validé (${w.valides} leçon${w.valides > 1 ? 's' : ''})`}, plan ${w.prevu} %`;
    if (w.pct !== null) svg.append(s('circle', { cx: x(i), cy: y(w.pct), r: w.courante ? 4 : 2.5, style: 'fill:var(--d-accent);stroke:var(--d-carte)', 'stroke-width': 1.5 }, s('title', {}, titre)));
    else svg.append(s('rect', { x: x(i) - 6, y: 0, width: 12, height: H - b, fill: 'transparent' }, s('title', {}, titre)));
  });
  return svg;
}

// Histogramme des questions par jour, avec choix de période et info-bulle.
function activite(tentatives, jour) {
  const carte = h('section', { class: 'dash-carte dash-activite' });
  let n = 30;
  const dessiner = () => {
    const d = serieJours(tentatives, jour, n);
    const total = d.reduce((x, y) => x + y.questions, 0);
    const justes = d.reduce((x, y) => x + y.justes, 0);
    const max = Math.max(5, ...d.map((x) => x.questions));
    const pasY = max <= 10 ? 5 : max <= 40 ? 10 : max <= 100 ? 25 : 50;
    const haut = Math.ceil(max / pasY) * pasY;
    const L = 760, H = 230, g = 34, b = 26, hm = 10;
    const larg = (L - g) / n;
    const y = (v) => hm + (1 - v / haut) * (H - hm - b);
    const svg = s('svg', { viewBox: `0 0 ${L} ${H}`, width: '100%', role: 'img', 'aria-label': `Questions par jour sur ${PERIODES[n]}` });
    for (let v = 0; v <= haut; v += pasY) svg.append(s('line', { x1: g, x2: L, y1: y(v), y2: y(v), style: 'stroke:var(--d-grille)' }), s('text', { x: g - 8, y: y(v) + 4, 'text-anchor': 'end', 'font-size': 11, style: 'fill:var(--d-gris)' }, String(v)));
    const bulle = h('div', { class: 'dash-bulle', hidden: true });
    const pas = Math.ceil(n / 10);
    d.forEach((p, i) => {
      const x = g + i * larg;
      const w = Math.max(2, larg - 2);
      const aujourd = p.date === jour;
      if (p.questions) svg.append(s('rect', { x: x + 1, y: y(p.questions), width: w, height: Math.max(1, y(0) - y(p.questions)), rx: Math.min(4, w / 2), style: `fill:var(${aujourd ? '--d-accent' : '--d-accent-clair'})`, opacity: aujourd ? 1 : .55 }));
      if (i % pas === 0 || aujourd) svg.append(s('text', { x: x + larg / 2, y: H - 8, 'text-anchor': 'middle', 'font-size': 11, style: `fill:var(${aujourd ? '--d-accent' : '--d-gris'})`, 'font-weight': aujourd ? 700 : 400 }, aujourd ? 'auj.' : jjmm(p.date)));
      const zone = s('rect', { x, y: 0, width: larg, height: H - b, fill: 'transparent', tabindex: '-1' });
      const montrer = () => {
        bulle.hidden = false;
        bulle.replaceChildren(h('strong', {}, new Date(p.date + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'short', day: '2-digit', month: 'short' })),
          h('span', {}, `${p.questions} question${p.questions > 1 ? 's' : ''}`), h('span', {}, p.note === null ? 'pas de note' : `note ${fmt(p.note)}/20`));
        bulle.style.left = `${((x + larg / 2) / L) * 100}%`;
      };
      zone.addEventListener('mouseenter', montrer);
      zone.addEventListener('mouseleave', () => { bulle.hidden = true; });
      svg.append(zone);
    });
    carte.replaceChildren(
      h('div', { class: 'dash-entete' },
        h('div', {}, h('h2', {}, 'Activité'), h('div', { class: 'dash-gris' }, 'Questions répondues par jour')),
        h('div', { class: 'dash-periodes', role: 'group', 'aria-label': 'Période' }, Object.entries(PERIODES).map(([k, t]) =>
          h('button', { type: 'button', class: +k === n ? 'actif' : '', 'aria-pressed': String(+k === n), onclick: () => { n = +k; dessiner(); } }, t)))),
      h('div', { class: 'dash-chiffres' },
        h('div', {}, h('span', { class: 'dash-gris' }, 'Total'), h('strong', {}, String(total))),
        h('div', {}, h('span', { class: 'dash-gris' }, 'Bonnes réponses'), h('strong', {}, total ? `${Math.round((justes / total) * 100)} %` : '–')),
        h('div', {}, h('span', { class: 'dash-gris' }, 'Note moyenne'), h('strong', {}, total ? `${fmt(Math.round((justes / total) * 200) / 10)}/20` : '–'))),
      h('div', { class: 'dash-graphe' }, svg, bulle),
      ...(total ? [] : [h('p', { class: 'dash-gris', style: 'margin:6px 0 0' }, 'Les barres apparaîtront après tes premiers QCM.')]));
  };
  dessiner();
  return carte;
}

function seances(ues, tentatives) {
  const liste = dernieresSeances(tentatives, 6);
  if (!liste.length) return h('p', { class: 'dash-gris' }, 'Aucune séance pour l\'instant. Lance le chapitre du jour !');
  const titre = (ue, id) => ues.find((u) => u.id === ue)?.chapitres.find((c) => c.id === id)?.titre || id;
  return h('ul', { class: 'dash-seances' }, liste.map((x) => h('li', {},
    h('span', { class: 'dash-ue-badge', style: `background:var(--${x.ue})` }, (COURT[x.ue] || x.ue).split(' ').slice(0, 2).join(' ')),
    h('a', { href: `#/seance/${x.ue}/${x.id}` }, h('strong', {}, `${x.id} · ${titre(x.ue, x.id)}`), h('small', {}, `${jjmm(x.date)} · ${x.n} question${x.n > 1 ? 's' : ''}`)),
    h('span', { class: 'dash-note' }, `${fmt(x.note)}/20`, h('small', { class: x.note >= 15 ? 'ok' : 'ko' }, x.note >= 15 ? '✓ réussi' : '↻ à renforcer')))));
}
