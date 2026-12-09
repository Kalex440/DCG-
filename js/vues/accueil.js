import { h, aujourdhui } from '../dom.js?v=1796797513';
import { cle, chargerQuestions } from '../donnees.js?v=1796797513';
import { missionsDuJour } from '../missions.js?v=1796797513';
import { choisirRevision } from '../srs.js?v=1796797513';
import { CONFIG } from '../config.js?v=1796797513';
import { notesParJour, moyenneRecente, joursDeTravail, calendrier, salutation } from '../stats.js?v=1796797513';
import { chargerTout, COURT, couleur, ligneChapitre, sur20 } from './commun.js?v=1796797513';
import { courbeNotes, anneau, illustration } from './graphique.js?v=1796797513';
import { carteMissions } from './missions.js?v=1796797513';
import { phraseDuJour } from '../motivation.js?v=1796797513';
import { dansLePlan } from '../plan.js?v=1796797513';

export async function accueil({ store, auth }) {
  const [ues, { tentatives, chapitres }] = await Promise.all([chargerTout(), store.lireTout()]);
  const jour = aujourdhui();
  const notes = notesParJour(tentatives);
  const recentes = tentatives.filter((t) => t.date >= decaler(jour, -13));
  const moy14 = recentes.length ? Math.round((recentes.filter((t) => t.juste).length / recentes.length) * 200) / 10 : null;
  const total = ues.reduce((n, u) => n + u.chapitres.length, 0);
  // Carte « chapitres validés » : seulement les leçons du plan (sans les chapitres de méthode).
  const lecons = ues.flatMap((u) => u.chapitres.filter(dansLePlan).map((c) => cle(u.id, c.id)));
  const valides = lecons.filter((k) => chapitres[k]?.statut === 'Vu').length;
  const reste = lecons.length - valides;

  // Chapitre du jour de chaque UE ; « cours en cours » = dernier chapitre commencé, sinon chapitre du jour de la 1re UE.
  const duJour = missionsDuJour({ ues, chapitres, tentatives, jour, plan: CONFIG }).aujourdhui.map((m) => { const u = ues.find((x) => x.id === m.ue); return { u, c: u.chapitres.find((c) => c.id === m.id) }; });
  const enCours = derniereEnCours(ues, tentatives, chapitres) || duJour[0];
  const avancement = enCours ? avancementChapitre(enCours.u, enCours.c, tentatives) : 0;

  const dues = tentatives.length ? choisirRevision(tentatives, await chargerQuestions([...new Set(tentatives.map((t) => t.chapitre))]), jour, 20) : [];
  const cal = calendrier(ues, chapitres, jour, CONFIG, 5);
  const suggestions = suggerer(ues, chapitres, notes, duJour);
  const missions = await carteMissions({ ues, chapitres, tentatives, jour });

  return h('div', { class: 'page-accueil' }, missions, h('div', { class: 'colonne-principale' },
    h('section', { class: 'carte hero' },
      h('div', {},
        h('h1', {}, `${salutation(new Date().getHours())} Kendji !`),
        h('p', { class: 'muted' }, 'Prêt à avancer sur ton DCG aujourd\'hui ? Une séance d\'une heure suffit.'),
        h('p', { class: 'phrase-jour' }, h('span', { 'aria-hidden': 'true' }, '💪 '), phraseDuJour(jour)),
        h('div', { class: 'puces' }, ues.map((u) => h('span', { class: 'puce' }, COURT[u.id] || u.titre)))),
      illustration()),

    h('div', { class: 'grille-stats' },
      h('div', { class: 'carte stat-principale' }, anneau(moy14 === null ? 0 : Math.round(moy14 * 5)),
        h('div', {}, h('p', { class: 'muted', style: 'margin:0' }, 'Ton parcours vers 15/20'),
          h('p', { style: 'font-weight:800;font-size:1.1rem;margin:.2em 0' }, moy14 === null ? 'Pas encore de note' : `Moyenne des 14 derniers jours : ${moy14}/20`),
          h('div', { class: 'barre-prog' }, h('span', { style: `width:${moy14 === null ? 0 : Math.min(100, (moy14 / 15) * 100)}%;background:#16a34a` })),
          duJour.length ? h('p', { class: 'muted', style: 'margin:.4em 0 0' }, `Chapitre${duJour.length > 1 ? 's' : ''} du jour : `, duJour.flatMap((d, i) => [i ? ' + ' : null, h('strong', {}, `${COURT[d.u.id]} · ${d.c.titre}`)])) : null)),
      stat('▶', '#dbeafe', String(tentatives.length), 'questions répondues'),
      stat('🏅', '#fef3c7', `${valides}/${lecons.length}`, ['chapitres validés', h('br'), h('strong', { class: 'reste' }, reste ? `il en reste ${reste}` : 'tout est validé 🎉')]),
      stat('🔥', '#ffedd5', ((n) => `${n} jour${n > 1 ? 's' : ''}`)(joursDeTravail(tentatives, jour)), 'de travail ce mois-ci')),

    h('div', { class: 'grille-accueil' },
      h('div', {},
        enCours ? h('section', { class: 'carte' }, h('h2', {}, 'Cours en cours'),
          h('div', { class: 'en-cours' },
            h('div', { class: 'vignette', style: `background:linear-gradient(135deg,#1e3a8a,${couleur(enCours.u.id)})` }, '📘'),
            h('div', { style: 'flex:1' },
              h('h3', { style: 'margin:0 0 4px' }, `${enCours.c.id} · ${enCours.c.titre}`),
              h('p', { class: 'muted', style: 'margin:0 0 10px' }, enCours.u.titre),
              h('div', { style: 'display:flex;gap:12px;align-items:center' }, h('div', { class: 'barre-prog', style: 'flex:1' }, h('span', { style: `width:${avancement}%` })), h('strong', {}, `${avancement} %`)),
              h('p', {}, h('a', { class: 'bouton', href: `#/seance/${enCours.u.id}/${enCours.c.id}` }, avancement >= 100 ? 'Refaire la séance →' : avancement ? 'Continuer le cours →' : 'Commencer la séance →'))))) : null,

        h('section', { class: 'carte' },
          h('div', { class: 'entete' }, h('h2', {}, 'Tes notes par UE'), h('a', { class: 'lien', href: '#/progression' }, 'Tout le détail →')),
          h('div', { class: 'legende' }, ues.map((u) => h('span', {}, h('i', { style: `background:${couleur(u.id)}` }), COURT[u.id] || u.titre))),
          Object.keys(notes).length ? courbeNotes(Object.fromEntries(ues.map((u) => [u.id, notes[u.id] || []]))) : h('p', { class: 'muted' }, 'Ta courbe apparaîtra après tes premiers QCM.'),
          h('h3', { style: 'font-size:1rem;margin:18px 0 6px' }, 'Moyenne de tes 3 dernières notes'),
          h('div', { class: 'moyennes' }, ues.flatMap((u) => {
            const m = moyenneRecente(notes[u.id] || []);
            return [h('strong', {}, COURT[u.id] || u.titre),
              h('div', { class: 'jauge' }, h('span', { style: `width:${((m ?? 0) / 20) * 100}%;background:${couleur(u.id)}` }), h('b')),
              h('strong', {}, m === null ? '–' : String(m)),
              h('span', { class: `etiquette ${m === null ? 'neutre' : m >= 15 ? 'ok' : 'ko'}` }, m === null ? 'pas de note' : m >= 15 ? 'objectif atteint' : 'à renforcer')];
          }))),

        h('section', { class: 'carte' }, h('h2', {}, 'Suggestions pour toi'),
          h('div', { class: 'suggestions' }, suggestions.map(({ u, c, raison }) => h('div', { class: 'suggestion' },
            h('span', { class: 'pastille', style: `background:${couleur(u.id)}` }), h('strong', {}, `${c.id} · ${c.titre}`), h('span', { class: 'muted' }, `${COURT[u.id]} · ${raison}`),
            h('a', { class: 'bouton secondaire', href: `#/seance/${u.id}/${c.id}` }, chapitres[cle(u.id, c.id)] ? 'Continuer' : 'Commencer'))))),

        h('section', { class: 'carte' },
          h('div', { class: 'entete' }, h('h2', {}, 'Mes cours'), h('a', { class: 'lien', href: '#/cours' }, `${total} chapitres →`)),
          h('div', { class: 'cours-ue' }, ues.map((u) => h('div', {},
            h('h3', {}, h('span', { class: 'pastille', style: `background:${couleur(u.id)}` }), u.titre),
            u.chapitres.slice(0, 5).map((c) => ligneChapitre(u, c, chapitres))))))),

      h('div', {},
        h('section', { class: 'carte' },
          h('div', { class: 'entete' }, h('h2', {}, 'Ton calendrier'), h('a', { class: 'lien', href: '#/cours' }, 'Voir tout →')),
          cal.length ? h('ul', { class: 'calendrier' }, cal.map((x) => h('li', {},
            h('span', { class: `point ${x.etat === 'à venir' ? 'a-venir' : ''}` }),
            h('a', { href: `#/seance/${x.ue}/${x.id}`, style: 'color:inherit;text-decoration:none' }, h('small', {}, x.etat === 'à venir' ? `Prévu le ${x.date.slice(8, 10)}/${x.date.slice(5, 7)}` : x.etat === 'en retard' ? 'En retard' : 'Aujourd\'hui'), h('strong', {}, `${x.id} · ${x.titre}`)),
            h('small', {}, x.ue.toUpperCase())))) : h('p', { class: 'muted' }, 'Tout est à jour, bravo !'),
          dues.length ? h('p', {}, h('a', { class: 'bouton secondaire', href: '#/revision' }, `Réviser ${dues.length} questions`)) : null),
        badgesCarte(ues, chapitres),
        h('p', { class: 'muted' }, auth.session ? 'Progrès synchronisés entre tes appareils.' : 'Progrès enregistrés sur cet appareil.')))));
}

