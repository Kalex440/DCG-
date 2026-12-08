import { h, aujourdhui } from '../dom.js?v=1796730011';
import { chargerUes, chargerIndex, chargerQuestions, cle } from '../donnees.js?v=1796730011';
import { chapitrePourDate } from '../plan.js?v=1796730011';
import { choisirRevision } from '../srs.js?v=1796730011';
import { CONFIG } from '../config.js?v=1796730011';

export async function accueil({ store, auth }) {
  const ues = await chargerUes();
  const { tentatives, chapitres } = await store.lireTout();
  const cartes = [];
  for (const u of ues) {
    const index = await chargerIndex(u.id);
    const ids = index.chapitres.map((c) => c.id);
    const { id, statut } = chapitrePourDate(aujourdhui(), ids, CONFIG);
    const vus = ids.filter((i) => chapitres[cle(u.id, i)]?.statut === 'Vu').length;
    const pct = Math.round((vus / ids.length) * 100);
    const chap = index.chapitres.find((c) => c.id === id);
    const st = chap && chapitres[cle(u.id, chap.id)];
    cartes.push(h('div', { class: 'carte' },
      h('h2', { style: 'margin-top:0' }, index.titre),
      h('p', { class: 'muted' }, statut === 'libre' ? 'Révision libre' : statut === 'avance' ? 'Le plan commence bientôt' : 'Chapitre du jour'),
      chap
        ? [h('p', { style: 'font-size:1.1rem;margin:.2em 0 .8em' }, `${chap.id} · ${chap.titre}`),
           st ? h('p', { class: 'muted' }, `${st.statut} · meilleur score ${st.meilleur_score} %`) : null,
           h('a', { class: 'bouton', href: `#/seance/${u.id}/${chap.id}` }, 'Commencer la séance')]
        : h('p', {}, 'Plan terminé : place aux annales.'),
      h('p', { class: 'muted', style: 'margin-top:12px' }, `Progression : ${pct} % · ${vus}/${ids.length} chapitres validés`),
      h('div', { class: 'barre-prog' }, h('span', { style: `width:${pct}%` }))));
  }
  const dues = tentatives.length
    ? choisirRevision(tentatives, await chargerQuestions([...new Set(tentatives.map((t) => t.chapitre))]), aujourdhui(), 20)
    : [];

  return h('div', {},
    h('h1', {}, 'Révisions DCG'),
    h('p', { class: 'muted' }, 'Chapitre du jour · objectif le 15/02'),
    cartes,
    h('div', { class: 'carte' },
      h('h2', {}, 'Révision'),
      h('p', {}, tentatives.length ? `${dues.length} question(s) prêtes, en commençant par tes erreurs.` : 'Fais d\'abord une séance pour débloquer la révision.'),
      tentatives.length ? h('a', { class: 'bouton secondaire', href: '#/revision' }, 'Lancer la révision') : null),
    h('p', { class: 'muted' }, auth.session ? 'Progrès synchronisés entre tes appareils.' : 'Progrès enregistrés sur cet appareil.'));
}
