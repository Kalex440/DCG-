// Carte « Missions du jour » de l'accueil : check-list qui se barre toute seule.
import { h } from '../dom.js?v=1796789825';
import { chargerChapitre } from '../donnees.js?v=1796789825';
import { missionsDuJour } from '../missions.js?v=1796789825';
import { CONFIG } from '../config.js?v=1796789825';
import { COURT } from './commun.js?v=1796789825';

const MAX_RETARD = 6;
const cleCoches = (jour) => `dcg.missions.${jour}`;
const lireCoches = (jour) => { try { return new Set(JSON.parse(localStorage.getItem(cleCoches(jour))) || []); } catch { return new Set(); } };
const ecrireCoches = (jour, s) => { try { localStorage.setItem(cleCoches(jour), JSON.stringify([...s])); } catch { /* stockage bloqué */ } };

export async function carteMissions({ ues, chapitres, tentatives, jour }) {
  const base = { ues, chapitres, tentatives, jour, plan: CONFIG };
  const prevus = missionsDuJour(base).aujourdhui;
  const fiches = Object.fromEntries(await Promise.all(prevus.map(async (m) => {
    try { return [m.cle, (await chargerChapitre(m.id, m.ue)).fiche?.aRetenir || []]; } catch { return [m.cle, []]; }
  })));

  const carte = h('section', { class: 'carte missions', 'aria-label': 'Missions du jour' });
  const dessiner = () => {
    const coches = lireCoches(jour);
    const m = missionsDuJour({ ...base, fiches, coches });
    const basculer = (id) => { const s = lireCoches(jour); s.has(id) ? s.delete(id) : s.add(id); ecrireCoches(jour, s); dessiner(); };
    const pct = m.total ? Math.round((m.faites / m.total) * 100) : 100;

    carte.replaceChildren(...[
      h('div', { class: 'missions-tete' },
        h('h2', {}, 'Missions du jour'),
        h('span', { class: 'missions-date' }, new Date(jour + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'short', day: '2-digit', month: '2-digit' }))),
      h('div', { class: 'missions-score' },
        h('div', { class: 'barre-prog' }, h('span', { style: `width:${pct}%` })),
        h('strong', {}, `${m.faites}/${m.total}`)),
      m.total && m.faites === m.total ? h('p', { class: 'missions-bravo' }, '🎉 Toutes tes missions sont faites, bravo !') : null,

      ruban('Chapitres du jour'),
      m.aujourdhui.length ? h('ul', { class: 'missions-liste' }, m.aujourdhui.map((x) => ligneChapitre(x)))
        : h('p', { class: 'missions-vide' }, 'Pas de nouveau chapitre prévu aujourd\'hui.'),

      ruban(`À rattraper${m.retard.length ? ` (${m.retard.filter((x) => !x.fait).length})` : ''}`, 'retard'),
      m.retard.length ? h('ul', { class: 'missions-liste' }, m.retard.slice(0, MAX_RETARD).map((x) => ligneChapitre(x, true)),
        m.retard.length > MAX_RETARD ? h('li', { class: 'missions-plus' }, h('a', { href: '#/cours' }, `+ ${m.retard.length - MAX_RETARD} autres chapitres en retard →`)) : null)
        : h('p', { class: 'missions-vide' }, 'Aucun retard, continue comme ça !'),

      ruban('À savoir absolument'),
      m.aSavoir.length ? h('ul', { class: 'missions-liste' }, m.aSavoir.map((x) => h('li', { class: x.fait ? 'fait' : '' },
        h('button', { type: 'button', class: 'case', 'aria-pressed': String(x.fait), disabled: x.auto,
          title: x.auto ? 'Chapitre validé' : 'Cocher quand tu le sais par cœur', onclick: () => basculer(x.id) }, x.fait ? '✓' : ''),
        h('span', {}, h('small', {}, `${COURT[x.ue] || x.ue} · ${x.chapitre}`), x.texte))))
        : h('p', { class: 'missions-vide' }, 'Rien de nouveau à apprendre aujourd\'hui.'),

      h('p', { class: 'missions-note' }, 'Les chapitres se barrent quand tu valides le QCM (15/20 ou plus).')].filter(Boolean));
  };
  dessiner();
  return carte;
}

function ruban(texte, classe = '') {
  return h('div', { class: `ruban ${classe}` }, h('span', {}, texte));
}

function ligneChapitre(x, retard = false) {
  const etat = x.fait ? (retard ? 'rattrapé' : 'validé') : x.enCours ? 'en cours' : retard ? `prévu le ${x.date.slice(8, 10)}/${x.date.slice(5, 7)}` : 'à faire';
  return h('li', { class: x.fait ? 'fait' : '' },
    h('span', { class: 'case', 'aria-hidden': 'true' }, x.fait ? '✓' : ''),
    h('a', { href: `#/seance/${x.ue}/${x.id}` }, h('small', {}, `${COURT[x.ue] || x.ue} · ${etat}`), `${x.id} · ${x.titre}`));
}
