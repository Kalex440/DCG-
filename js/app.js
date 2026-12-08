import { h } from './dom.js';
import { creerStore } from './store.js';
import { initAuth, ecranConnexion, deconnecter } from './auth.js';
import { accueil } from './vues/accueil.js';
import { seance } from './vues/seance.js';
import { revision } from './vues/revision.js';
import { progression } from './vues/progression.js';
import { drive } from './vues/drive.js';

const app = document.getElementById('app');
const nav = document.querySelector('header nav');
const auth = await initAuth();

if (auth.mode === 'deconnecte' || auth.mode === 'indisponible') {
  nav.hidden = true;
  app.replaceChildren(auth.mode === 'deconnecte'
    ? ecranConnexion(auth.client)
    : h('div', { class: 'alerte' }, 'Connexion impossible pour le moment : vérifie ta connexion internet puis recharge la page.'));
} else {
  demarrer();
}

function demarrer() {

if (auth.mode === 'connecte') {
  document.querySelector('header').append(h('button', { class: 'deconnexion', type: 'button', onclick: () => deconnecter(auth.client) }, 'Déconnexion'));
}
const store = creerStore({ client: auth.mode === 'connecte' ? auth.client : null, storage: localStorage });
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
