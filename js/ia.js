// Tuteur IA : préparation des demandes envoyées à la fonction Supabase « tuteur » et lecture des réponses.
// La clé API n'est jamais dans le site : elle reste dans la fonction côté serveur.

const MAX_TEXTE = 2000;

const resumeChapitre = (c) => ({ ue: c.ue, id: c.id, titre: c.titre, notions: c.fiche.notions.slice(0, 8), aRetenir: c.fiche.aRetenir });

export function demandeExplique(chapitre, question, indexChoisi) {
  return {
    mode: 'explique',
    chapitre: resumeChapitre(chapitre),
    question: { q: question.q, choix: question.choix, bonneReponse: question.choix[question.bonne], reponseChoisie: question.choix[indexChoisi], explication: question.explication },
  };
}

export function demandeFeynman(chapitre, terme, texte) {
  const notion = chapitre.fiche.notions.find((n) => n.terme === terme) || { terme, definition: '' };
  return { mode: 'feynman', chapitre: resumeChapitre(chapitre), notion, texte: String(texte).slice(0, MAX_TEXTE) };
}

export function demandeLibre(chapitre, question) {
  return { mode: 'libre', chapitre: chapitre ? resumeChapitre(chapitre) : null, question: String(question).slice(0, MAX_TEXTE) };
}

export function chapitreDepuisHash(hash) {
  const [, route, a, b] = String(hash || '').split('/');
  if (route !== 'seance' || !a) return null;
  return b ? { ue: a, id: b } : { ue: 'ue5', id: a };
}

const liste = (x) => (Array.isArray(x) ? x.filter((e) => typeof e === 'string') : []);

export function lireFeynman(r) {
  if (!r || typeof r !== 'object' || typeof r.correction !== 'string') return null;
  const note = Math.max(0, Math.min(5, Math.round(Number(r.note) || 0)));
  return { juste: liste(r.juste), manque: liste(r.manque), faux: liste(r.faux), note, correction: r.correction };
}

// detail : message renvoyé par la fonction « tuteur » (ex. « Clé API absente »), affiché pour aider à dépanner.
export function messageErreur(erreur, detail = '') {
  const statut = erreur?.context?.status;
  if (statut === 429) return detail && !/quotidienne/i.test(detail) ? `${detail}.` : 'Tu as atteint la limite de 30 demandes au tuteur aujourd\'hui. Reviens demain !';
  if (statut === 401) return 'Le tuteur IA nécessite la synchronisation : déconnecte-toi puis reconnecte-toi.';
  return 'Le tuteur IA est indisponible pour le moment. Réessaie plus tard.' + (detail ? ` (Détail : ${detail}${statut ? `, code ${statut}` : ''})` : statut ? ` (code ${statut})` : '');
}

// client : client Supabase connecté (ou null). Renvoie { data } ou { erreur: message }.
export async function appelerTuteur(client, session, corps) {
  if (!client || !session) return { erreur: 'Le tuteur IA nécessite la synchronisation de ton compte. Demande à Claude de t\'aider à la configurer.' };
  try {
    const { data, error } = await client.functions.invoke('tuteur', { body: corps });
    if (error) {
      let detail = '';
      try { const d = await error.context?.clone?.().json(); detail = typeof d?.erreur === 'string' ? d.erreur : ''; } catch { detail = ''; }
      return { erreur: messageErreur(error, detail) };
    }
    return { data };
  } catch {
    return { erreur: messageErreur(null) };
  }
}
