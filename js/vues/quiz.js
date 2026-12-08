// Composant QCM partagé par la séance et la révision.
import { h } from '../dom.js?v=1796731115';
import { melanger, noter } from '../quiz.js?v=1796731115';

export function quiz(questions, { onReponse, onFin }) {
  const reponses = [];
  const zoneScore = h('div', { class: 'carte', 'aria-live': 'polite', hidden: true });
  const blocs = questions.map((question, i) => {
    const m = melanger(question);
    const bloc = h('div', { class: 'carte question' }, h('p', {}, h('strong', {}, `${i + 1}. `), m.q));
    const boutons = m.choix.map((texte, j) => h('button', {
      class: 'choix', type: 'button',
      onclick: async () => {
        if (bloc.dataset.repondu) return;
        bloc.dataset.repondu = '1';
        const juste = j === m.bonne;
        boutons[m.bonne].classList.add('juste');
        if (!juste) boutons[j].classList.add('faux');
        bloc.append(h('div', { class: 'explication' }, juste ? '✓ Juste. ' : '✗ Pas tout à fait. ', m.explication));
        reponses[i] = juste;
        await onReponse?.(question, juste);
        if (reponses.filter((r) => r !== undefined).length === questions.length) {
          const s = noter(reponses);
          zoneScore.hidden = false;
          zoneScore.replaceChildren(h('h2', {}, `Score : ${s.juste} / ${s.total} (${s.pourcent} %)`),
            h('p', { class: 'muted' }, s.pourcent >= 70 ? 'Chapitre validé, bravo.' : 'Relis la fiche et réessaie demain : les erreurs reviendront en révision.'));
          await onFin?.(s);
          zoneScore.scrollIntoView({ behavior: 'smooth' });
        }
      },
    }, texte));
    bloc.append(...boutons);
    return bloc;
  });
  return h('div', {}, ...blocs, zoneScore);
}
