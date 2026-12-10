import { h } from './dom.js?v=1796924051';
import { creerStore } from './store.js?v=1796924051';
import { initAuth, ecranConnexion, deconnecter } from './auth.js?v=1796924051';
import { accueil } from './vues/accueil.js?v=1796924051';
import { seance } from './vues/seance.js?v=1796924051';
import { revision } from './vues/revision.js?v=1796924051';
import { progression } from './vues/progression.js?v=1796924051';
import { drive } from './vues/drive.js?v=1796924051';
import { cours } from './vues/cours.js?v=1796924051';
import { badges } from './vues/badges.js?v=1796924051';
import { bibliotheque } from './vues/bibliotheque.js?v=1796924051';
import { dashboard } from './vues/dashboard.js?v=1796924051';
import { roue } from './vues/roue.js?v=1796924051';
import { examen } from './vues/examen.js?v=1796924051';
import { demarrerRappelPause } from './vues/pause.js?v=1796924051';
import { boutonTheme } from './theme.js?v=1796924051';
import { robot } from './vues/robot.js?v=1796924051';
import { methodes } from './vues/methodes.js?v=1796924051';
import { tuteurTableau } from './vues/tuteur.js?v=1796924051';
import { aujourdhui } from './dom.js?v=1796924051';
import { prochaineRevision } from './srs.js?v=1796924051';
import { missionsDuJour } from './missions.js?v=1796924051';
import { CONFIG } from './config.js?v=1796924051';
import { chargerTout } from './vues/commun.js?v=1796924051';

const app = document.getElementById('app');
const auth = await initAuth();

if (auth.mode === 'deconnecte') {
  document.body.classList.add('verrouille');
  app.replaceChildren(ecranConnexion(auth.client));
} else {
  demarrer();
}

function demarrer() {
document.getElementById('haut-droite').append(
  boutonTheme(h),
  h('button', { class: 'deconnexion', type: 'button', onclick: () => deconnecter(auth.client) }, 'Déconnexion'),
  menuCompte());
document.body.append(...robot(auth));
const store = creerStore({ client: auth.session ? auth.client : null, storage: localStorage });
const ctx = { store, auth };
const groupeReviser = initGroupe();
store.synchroniser();

async function afficher() {
  const [, route, a, b] = (location.hash || '#/').split('/');
  app.replaceChildren(h('p', { class: 'muted' }, 'Chargement…'));
  try {
    const vue = route === 'seance' && a ? await (b ? seance(ctx, a, b) : seance(ctx, 'ue5', a))
      : route === 'revision' ? await revision(ctx)
      : route === 'progression' ? await progression(ctx)
      : route === 'drive' ? await drive(ctx)
      : route === 'cours' ? await cours(ctx)
      : route === 'badges' ? await badges(ctx)
      : route === 'bibliotheque' || route === 'annales' ? await bibliotheque(ctx, route)
      : route === 'dashboard' ? await dashboard(ctx)
      : route === 'roue' ? await roue(ctx)
      : route === 'methodes' ? methodes()
      : route === 'tableau' ? await tuteurTableau(ctx, a, b)
      : route === 'examen' && a && b ? await examen(ctx, a, b)
      : await accueil(ctx);
    app.replaceChildren(vue);
    for (const a of document.querySelectorAll('#menu a')) a.classList.toggle('actif', a.dataset.route === (route || ''));
    groupeReviser.ouvrirSiActif();
    majReviser(store);
    window.scrollTo(0, 0);
  } catch (e) {
    app.replaceChildren(h('div', { class: 'alerte' }, 'Oups, cette page n\'a pas pu se charger. ', h('a', { href: '#/' }, 'Retour à l\'accueil')));
    console.error(e);
  }
}
addEventListener('hashchange', afficher);
addEventListener('online', () => store.synchroniser());
afficher();
demarrerRappelPause();
}

// Bouton K : petit menu avec le Dashboard et la roue de révision.
function menuCompte() {
  const liste = h('div', { class: 'menu-compte', id: 'menu-compte', role: 'menu', hidden: true },
    h('a', { href: '#/dashboard', role: 'menuitem' }, h('span', { 'aria-hidden': 'true' }, '📊'), 'Dashboard'),
    h('a', { href: '#/roue', role: 'menuitem' }, h('span', { 'aria-hidden': 'true' }, '🎯'), 'Roue de révision'));
  const bouton = h('button', { class: 'avatar', type: 'button', 'aria-label': 'Menu de Kendji', 'aria-haspopup': 'menu', 'aria-expanded': 'false', 'aria-controls': 'menu-compte' }, 'K');
  const ouvrir = (oui) => { liste.hidden = !oui; bouton.setAttribute('aria-expanded', String(oui)); };
  bouton.addEventListener('click', (e) => { e.stopPropagation(); ouvrir(liste.hidden); if (!liste.hidden) liste.querySelector('a').focus(); });
  liste.addEventListener('click', () => ouvrir(false));
  document.addEventListener('click', (e) => { if (!liste.hidden && !liste.contains(e.target)) ouvrir(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !liste.hidden) { ouvrir(false); bouton.focus(); } });
  return h('span', { class: 'compte' }, bouton, liste);
}

// Groupe « Réviser » du menu : se déplie au clic, reste ouvert sur ses pages, retient le choix.
function initGroupe() {
  const bouton = document.querySelector('#groupe-reviser .groupe-tete');
  const liste = document.getElementById('groupe-reviser-liste');
  const ouvrir = (oui) => { liste.hidden = !oui; bouton.setAttribute('aria-expanded', String(oui)); };
  let choix = null;
  try { choix = localStorage.getItem('dcg.menu.reviser'); } catch { /* stockage bloqué */ }
  ouvrir(choix !== 'ferme');
  bouton.addEventListener('click', () => {
    ouvrir(liste.hidden);
    try { localStorage.setItem('dcg.menu.reviser', liste.hidden ? 'ferme' : 'ouvert'); } catch { /* stockage bloqué */ }
  });
  return { ouvrirSiActif: () => { if (liste.querySelector('a.actif')) ouvrir(true); } };
}

// Compteurs : chapitres du jour / en retard non validés, et questions ratées à revoir aujourd'hui.
async function majReviser(store) {
  try {
    const jour = aujourdhui();
    const [ues, { tentatives, chapitres }] = await Promise.all([chargerTout(), store.lireTout()]);
    const restants = (({ aujourdhui: a, retard }) => [...a, ...retard])(missionsDuJour({ ues, chapitres, tentatives, jour, plan: CONFIG })).filter((x) => !x.fait);
    const parQuestion = Map.groupBy(tentatives, (t) => t.question);
    const erreurs = [...parQuestion.values()].filter((l) => { const p = prochaineRevision(l); return p !== null && p <= jour; }).length;
    document.getElementById('lien-qcm').href = restants.length ? `#/seance/${restants[0].ue}/${restants[0].id}` : '#/';
    compteur('compteur-qcm', restants.length);
    compteur('compteur-erreurs', erreurs);
  } catch { /* compteurs facultatifs */ }
}

function compteur(id, n) {
  const b = document.getElementById(id);
  b.hidden = !n;
  b.textContent = n > 99 ? '99+' : String(n);
}
