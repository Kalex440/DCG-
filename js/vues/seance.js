import { h, aujourdhui } from '../dom.js?v=1796924051';
import { chargerIndex, chargerChapitre, idQuestion, cle } from '../donnees.js?v=1796924051';
import { quiz } from './quiz.js?v=1796924051';
import { invitationTableau, tableauIA } from './tuteur.js?v=1796924051';
import { demandeExplique, demandeFeynman, lireFeynman, appelerTuteur } from '../ia.js?v=1796924051';

export async function seance({ store, auth }, ue, id) {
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
    invitationTableau(ue, id),
    h('div', { class: 'carte' },
      h('h2', {}, 'Fiche'),
      h('ul', {}, c.fiche.notions.map((n) => h('li', {}, h('strong', {}, n.terme), ' : ', n.definition))),
      c.fiche.auteurs.length ? [h('h2', {}, 'Auteurs'), h('ul', {}, c.fiche.auteurs.map((a) => h('li', {}, h('strong', {}, a.nom), ' : ', a.idee)))] : null,
      h('h2', {}, 'À retenir'),
      h('ul', {}, c.fiche.aRetenir.map((x) => h('li', {}, x))),
      c.fiche.savoirFaire?.length ? [h('h2', {}, 'Savoir-faire'), h('ul', {}, c.fiche.savoirFaire.map((x) => h('li', {}, x)))] : null),
    infos.drive.length ? h('div', { class: 'carte' },
      h('h2', {}, 'Tes cours (Drive)'),
      h('ul', {}, infos.drive.map((f) => h('li', {}, h('a', { href: f.url, target: '_blank', rel: 'noopener' }, f.titre))))) : null,
    c.fiche.notions.length ? tableauIA(auth, { ...c, ue, id }) : null,
    h('h2', {}, `QCM (${questions.length} questions)`),
    feynman(auth, { ...c, ue, id }),
    quiz(questions, {
      ia: async (q, j) => {
        const r = await appelerTuteur(auth.client, auth.session, demandeExplique({ ...c, ue, id }, q, j));
        return r.erreur ? r : { texte: r.data?.texte || 'Pas de réponse du tuteur.' };
      },
      onReponse: (q, juste) => store.enregistrerTentative({ chapitre: k, question: q.id, juste, date: aujourdhui() }),
      onFin: (s) => store.majChapitre({ chapitre: k, statut: s.pourcent >= 75 ? 'Vu' : 'En cours', score: s.pourcent }),
    }),
    h('h2', {}, 'Exercices'),
    c.exercices.map((x, i) => h('div', { class: 'carte' },
      h('p', {}, h('strong', {}, `Exercice ${i + 1}. `), x.enonce),
      h('details', {}, h('summary', {}, 'Voir le corrigé'), h('p', {}, x.corrige)))),
    c.annales.length ? h('div', { class: 'carte' }, h('h2', {}, 'Annales et rapports officiels'),
      h('ul', {}, c.annales.map((a) => h('li', {}, h('a', { href: a.url, target: '_blank', rel: 'noopener' }, a.titre))))) : null,
    suivant ? h('p', {}, h('a', { class: 'bouton secondaire', href: `#/seance/${ue}/${suivant.id}` }, `Chapitre suivant : ${suivant.id}`)) : null);
}

function feynman(auth, chapitre) {
  const notion = h('select', { id: 'notion-feynman' }, chapitre.fiche.notions.map((n) => h('option', { value: n.terme }, n.terme)));
  const texte = h('textarea', { id: 'texte-feynman', rows: 5, maxlength: 2000, placeholder: 'Explique la notion comme si tu l\'apprenais à un ami…' });
  const resultat = h('div', { 'aria-live': 'polite' });
  const bouton = h('button', { class: 'bouton', type: 'submit' }, 'Évaluer mon explication');
  const bloc = (titre, items, classe) => (items.length ? h('div', { class: `retour ${classe}` }, h('strong', {}, titre), h('ul', {}, items.map((x) => h('li', {}, x)))) : null);
  return h('form', { class: 'carte feynman', onsubmit: async (e) => {
    e.preventDefault();
    if (texte.value.trim().length < 20) { resultat.textContent = 'Écris au moins une ou deux phrases.'; return; }
    bouton.disabled = true;
    resultat.textContent = 'Le tuteur lit ton explication…';
    const r = await appelerTuteur(auth.client, auth.session, demandeFeynman(chapitre, notion.value, texte.value));
    bouton.disabled = false;
    if (r.erreur) { resultat.textContent = r.erreur; return; }
    const f = lireFeynman(r.data);
    if (!f) { resultat.textContent = 'Réponse du tuteur illisible, réessaie.'; return; }
    resultat.replaceChildren(
      h('p', { class: 'note-feynman' }, `Note : ${f.note}/5`),
      bloc('✓ Ce qui est juste', f.juste, 'ok'), bloc('➕ Ce qui manque', f.manque, 'manque'), bloc('✗ Ce qui est faux', f.faux, 'faux'),
      h('div', { class: 'retour' }, h('strong', {}, 'Version corrigée'), h('p', {}, f.correction)));
  } },
  h('h2', {}, '🧠 Mode Feynman : explique avec tes mots'),
  h('p', { class: 'muted' }, 'Choisis une notion, explique-la simplement, et le tuteur IA te dit ce qui est juste, ce qui manque et ce qui est faux.'),
  h('label', { for: 'notion-feynman' }, 'Notion'), notion,
  h('label', { for: 'texte-feynman' }, 'Ton explication'), texte,
  bouton, resultat);
}
