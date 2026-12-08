// Répétition espacée simple : une question ratée revient à J+1, puis J+3, puis J+7.
const INTERVALLES = [1, 3, 7];

const plusJours = (iso, n) => {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

export function prochaineRevision(historique) {
  const h = [...historique].sort((a, b) => a.date.localeCompare(b.date));
  const derniereErreur = h.map((t) => t.juste).lastIndexOf(false);
  if (derniereErreur < 0) return null;
  const reussitesDepuis = h.length - 1 - derniereErreur;
  if (reussitesDepuis >= INTERVALLES.length) return null;
  return plusJours(h.at(-1).date, INTERVALLES[reussitesDepuis]);
}

export function choisirRevision(tentatives, questionsParChapitre, aujourdhui, n = 20, rng = Math.random) {
  const vus = new Set(tentatives.map((t) => t.chapitre));
  const parQuestion = new Map();
  for (const t of tentatives) {
    if (!parQuestion.has(t.question)) parQuestion.set(t.question, []);
    parQuestion.get(t.question).push(t);
  }
  const candidates = [...vus].flatMap((ch) => questionsParChapitre[ch] || []);
  const dues = candidates.filter((q) => {
    const p = prochaineRevision(parQuestion.get(q.id) || []);
    return p !== null && p <= aujourdhui;
  });
  const autres = candidates.filter((q) => !dues.includes(q));
  for (let i = autres.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [autres[i], autres[j]] = [autres[j], autres[i]];
  }
  return [...dues, ...autres].slice(0, n);
}
