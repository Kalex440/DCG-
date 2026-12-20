// Panda tuteur IA : personnage 3D flottant en bas à droite, panneau de discussion.
// Sur une page de séance, la question est envoyée avec le chapitre en cours.
import { h } from '../dom.js?v=1797758817';
import { chargerChapitre } from '../donnees.js?v=1797758817';
import { demandeLibre, chapitreDepuisHash, appelerTuteur } from '../ia.js?v=1797758817';

export function robot(auth) {
  const fil = h('div', { class: 'fil-ia' },
    h('p', { class: 'bulle ia' }, 'Salut Kendji ! Pose-moi n\'importe quelle question : DCG, maths, langues, culture générale… Sur une séance, je connais aussi le chapitre que tu travailles.'));
  const champ = h('textarea', { id: 'question-ia', rows: '2', maxlength: '2000', placeholder: 'Ex. : explique-moi la différence entre charge et dépense' });
  const envoyer = h('button', { class: 'bouton petit', type: 'submit' }, 'Envoyer');
  // Entrée envoie la question ; Maj + Entrée passe à la ligne.
  champ.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!envoyer.disabled) champ.form?.requestSubmit(); }
  });

  async function poser(ev) {
    ev.preventDefault();
    const question = champ.value.trim();
    if (question.length < 2) return;
    champ.value = '';
    envoyer.disabled = true;
    fil.append(h('p', { class: 'bulle moi' }, question));
    const attente = h('p', { class: 'bulle ia attente' }, 'Je réfléchis…');
    fil.append(attente);
    fil.scrollTop = fil.scrollHeight;
    const ref = chapitreDepuisHash(location.hash);
    let chapitre = null;
    if (ref) { try { chapitre = { ue: ref.ue, ...(await chargerChapitre(ref.id, ref.ue)) }; } catch { chapitre = null; } }
    const { data, erreur } = await appelerTuteur(auth.client, auth.session, demandeLibre(chapitre, question));
    attente.classList.remove('attente');
    attente.textContent = erreur || data?.texte || 'Je n\'ai pas su répondre, reformule ta question.';
    envoyer.disabled = false;
    fil.scrollTop = fil.scrollHeight;
  }

  const panneau = h('section', { class: 'chat-ia', hidden: '', 'aria-label': 'Tuteur IA' },
    h('header', {},
      h('img', { src: 'img/panda-tete.png', alt: '' }),
      h('strong', {}, 'Tuteur IA'),
      h('button', { class: 'fermer', type: 'button', 'aria-label': 'Fermer le tuteur', onclick: () => { panneau.hidden = true; } }, '×')),
    fil,
    h('form', { onsubmit: poser }, h('label', { for: 'question-ia', class: 'cache' }, 'Ta question'), champ, envoyer));

  const bouton = h('button', { class: 'robot-ia', type: 'button', 'aria-label': 'Ouvrir le tuteur IA',
    onclick: () => { panneau.hidden = !panneau.hidden; bouton.classList.toggle('ouvert', !panneau.hidden); if (!panneau.hidden) champ.focus(); } },
  h('span', { class: 'ombre' }), h('img', { src: 'img/panda.png', alt: '' }), h('span', { class: 'bulle-aide' }, 'Une question ?'));
  // Effet 3D : le panda s'incline vers la souris.
  bouton.addEventListener('pointermove', (e) => {
    const r = bouton.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    bouton.style.setProperty('--ry', `${x * 30}deg`); bouton.style.setProperty('--rx', `${-y * 16}deg`);
  });
  bouton.addEventListener('pointerleave', () => { bouton.style.setProperty('--ry', '0deg'); bouton.style.setProperty('--rx', '0deg'); });

  return [panneau, bouton];
}
