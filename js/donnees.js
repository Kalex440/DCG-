// Chargement du contenu (fichiers JSON du dépôt).
import { cle, lireCle } from './cles.js?v=1796808833';

const cache = new Map();
const charger = async (url) => {
  if (!cache.has(url)) cache.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(`Chargement impossible : ${url}`); return r.json(); }));
  return cache.get(url);
};
export const chargerUes = () => charger('data/ues.json');
export const chargerIndex = (ue = 'ue5') => charger(`data/${ue}/index.json`);
export const chargerChapitre = (id, ue = 'ue5') => charger(`data/${ue}/${id}.json`);
export const idQuestion = (cleChapitre, i) => `${cleChapitre}#${i}`;

// cles : clés de chapitres (voir cles.js). Renvoie { cle: questions[] }.
export async function chargerQuestions(cles) {
  const res = {};
  await Promise.all(cles.map(async (k) => {
    const { ue, id } = lireCle(k);
    const c = await chargerChapitre(id, ue);
    res[k] = c.questions.map((q, i) => ({ ...q, id: idQuestion(k, i), chapitre: k }));
  }));
  return res;
}
export { cle };
