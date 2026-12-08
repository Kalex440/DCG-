import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerStore } from '../js/store.js';

const memoire = () => {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
};

// Client Supabase simulé : enregistre les lignes insérées/upsertées, peut échouer.
const faux = ({ echoue = false } = {}) => {
  const tables = { tentatives: [], chapitres: [] };
  return {
    tables,
    from: (t) => ({
      insert: async (rows) => (echoue ? { error: { message: 'réseau' } } : (tables[t].push(...rows), { error: null })),
      upsert: async (rows) => (echoue ? { error: { message: 'réseau' } } : (tables[t].push(...rows), { error: null })),
      select: () => ({ range: async (a, b) => (echoue ? { data: null, error: { message: 'réseau' } } : { data: tables[t].slice(a, b + 1), error: null }) }),
    }),
  };
};

const T = { chapitre: '1-1', question: '1-1#0', juste: true, date: '2026-12-10' };

test('sans connexion : la tentative est gardée en local et relue', async () => {
  const s = creerStore({ client: null, storage: memoire() });
  await s.enregistrerTentative(T);
  const { tentatives } = await s.lireTout();
  assert.deepEqual(tentatives, [T]);
});

test('client en échec : la file locale est conservée', async () => {
  const storage = memoire();
  const s = creerStore({ client: faux({ echoue: true }), storage });
  await s.enregistrerTentative(T);
  assert.equal(await s.synchroniser(), 0);
  assert.equal((await creerStore({ client: null, storage }).lireTout()).tentatives.length, 1);
});

test('client OK : synchroniser envoie et vide la file', async () => {
  const storage = memoire();
  await creerStore({ client: null, storage }).enregistrerTentative(T);
  const client = faux();
  const s = creerStore({ client, storage });
  assert.equal(await s.synchroniser(), 1);
  assert.equal(client.tables.tentatives.length, 1);
  assert.equal(await s.synchroniser(), 0);
});

test('le meilleur score ne baisse jamais', async () => {
  const s = creerStore({ client: null, storage: memoire() });
  await s.majChapitre({ chapitre: '1-1', statut: 'Vu', score: 80 });
  await s.majChapitre({ chapitre: '1-1', statut: 'Vu', score: 60 });
  const { chapitres } = await s.lireTout();
  assert.equal(chapitres['1-1'].meilleur_score, 80);
});

test('statut : Vu ne redescend pas en En cours', async () => {
  const s = creerStore({ client: null, storage: memoire() });
  await s.majChapitre({ chapitre: '1-1', statut: 'Vu', score: 70 });
  await s.majChapitre({ chapitre: '1-1', statut: 'En cours', score: 10 });
  assert.equal((await s.lireTout()).chapitres['1-1'].statut, 'Vu');
});

test('lireTout fusionne le serveur et la file locale sans doublon', async () => {
  const client = faux();
  client.tables.tentatives.push({ ...T, question: '1-1#9' });
  const s = creerStore({ client: faux({ echoue: true }), storage: memoire() });
  await s.enregistrerTentative(T);
  const s2 = creerStore({ client, storage: memoire() });
  await s2.enregistrerTentative(T);
  const { tentatives } = await s2.lireTout();
  assert.equal(tentatives.length, 1 + 1);
});

test('lireTout récupère toutes les tentatives du serveur, au-delà de 1000 lignes', async () => {
  const lignes = Array.from({ length: 2500 }, (_, i) => ({ ...T, question: `1-1#${i}` }));
  const client = {
    from: () => ({
      insert: async () => ({ error: null }),
      upsert: async () => ({ error: null }),
      // comme PostgREST : au plus 1000 lignes par requête
      select: () => ({
        range: async (a, b) => ({ data: lignes.slice(a, Math.min(b + 1, a + 1000)), error: null }),
        then: (ok) => ok({ data: lignes.slice(0, 1000), error: null }),
      }),
    }),
  };
  const s = creerStore({ client, storage: memoire() });
  assert.equal((await s.lireTout()).tentatives.length, 2500);
});
