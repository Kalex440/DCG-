import { h, aujourdhui } from '../dom.js';
import { chargerQuestions } from '../donnees.js';
import { choisirRevision } from '../srs.js';
import { quiz } from './quiz.js';

export async function revision({ store }) {
  const { tentatives } = await store.lireTout();
  const vus = [...new Set(tentatives.map((t) => t.chapitre))];
  const questions = vus.length ? choisirRevision(tentatives, await chargerQuestions(vus), aujourdhui(), 20) : [];
  if (!questions.length) {
    return h('div', {}, h('h1', {}, 'Révision'),
      h('div', { class: 'alerte' }, 'Fais d\'abord une séance : la révision reprend les chapitres déjà vus et revient sur tes erreurs.'),
      h('p', {}, h('a', { class: 'bouton', href: '#/' }, 'Retour à l\'accueil')));
  }
  return h('div', {}, h('h1', {}, 'Révision'),
    h('p', { class: 'muted' }, `${questions.length} questions tirées des chapitres ${vus.join(', ')}, erreurs d'abord.`),
    quiz(questions, {
      onReponse: (q, juste) => store.enregistrerTentative({ chapitre: q.chapitre, question: q.id, juste, date: aujourdhui() }),
    }));
}
