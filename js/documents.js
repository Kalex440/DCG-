// Bibliothèque et annales : PDF stockés dans Supabase Storage (seau privé « documents »),
// avec une ligne par fichier dans la table « documents » (titre, UE, année).

export const SEAU = 'documents';
export const TAILLE_MAX = 50 * 1024 * 1024; // limite par fichier de l'offre gratuite Supabase
export const RUBRIQUES = {
  bibliotheque: { titre: 'Bibliothèque', intro: 'Tes PDF de cours, fiches et livres, rangés par UE.' },
  annales: { titre: 'Annales', intro: 'Les sujets d\'examen des années précédentes, rangés par UE et par année.' },
};

// Nom de fichier sans accents ni caractères refusés par le stockage.
export function nettoyerNom(nom) {
  const base = nom.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\.pdf$/i, '')
    .replace(/[^A-Za-z0-9._-]+/g, '-').replace(/-+/g, '-').replace(/^[-.]+|[-.]+$/g, '').slice(0, 80);
  return `${base || 'document'}.pdf`;
}

export const titreParDefaut = (nom) => nom.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim() || 'Document';

// Chemin dans le seau : <utilisateur>/<rubrique>/<identifiant>-<nom>.pdf (le 1er dossier sert aux règles d'accès).
export const chemin = (userId, rubrique, id, nom) => `${userId}/${rubrique}/${id}-${nettoyerNom(nom)}`;

// Renvoie un message d'erreur, ou null si le fichier est accepté.
export function verifierFichier(f) {
  if (!/\.pdf$/i.test(f.name) && f.type !== 'application/pdf') return `« ${f.name} » n'est pas un PDF.`;
  if (f.size > TAILLE_MAX) return `« ${f.name} » dépasse 50 Mo.`;
  if (!f.size) return `« ${f.name} » est vide.`;
  return null;
}

export const anneeValide = (a) => a === '' || a == null || (/^\d{4}$/.test(String(a)) && +a >= 1990 && +a <= 2100);

// Tri : annales de la plus récente à la plus ancienne, puis par titre ; bibliothèque par titre.
export function trier(docs) {
  return [...docs].sort((a, b) => (b.annee ?? 0) - (a.annee ?? 0) || a.titre.localeCompare(b.titre, 'fr'));
}

export function filtrer(docs, { ue = '', texte = '' } = {}) {
  const t = texte.trim().toLowerCase();
  return docs.filter((d) => (!ue || d.ue === ue) && (!t || `${d.titre} ${d.annee ?? ''}`.toLowerCase().includes(t)));
}

export function taille(octets) {
  return octets < 1024 * 1024 ? `${Math.max(1, Math.round(octets / 1024))} Ko` : `${(octets / 1024 / 1024).toFixed(1).replace('.', ',')} Mo`;
}
