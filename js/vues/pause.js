// Fenêtre « fais une pause » après 3 h d'écran, avec un compte à rebours de 15 min si tu acceptes.
import { h } from '../dom.js?v=1796924051';
import { tic, cacher, doitRappeler, reporter, etatInitial, duree, VRAIE_PAUSE } from '../pause.js?v=1796924051';

const CLE = 'dcg.ecran';
const lire = () => { try { return JSON.parse(localStorage.getItem(CLE)); } catch { return null; } };
const ecrire = (e) => { try { localStorage.setItem(CLE, JSON.stringify(e)); } catch { /* stockage bloqué */ } };

let fenetre = null;

export function demarrerRappelPause() {
  const verifier = () => {
    if (document.hidden || document.body.classList.contains('verrouille')) return;
    const e = tic(lire(), Date.now());
    ecrire(e);
    // Pas d'interruption pendant un examen chronométré : le rappel attend la fin.
    if (doitRappeler(e) && !fenetre && !location.hash.startsWith('#/examen/')) afficher(e);
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) ecrire(cacher(lire(), Date.now())); else verifier(); });
  setInterval(verifier, 30000);
  verifier();
}

function afficher(e) {
  fenetre = h('dialog', { class: 'pause-fenetre', 'aria-labelledby': 'pause-titre' });
  const fermer = () => { fenetre.close(); fenetre.remove(); fenetre = null; };
  const choix = () => fenetre.replaceChildren(
    h('div', { class: 'pause-icone', 'aria-hidden': 'true' }, '🧘'),
    h('h2', { id: 'pause-titre' }, 'Il est temps de faire une pause'),
    h('p', {}, `Tu es sur ton écran depuis ${duree(e.cumul)}. Lève-toi, bois un verre d'eau et regarde au loin pendant 15 minutes : ton cerveau retiendra mieux ce que tu viens de travailler.`),
    h('div', { class: 'pause-actions' },
      h('button', { class: 'bouton', type: 'button', onclick: pause }, 'Je fais une pause (15 min)'),
      h('button', { class: 'bouton secondaire', type: 'button', onclick: () => { ecrire(reporter(lire() || e)); fermer(); } }, 'Encore 15 minutes')));
  function pause() {
    const fin = Date.now() + VRAIE_PAUSE * 1000;
    const reste = h('div', { class: 'pause-chrono', 'aria-live': 'off' });
    const minuteur = setInterval(maj, 1000);
    function maj() {
      const s = Math.max(0, Math.round((fin - Date.now()) / 1000));
      reste.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
      if (s === 0) {
        clearInterval(minuteur);
        ecrire(etatInitial(Date.now()));
        fenetre.replaceChildren(h('div', { class: 'pause-icone', 'aria-hidden': 'true' }, '✅'), h('h2', { id: 'pause-titre' }, 'Pause terminée, bon retour !'),
          h('p', {}, 'Ton compteur d\'écran repart de zéro.'), h('div', { class: 'pause-actions' }, h('button', { class: 'bouton', type: 'button', onclick: fermer }, 'Reprendre mes révisions')));
      }
    }
    fenetre.replaceChildren(
      h('div', { class: 'pause-icone', 'aria-hidden': 'true' }, '☕'),
      h('h2', { id: 'pause-titre' }, 'Pause en cours'),
      reste,
      h('p', { class: 'muted' }, 'Éloigne-toi de l\'écran. Si tu fermes le site, la pause compte aussi.'),
      h('div', { class: 'pause-actions' }, h('button', { class: 'bouton secondaire', type: 'button', onclick: () => { clearInterval(minuteur); ecrire(reporter(lire() || e)); fermer(); } }, 'Reprendre plus tôt')));
    maj();
  }
  fenetre.addEventListener('cancel', (ev) => { ev.preventDefault(); ecrire(reporter(lire() || e)); fermer(); });
  choix();
  document.body.append(fenetre);
  fenetre.showModal();
}
