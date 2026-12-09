import { h } from './dom.js?v=1796790840';
import { creerStore } from './store.js?v=1796790840';
import { initAuth, ecranConnexion, deconnecter } from './auth.js?v=1796790840';
import { accueil } from './vues/accueil.js?v=1796790840';
import { seance } from './vues/seance.js?v=1796790840';
import { revision } from './vues/revision.js?v=1796790840';
import { progression } from './vues/progression.js?v=1796790840';
import { drive } from './vues/drive.js?v=1796790840';
import { cours } from './vues/cours.js?v=1796790840';
import { badges } from './vues/badges.js?v=1796790840';
import { bibliotheque } from './vues/bibliotheque.js?v=1796790840';
import { boutonTheme } from './theme.js?v=1796790840';
import { robot } from './vues/robot.js?v=1796790840';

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
  h('span', { class: 'avatar', 'aria-label': 'Kendji' }, 'K'));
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
