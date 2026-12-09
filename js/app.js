import { h } from './dom.js?v=1796806931';
import { creerStore } from './store.js?v=1796806931';
import { initAuth, ecranConnexion, deconnecter } from './auth.js?v=1796806931';
import { accueil } from './vues/accueil.js?v=1796806931';
import { seance } from './vues/seance.js?v=1796806931';
import { revision } from './vues/revision.js?v=1796806931';
import { progression } from './vues/progression.js?v=1796806931';
import { drive } from './vues/drive.js?v=1796806931';
import { cours } from './vues/cours.js?v=1796806931';
import { badges } from './vues/badges.js?v=1796806931';
import { bibliotheque } from './vues/bibliotheque.js?v=1796806931';
import { dashboard } from './vues/dashboard.js?v=1796806931';
import { roue } from './vues/roue.js?v=1796806931';
import { examen } from './vues/examen.js?v=1796806931';
import { boutonTheme } from './theme.js?v=1796806931';
import { robot } from './vues/robot.js?v=1796806931';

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
      : route === 'examen' && a && b ? await examen(ctx, a, b)
      : await accueil(ctx);
    app.replaceChildren(vue);
    for (const a of document.querySelectorAll('#menu a')) a.classList.toggle('actif', a.dataset.route === (route || ''));
    window.scrollTo(0, 0);
  } catch (e) {
    app.replaceChildren(h('div', { class: 'alerte' }, 'Oups, cette page n\'a pas pu se charger. ', h('a', { href: '#/' }, 'Retour à l\'accueil')));
    console.error(e);
  }
}
addEventListener('hashchange', afficher);
addEventListener('online', () => store.synchroniser());
afficher();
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
