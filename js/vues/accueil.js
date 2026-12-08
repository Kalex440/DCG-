import { h, aujourdhui } from '../dom.js';
import { chargerIndex, chargerQuestions } from '../donnees.js';
import { chapitrePourDate } from '../plan.js';
import { choisirRevision } from '../srs.js';
import { CONFIG } from '../config.js';

export async function accueil({ store, auth }) {
  const index = await chargerIndex();
  const ids = index.chapitres.map((c) => c.id);
  const { id, statut } = chapitrePourDate(aujourdhui(), ids, CONFIG);
  const { tentatives, chapitres } = await store.lireTout();
  const vus = ids.filter((i) => chapitres[i]?.statut === 'Vu').length;
  const pct = Math.round((vus / ids.length) * 100);
  const chap = index.chapitres.find((c) => c.id === id);
  const st = chap && chapitres[chap.id];

  const dues = tentatives.length
    ? choisirRevision(tentatives, await chargerQuestions([...new Set(tentatives.map((t) => t.chapitre))]), aujourdhui(), 20)
    : [];

  return h('div', {},
    h('h1', {}, 'Révisions DCG'),
    h('div', { class: 'carte' },
      h('p', { class: 'muted' }, statut === 'libre' ? 'Révision libre aujourd\'hui' : statut === 'avance' ? 'Le plan commence bientôt' : 'Chapitre du jour'),
      chap
        ? [h('h2', {}, `${chap.id} · ${chap.titre}`),
           st ? h('p', { class: 'muted' }, `${st.statut} · meilleur score ${st.meilleur_score} %`) : null,
           h('a', { class: 'bouton', href: `#/seance/${chap.id}` }, 'Commencer la séance')]
        : h('p', {}, 'Le plan est terminé : place aux révisions et aux annales.')),
    h('div', { class: 'carte' },
      h('h2', {}, `${index.titre} : ${pct} %`),
      h('div', { class: 'barre-prog' }, h('span', { style: `width:${pct}%` })),
      h('p', { class: 'muted' }, `${vus} chapitre(s) validé(s) sur ${ids.length} · objectif le 15/02`),
      h('a', { class: 'bouton secondaire', href: '#/progression' }, 'Voir le détail')),
    h('div', { class: 'carte' },
      h('h2', {}, 'Révision'),
      h('p', {}, tentatives.length ? `${dues.length} question(s) prêtes, en commençant par tes erreurs.` : 'Fais d\'abord une séance pour débloquer la révision.'),
      tentatives.length ? h('a', { class: 'bouton secondaire', href: '#/revision' }, 'Lancer la révision') : null),
    auth.carte());
}
