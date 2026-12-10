// Examen blanc du samedi : 70 questions, chrono de 90 min lancé au démarrage, indices, points négatifs.
import { h, aujourdhui } from '../dom.js?v=1796919425';
import { noterExamen, tempsRestant, chrono, estSamedi, BAREME } from '../examen.js?v=1796919425';
import { COURT } from './commun.js?v=1796919425';

const CLE_EN_COURS = (k) => `dcg.examen.${k}`;
const CLE_HISTO = 'dcg.examens';
const lire = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const ecrire = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* stockage bloqué */ } };

export async function examensDisponibles() {
  try { return new Set(await (await fetch('data/examens.json')).json()); } catch { return new Set(); }
}
export const historiqueExamens = () => lire(CLE_HISTO, []);

let minuteur = null;
const pl = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;

export async function examen(ctx, ue, id) {
  clearInterval(minuteur);
  const k = `${ue}/${id}`;
  const enCours = lire(CLE_EN_COURS(k), null);
  if (!enCours && !estSamedi(aujourdhui())) {
    return h('div', {}, h('h1', {}, 'Examen du samedi'), h('div', { class: 'alerte' }, 'Les examens blancs s\'ouvrent le samedi, depuis la ', h('a', { href: '#/roue' }, 'roue de révision'), '.'));
  }
  const rep = await fetch(`data/${ue}/examen/${id}.json`);
  if (!rep.ok) return h('div', {}, h('h1', {}, 'Examen'), h('div', { class: 'alerte' }, 'Cet examen n\'est pas encore disponible.'));
  const ex = await rep.json();
  const titre = [h('p', { class: 'muted', style: 'margin:0' }, `${COURT[ue]} · chapitre ${id} · examen blanc`), h('h1', { style: 'margin-top:.2em' }, ex.titre)];
  const page = h('div', { class: 'examen' });

  const accueil = () => page.replaceChildren(...titre,
    h('div', { class: 'carte' },
      h('h2', {}, 'Avant de commencer'),
      h('ul', { class: 'examen-regles' },
        h('li', {}, h('strong', {}, '70 questions'), ' à choix multiple sur ce chapitre.'),
        h('li', {}, h('strong', {}, '90 minutes'), ' : le chronomètre démarre dès que tu cliques sur « Commencer ». À zéro, ta copie est rendue automatiquement.'),
        h('li', {}, 'Barème : bonne réponse ', h('strong', {}, '+1'), ', bonne réponse après indice ', h('strong', {}, '+0,5'), ', réponse fausse ', h('strong', {}, '−0,5'), ', sans réponse ', h('strong', {}, '0'), '. Dans le doute, tu peux ne pas répondre.'),
        h('li', {}, 'Un bouton 💡 donne un indice pour chaque question.'),
        h('li', {}, 'La correction expliquée s\'affiche quand tu rends ta copie.')),
      h('button', { class: 'bouton', type: 'button', onclick: () => { ecrire(CLE_EN_COURS(k), { debut: Date.now(), reponses: {}, indices: [] }); epreuve(); } }, '▶ Commencer le QCM (90 min)')));

  function epreuve() {
    const etat = lire(CLE_EN_COURS(k), null);
    const sauver = () => ecrire(CLE_EN_COURS(k), etat);
    const compteur = h('span', { class: 'examen-compteur' });
    const temps = h('strong', { class: 'examen-temps', 'aria-live': 'off' });
    const majCompteur = () => { compteur.textContent = `${Object.keys(etat.reponses).length}/70 répondues`; };
    const tic = () => {
      const r = tempsRestant(etat.debut, Date.now());
      temps.textContent = `⏱ ${chrono(r)}`;
      temps.classList.toggle('urgent', r <= 300);
      if (r <= 0) rendre(true);
    };
    const barre = h('div', { class: 'examen-barre' }, temps, compteur,
      h('button', { class: 'bouton petit', type: 'button', onclick: () => {
        const manque = 70 - Object.keys(etat.reponses).length;
        if (!manque || confirm(`Il reste ${manque} question${manque > 1 ? 's' : ''} sans réponse (0 point). Rendre ta copie maintenant ?`)) rendre(false);
      } }, 'Rendre ma copie'));
    const liste = ex.questions.map((q, i) => {
      const indice = h('p', { class: 'examen-indice', hidden: !etat.indices.includes(i) }, '💡 ', q.indice);
      const boutonIndice = h('button', { type: 'button', class: 'examen-btn-indice', disabled: etat.indices.includes(i), onclick: () => {
        if (!etat.indices.includes(i)) { etat.indices.push(i); sauver(); }
        indice.hidden = false; boutonIndice.disabled = true; boutonIndice.textContent = '💡 Indice affiché (+0,5 max)';
      } }, etat.indices.includes(i) ? '💡 Indice affiché (+0,5 max)' : '💡 Indice');
      const nom = `q${i}`;
      return h('fieldset', { class: 'carte examen-question', id: `question-${i}` },
        h('legend', {}, h('span', { class: 'examen-num' }, `${i + 1}`), q.q),
        q.choix.map((c, j) => h('label', { class: 'examen-choix' },
          h('input', { type: 'radio', name: nom, value: j, checked: etat.reponses[i] === j ? true : false, onchange: () => { etat.reponses[i] = j; sauver(); majCompteur(); } }), c)),
        h('div', { class: 'examen-actions' }, boutonIndice,
          h('button', { type: 'button', class: 'examen-effacer', onclick: (e) => {
            delete etat.reponses[i]; sauver(); majCompteur();
            for (const r of e.target.closest('fieldset').querySelectorAll('input')) r.checked = false;
          } }, 'Effacer ma réponse')),
        indice);
    });
    page.replaceChildren(...titre, barre, ...liste);
    majCompteur(); tic();
    minuteur = setInterval(() => { if (!document.body.contains(page)) { clearInterval(minuteur); return; } tic(); }, 1000);

    function rendre(auto) {
      clearInterval(minuteur);
      const note = noterExamen(ex.questions, etat.reponses, new Set(etat.indices));
      const histo = historiqueExamens();
      histo.unshift({ ue, id, titre: ex.titre, date: aujourdhui(), sur20: note.sur20, points: note.points, duree: Math.min(90 * 60, Math.round((Date.now() - etat.debut) / 1000)) });
      ecrire(CLE_HISTO, histo.slice(0, 50));
      ecrire(CLE_EN_COURS(k), null);
      correction(note, etat, auto);
    }
  }

  function correction(note, etat, auto) {
    let erreursSeules = false;
    const zone = h('div');
    const dessiner = () => zone.replaceChildren(...ex.questions.map((q, i) => {
      const r = etat.reponses[i];
      const juste = r === q.bonne;
      if (erreursSeules && juste) return null;
      const pts = r === undefined ? BAREME.vide : juste ? (etat.indices.includes(i) ? BAREME.justeIndice : BAREME.juste) : BAREME.fausse;
      return h('div', { class: `carte examen-corrige ${r === undefined ? 'vide' : juste ? 'ok' : 'ko'}` },
        h('p', { class: 'examen-corrige-tete' }, h('strong', {}, `${i + 1}. ${q.q}`), h('span', {}, `${pts > 0 ? '+' : ''}${String(pts).replace('.', ',')}`)),
        h('ul', {}, q.choix.map((c, j) => h('li', { class: j === q.bonne ? 'bonne' : j === r ? 'choisie' : '' }, j === q.bonne ? '✓ ' : j === r ? '✗ ' : '', c))),
        r === undefined ? h('p', { class: 'muted', style: 'margin:.2em 0' }, 'Sans réponse.') : null,
        h('p', { class: 'explication' }, h('strong', {}, 'Correction : '), q.explication));
    }).filter(Boolean));
    dessiner();
    page.replaceChildren(...titre,
      h('div', { class: 'carte examen-score' },
        auto ? h('p', { class: 'alerte', style: 'margin-top:0' }, '⏱ Temps écoulé : ta copie a été rendue automatiquement.') : null,
        h('div', { class: 'examen-note' }, `${String(note.sur20).replace('.', ',')}/20`),
        h('p', {}, `${String(note.points).replace('.', ',')} point${Math.abs(note.points) > 1 ? 's' : ''} sur 70 · ${pl(note.justes, 'juste')} · ${pl(note.avecIndice, 'juste')} avec indice · ${pl(note.fausses, 'fausse')} (−${String(note.fausses * 0.5).replace('.', ',')}) · ${note.vides} sans réponse`),
        h('p', { class: `etiquette ${note.sur20 >= 15 ? 'ok' : 'ko'}`, style: 'display:inline-block' }, note.sur20 >= 15 ? 'Objectif 15/20 atteint 🎉' : 'Sous l\'objectif de 15/20 : relis la correction'),
        h('div', { style: 'display:flex;gap:10px;flex-wrap:wrap;margin-top:12px' },
          h('button', { class: 'bouton secondaire', type: 'button', onclick: (e) => { erreursSeules = !erreursSeules; e.target.textContent = erreursSeules ? 'Voir toutes les questions' : 'Voir seulement mes erreurs'; dessiner(); } }, 'Voir seulement mes erreurs'),
          h('a', { class: 'bouton secondaire', href: '#/roue' }, 'Retour à la roue'))),
      h('h2', {}, 'Correction détaillée'), zone);
    window.scrollTo(0, 0);
  }

  if (enCours) epreuve(); else accueil();
  return page;
}
