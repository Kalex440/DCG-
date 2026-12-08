import { h, aujourdhui } from '../dom.js?v=1796731133';
import { chargerIndex, chargerChapitre, idQuestion, cle } from '../donnees.js?v=1796731133';
import { quiz } from './quiz.js?v=1796731133';

export async function seance({ store }, ue, id) {
  const [index, c] = await Promise.all([chargerIndex(ue), chargerChapitre(id, ue)]);
  const k = cle(ue, id);
  const infos = index.chapitres.find((x) => x.id === id);
  const pos = index.chapitres.indexOf(infos);
  const suivant = index.chapitres[pos + 1];
  await store.majChapitre({ chapitre: k, statut: 'En cours', score: 0 });
  const questions = c.questions.map((q, i) => ({ ...q, id: idQuestion(k, i), chapitre: k }));

  return h('div', {},
    h('p', { class: 'muted' }, `${index.titre} · partie ${infos.partie} · chapitre ${id}`),
    h('h1', {}, c.titre),
    h('div', { class: 'carte' },
      h('h2', {}, 'Fiche'),
      h('ul', {}, c.fiche.notions.map((n) => h('li', {}, h('strong', {}, n.terme), ' : ', n.definition))),
      c.fiche.auteurs.length ? [h('h2', {}, 'Auteurs'), h('ul', {}, c.fiche.auteurs.map((a) => h('li', {}, h('strong', {}, a.nom), ' : ', a.idee)))] : null,
      h('h2', {}, 'À retenir'),
      h('ul', {}, c.fiche.aRetenir.map((x) => h('li', {}, x)))),
    infos.drive.length ? h('div', { class: 'carte' },
      h('h2', {}, 'Tes cours (Drive)'),
      h('ul', {}, infos.drive.map((f) => h('li', {}, h('a', { href: f.url, target: '_blank', rel: 'noopener' }, f.titre))))) : null,
    h('h2', {}, `QCM (${questions.length} questions)`),
    quiz(questions, {
      onReponse: (q, juste) => store.enregistrerTentative({ chapitre: k, question: q.id, juste, date: aujourdhui() }),
      onFin: (s) => store.majChapitre({ chapitre: k, statut: s.pourcent >= 70 ? 'Vu' : 'En cours', score: s.pourcent }),
    }),
    h('h2', {}, 'Exercices'),
    c.exercices.map((x, i) => h('div', { class: 'carte' },
      h('p', {}, h('strong', {}, `Exercice ${i + 1}. `), x.enonce),
      h('details', {}, h('summary', {}, 'Voir le corrigé'), h('p', {}, x.corrige)))),
    c.annales.length ? h('div', { class: 'carte' }, h('h2', {}, 'Annales et rapports officiels'),
      h('ul', {}, c.annales.map((a) => h('li', {}, h('a', { href: a.url, target: '_blank', rel: 'noopener' }, a.titre))))) : null,
    suivant ? h('p', {}, h('a', { class: 'bouton secondaire', href: `#/seance/${ue}/${suivant.id}` }, `Chapitre suivant : ${suivant.id}`)) : null);
}
