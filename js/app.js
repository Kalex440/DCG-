import { h } from './dom.js?v=1796730011';
import { creerStore } from './store.js?v=1796730011';
import { initAuth, ecranConnexion, deconnecter } from './auth.js?v=1796730011';
import { accueil } from './vues/accueil.js?v=1796730011';
import { seance } from './vues/seance.js?v=1796730011';
import { revision } from './vues/revision.js?v=1796730011';
import { progression } from './vues/progression.js?v=1796730011';
import { drive } from './vues/drive.js?v=1796730011';

const app = document.getElementById('app');
const nav = document.querySelector('header nav');
const auth = await initAuth();

if (auth.mode === 'deconnecte') {
  nav.hidden = true;
  app.replaceChildren(ecranConnexion(auth.client));
} else {
  demarrer();
}

function demarrer() {
document.querySelector('header').append(h('button', { class: 'deconnexion', type: 'button', onclick: () => deconnecter(auth.client) }, 'Déconnexion'));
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
      : await accueil(ctx);
    app.replaceChildren(vue);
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