function stat(icone, fond, valeur, libelle) {
  return h('div', { class: 'carte' }, h('div', { class: 'icone', style: `background:${fond}` }, icone), h('div', { class: 'stat-valeur' }, valeur), h('div', { class: 'muted' }, libelle));
}

function decaler(iso, n) {
  const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10);
}

function derniereEnCours(ues, tentatives, chapitres) {
  for (const t of [...tentatives].reverse()) {
    if (chapitres[t.chapitre]?.statut === 'Vu') continue;
    const [ue, id] = t.chapitre.includes('/') ? t.chapitre.split('/') : ['ue5', t.chapitre];
    const u = ues.find((x) => x.id === ue); const c = u?.chapitres.find((x) => x.id === id);
    if (c) return { u, c };
  }
  return null;
}

function avancementChapitre(u, c, tentatives) {
  const k = cle(u.id, c.id);
  const faites = new Set(tentatives.filter((t) => t.chapitre === k).map((t) => t.question)).size;
  return Math.min(100, Math.round((faites / 15) * 100));
}

function suggerer(ues, chapitres, notes, duJour) {
  const res = [];
  const faibles = ues.map((u) => ({ u, m: moyenneRecente(notes[u.id] || []) })).filter((x) => x.m !== null && x.m < 15).sort((a, b) => a.m - b.m);
  for (const { u, m } of faibles) {
    const prevus = u.chapitres.filter(dansLePlan);
    const c = prevus.find((x) => chapitres[cle(u.id, x.id)]?.statut === 'En cours') || prevus.find((x) => !chapitres[cle(u.id, x.id)]);
    if (c) res.push({ u, c, raison: `moyenne ${m}/20, à renforcer` });
  }
  for (const { u, c } of duJour) if (!res.some((r) => r.u === u)) res.push({ u, c, raison: 'chapitre du jour' });
  return res.slice(0, 3);
}

function badgesCarte(ues, chapitres) {
  const gagnes = ues.flatMap((u) => u.chapitres.filter((c) => chapitres[cle(u.id, c.id)]?.statut === 'Vu').map((c) => ({ u, c, s: chapitres[cle(u.id, c.id)] })));
  const dernier = gagnes.at(-1);
  return h('section', { class: 'carte' },
    h('div', { class: 'entete' }, h('h2', {}, 'Accomplissements'), h('a', { class: 'lien', href: '#/badges' }, 'Tous →')),
    dernier ? h('div', { style: 'display:flex;gap:12px;align-items:center;margin-bottom:14px' }, h('div', { style: 'font-size:2.4rem' }, '🏆'),
      h('div', {}, h('strong', {}, 'Bravo !'), h('p', { class: 'muted', style: 'margin:0' }, `Chapitre validé : « ${dernier.c.titre} » avec ${sur20(dernier.s.meilleur_score)}/20.`)))
      : h('p', { class: 'muted' }, 'Valide un chapitre (15/20 ou plus au QCM) pour gagner ton premier badge.'),
    h('div', { class: 'badges' }, gagnes.slice(-6).map(({ c }) => h('div', { class: 'badge' }, h('span', {}, '🏅'), c.titre))));
}
