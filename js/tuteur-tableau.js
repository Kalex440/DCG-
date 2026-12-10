// Tuteur tableau : fonctions pures (testées dans tests/tuteur-tableau.test.mjs).
import { LECONS } from './tableau-lecons.js?v=1796924051';

export { LECONS };

export const lecon = (ue, id) => (LECONS[ue] || []).find((l) => l.id === id) || null;
export const leconsDuChapitre = (ue, chapitre) => (LECONS[ue] || []).filter((l) => l.chapitre === chapitre);

// Texte du tableau → segments { t: 'texte' | 'b' | 'r' | 'v' | 'sup' | 'br', v }.
export function segments(texte) {
  const out = [];
  const re = /\{([brv]):([^{}]*)\}|\^([^^]+)\^|\n/g;
  let i = 0, m;
  const s = String(texte ?? '');
  while ((m = re.exec(s))) {
    if (m.index > i) out.push({ t: 'texte', v: s.slice(i, m.index) });
    if (m[1]) out.push({ t: m[1], v: m[2] });
    else if (m[3]) out.push({ t: 'sup', v: m[3] });
    else out.push({ t: 'br' });
    i = re.lastIndex;
  }
  if (i < s.length) out.push({ t: 'texte', v: s.slice(i) });
  return out;
}

// Réponse « À toi » en nombre : accepte la virgule et les espaces (« 2 160 », « 2,5 »).
// Refuse les saisies partielles (« 20 ou 30 ») ; « 4.500 » est lu comme 4 500 (point des milliers).
export function lireNombre(saisie) {
  let t = String(saisie ?? '').replace(/[\s\u202f\u00a0€%]/g, '');
  if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  t = t.replace(',', '.');
  return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : null;
}
export const reponseJuste = (saisie, atoi) => { const v = lireNombre(saisie); return v !== null && Math.abs(v - atoi.rep) <= (atoi.tol || 0) + 1e-9; };

// Consigne envoyée au tuteur IA (mode « libre ») pour une explication au tableau.
export function consigneTableau(notion) {
  return `Explique-moi la notion « ${notion.terme} » comme un prof au tableau, en 4 ou 5 étapes courtes.
Format obligatoire, une étape par ligne, sans Markdown :
1. Titre court : explication en une ou deux phrases
Termine par une étape avec un exemple chiffré ou concret tiré du DCG.`;
}

// Réponse texte de l'IA → étapes [{ t, x }]. Lignes « 1. Titre : texte » ; sinon un paragraphe par étape.
export function etapesDepuisTexte(texte) {
  const propre = String(texte || '').replace(/\*\*|__|^#+\s*/gm, '').trim();
  if (!propre) return [];
  const lignes = propre.split(/\n+/).map((l) => l.trim()).filter(Boolean);
  const etapes = [];
  for (const l of lignes) {
    // Nouvelle étape seulement si le numéro suit (« 2. », « 2) », « Étape 2 : ») : « 2.5 % » ou « 2024-2025 » restent du texte.
    const m = l.match(/^(?:[ÉEé]tape\s+)?(\d{1,2})\s*[.):]\s+(.+)$/);
    if (m && Number(m[1]) === etapes.filter((x) => !x.intro).length + 1) {
      const [titre, ...reste] = m[2].split(/\s:\s|:\s/);
      etapes.push(reste.length ? { t: titre.trim(), x: reste.join(' : ').trim() } : { t: `Étape ${m[1]}`, x: m[2].trim() });
    } else if (etapes.length) etapes[etapes.length - 1].x += ` ${l}`;
    else etapes.push({ t: 'Pour commencer', x: l, intro: true });
  }
  return etapes.slice(0, 8).map(({ t, x }) => ({ t, x }));
}

// Meilleur score gardé : on ne remplace que par un score au moins égal.
export const meilleur = (avant, s, n) => (!avant || s >= avant.s ? { s, n } : avant);
