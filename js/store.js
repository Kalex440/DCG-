// Stockage des progrès : Supabase quand on est connecté, localStorage sinon.
// Les réponses sont d'abord gardées en local (file d'attente) puis envoyées au serveur.

const CLES = { file: 'dcg.file', hist: 'dcg.hist', chap: 'dcg.chap', chapFile: 'dcg.chapFile' };
const RANG = { 'À faire': 0, 'En cours': 1, 'Vu': 2 };

export function creerStore({ client = null, storage }) {
  const lire = (k, defaut) => {
    try { return JSON.parse(storage.getItem(k)) ?? defaut; } catch { return defaut; }
  };
  const ecrire = (k, v) => { try { storage.setItem(k, JSON.stringify(v)); } catch { /* stockage plein ou bloqué */ } };

  const fusionnerChapitre = (actuel, c) => {
    const score = c.meilleur_score ?? c.score ?? 0;
    if (!actuel) return { chapitre: c.chapitre, statut: c.statut, meilleur_score: score };
    return {
      chapitre: c.chapitre,
      statut: (RANG[c.statut] ?? 0) > (RANG[actuel.statut] ?? 0) ? c.statut : actuel.statut,
      meilleur_score: Math.max(actuel.meilleur_score ?? 0, score),
    };
  };

  // PostgREST renvoie au plus 1000 lignes par requête : on lit page par page.
  async function toutLire(table) {
    const lignes = [];
    for (let debut = 0; ; debut += 1000) {
      const { data, error } = await client.from(table).select().range(debut, debut + 999);
      if (error || !Array.isArray(data)) return null;
      lignes.push(...data);
      if (data.length < 1000) return lignes;
    }
  }

  async function synchroniser() {
    if (!client) return 0;
    const file = lire(CLES.file, []);
    const chapFile = lire(CLES.chapFile, {});
    let envoyes = 0;
    if (file.length) {
      const { error } = await client.from('tentatives').insert(file);
      if (error) return 0;
      envoyes = file.length;
      ecrire(CLES.file, []);
    }
    const lignes = Object.values(chapFile);
    if (lignes.length) {
      const { error } = await client.from('chapitres').upsert(lignes.map((c) => ({ ...c, maj: new Date().toISOString() })));
      if (!error) ecrire(CLES.chapFile, {});
    }
    return envoyes;
  }

  return {
    async enregistrerTentative(t) {
      ecrire(CLES.file, [...lire(CLES.file, []), t]);
      ecrire(CLES.hist, [...lire(CLES.hist, []), t]);
      if (client) await synchroniser();
    },

    async majChapitre(c) {
      const chap = lire(CLES.chap, {});
      chap[c.chapitre] = fusionnerChapitre(chap[c.chapitre], c);
      ecrire(CLES.chap, chap);
      const chapFile = lire(CLES.chapFile, {});
      chapFile[c.chapitre] = chap[c.chapitre];
      ecrire(CLES.chapFile, chapFile);
      if (client) await synchroniser();
    },

    async lireTout() {
      let tentatives = lire(CLES.hist, []);
      const chapitres = lire(CLES.chap, {});
      if (client) {
        const t = await toutLire('tentatives');
        if (t) tentatives = [...t, ...lire(CLES.file, [])];
        const c = await toutLire('chapitres');
        if (c) {
          for (const ligne of c) chapitres[ligne.chapitre] = fusionnerChapitre(chapitres[ligne.chapitre], ligne);
          ecrire(CLES.chap, chapitres);
        }
      }
      return { tentatives, chapitres };
    },

    synchroniser,
  };
}
