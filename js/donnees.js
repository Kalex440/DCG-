// Chargement du contenu (fichiers JSON du dépôt).
const cache = new Map();
const charger = async (url) => {
  if (!cache.has(url)) cache.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(`Chargement impossible : ${url}`); return r.json(); }));
  return cache.get(url);
};
export const chargerIndex = (ue = 'ue5') => charger(`data/${ue}/index.json`);
export const chargerChapitre = (id, ue = 'ue5') => charger(`data/${ue}/${id}.json`);
export const idQuestion = (chapitre, i) => `${chapitre}#${i}`;

export async function chargerQuestions(ids, ue = 'ue5') {
  const res = {};
  await Promise.all(ids.map(async (id) => {
    const c = await chargerChapitre(id, ue);
    res[id] = c.questions.map((q, i) => ({ ...q, id: idQuestion(id, i), chapitre: id }));
  }));
  return res;
}
