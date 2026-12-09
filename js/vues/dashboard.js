// Dashboard (menu du bouton K) : style sombre et orange, données de révision de Kendji.
import { h, aujourdhui } from '../dom.js?v=1796795307';
import { CONFIG } from '../config.js?v=1796795307';
import { missionsDuJour } from '../missions.js?v=1796795307';
import { serieJours, notePeriode, serieActuelle, dernieresSeances, progressionUes } from '../tableau.js?v=1796795307';
import { chargerTout, COURT } from './commun.js?v=1796795307';

const NS = 'http://www.w3.org/2000/svg';
const s = (tag, attrs = {}, ...enfants) => { const el = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v); el.append(...enfants); return el; };
const decaler = (iso, n) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const jjmm = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const fmt = (n) => (n === null || n === undefined ? '–' : String(n).replace('.', ','));
const PERIODES = { 7: '7 jours', 30: '30 jours', 90: '90 jours' };

export async function dashboard({ store }) {
  const [ues, { tentatives, chapitres }] = await Promise.all([chargerTout(), store.lireTout()]);
  const jour = aujourdhui();
  const j14 = serieJours(tentatives, jour, 14);
  const note14 = notePeriode(tentatives, decaler(jour, -13), jour);
  const notePrec = notePeriode(tentatives, decaler(jour, -27), decaler(jour, -14));
  const semaine = tentatives.filter((t) => t.date >= decaler(jour, -6)).length;
  const prog = progressionUes(ues, chapitres, tentatives, jour);
  const valides = prog.reduce((n, p) => n + p.valides, 0);
  const lecons = prog.reduce((n, p) => n + p.total, 0);
  const serie = serieActuelle(tentatives, jour);
  const joursMois = new Set(tentatives.filter((t) => t.date.startsWith(jour.slice(0, 7))).map((t) => t.date)).size;
  const jRestants = Math.max(0, Math.round((Date.parse(CONFIG.fin) - Date.parse(jour)) / 86400000));
  const duJour = missionsDuJour({ ues, chapitres, tentatives, jour, plan: CONFIG }).aujourdhui;
  const prochain = duJour.find((m) => !m.fait) || duJour[0];

  const delta = notePrec === null || note14 === null ? null : Math.round((note14 - notePrec) * 10) / 10;

  return h('div', { class: 'dash' },
    h('div', { class: 'dash-tete' },
      h('div', {}, h('h1', {}, 'Bonjour Kendji 👋'), h('p', {}, 'Voici où tu en es dans ton DCG aujourd\'hui.')),
      h('div', { class: 'dash-tete-droite' },
        h('span', { class: 'dash-pastille' }, '📅 ', new Date(jour + 'T12:00:00').toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })),
        h('span', { class: 'dash-pastille orange' }, `J-${jRestants} avant le 15/02`))),

    h('div', { class: 'dash-kpis' },
      kpi('Moyenne sur 14 jours', note14 === null ? '–' : `${fmt(note14)}/20`, '📈',
        delta === null ? 'pas encore de comparaison' : `${delta >= 0 ? '↑' : '↓'} ${fmt(Math.abs(delta))} pt vs 14 jours d'avant`, delta === null ? '' : delta >= 0 ? 'hausse' : 'baisse',
        etincelle(prolonger(j14.map((d) => d.note)), 20)),
      kpi('Questions répondues', String(tentatives.length), '❓', `+${semaine} ces 7 derniers jours`, semaine ? 'hausse' : '',
        etincelle(j14.map((d) => d.questions))),
      kpi('Chapitres validés', `${valides}/${lecons}`, '🏅', `il en reste ${lecons - valides}`, '',
        h('div', { class: 'dash-jauge' }, h('span', { style: `width:${lecons ? (valides / lecons) * 100 : 0}%` }))),
      kpi('Série en cours', `${serie} jour${serie > 1 ? 's' : ''}`, '🔥', `${joursMois} jour${joursMois > 1 ? 's' : ''} de travail ce mois-ci`, serie ? 'hausse' : '',
        h('div', { class: 'dash-jours' }, j14.map((d) => h('i', { class: d.questions ? 'on' : '', title: `${jjmm(d.date)} : ${d.questions ? 'travaillé' : 'repos'}` }))))),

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

// Jours sans note : on garde la dernière note connue (sinon la courbe tomberait à 0).
function prolonger(notes) {
  const premiere = notes.find((n) => n !== null) ?? 0;
  let der = premiere;
  return notes.map((n) => (n === null ? der : (der = n)));
}

function kpi(titre, valeur, icone, sousTitre, tendance, visuel) {
  return h('div', { class: 'dash-carte dash-kpi' },
    h('div', { class: 'dash-kpi-tete' }, h('span', {}, titre), h('span', { class: 'dash-icone', 'aria-hidden': 'true' }, icone)),
    h('div', { class: 'dash-valeur' }, valeur),
    h('div', { class: `dash-tendance ${tendance}` }, sousTitre),
    visuel);
}

// Petite courbe en aire (une seule série, pas d'axe).
function etincelle(valeurs, max = Math.max(1, ...valeurs)) {
  const L = 200, H = 44;
  const pts = valeurs.map((v, i) => [(i / Math.max(1, valeurs.length - 1)) * L, H - 3 - (v / max) * (H - 6)]);
  const ligne = pts.map((p) => p.join(',')).join(' ');
  const id = `deg${Math.random().toString(36).slice(2, 8)}`;
  return s('svg', { viewBox: `0 0 ${L} ${H}`, class: 'dash-etincelle', preserveAspectRatio: 'none', 'aria-hidden': 'true' },
    s('defs', {}, s('linearGradient', { id, x1: 0, x2: 0, y1: 0, y2: 1 }, s('stop', { offset: '0', 'stop-color': '#f97316', 'stop-opacity': '.45' }), s('stop', { offset: '1', 'stop-color': '#f97316', 'stop-opacity': '0' }))),
    s('polygon', { points: `0,${H} ${ligne} ${L},${H}`, fill: `url(#${id})` }),
    s('polyline', { points: ligne, fill: 'none', stroke: '#fb923c', 'stroke-width': 2, 'vector-effect': 'non-scaling-stroke', 'stroke-linejoin': 'round' }));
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
    for (let v = 0; v <= haut; v += pasY) svg.append(s('line', { x1: g, x2: L, y1: y(v), y2: y(v), stroke: '#26262b' }), s('text', { x: g - 8, y: y(v) + 4, 'text-anchor': 'end', 'font-size': 11, fill: '#8b8b93' }, String(v)));
    const bulle = h('div', { class: 'dash-bulle', hidden: true });
    const pas = Math.ceil(n / 10);
    d.forEach((p, i) => {
      const x = g + i * larg;
      const w = Math.max(2, larg - 2);
      const aujourd = p.date === jour;
      if (p.questions) svg.append(s('rect', { x: x + 1, y: y(p.questions), width: w, height: Math.max(1, y(0) - y(p.questions)), rx: Math.min(4, w / 2), fill: aujourd ? '#fb923c' : '#c2410c' }));
      if (i % pas === 0 || aujourd) svg.append(s('text', { x: x + larg / 2, y: H - 8, 'text-anchor': 'middle', 'font-size': 11, fill: aujourd ? '#fdba74' : '#8b8b93' }, aujourd ? 'auj.' : jjmm(p.date)));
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
