import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validerChapitre } from '../scripts/valider.mjs';

const question = (i) => ({ q: `Question ${i} ?`, choix: ['a', 'b', 'c', 'd'], bonne: i % 4, explication: 'parce que' });
const chapitre = () => ({
  id: '1-1',
  titre: 'Titre',
  fiche: { notions: [{ terme: 'Rareté', definition: 'déf' }], auteurs: [], aRetenir: ['x'], savoirFaire: ['y'] },
  questions: Array.from({ length: 15 }, (_, i) => question(i)),
  exercices: Array.from({ length: 3 }, () => ({ enonce: 'e', corrige: 'c' })),
  annales: [],
});

test('chapitre valide : aucune erreur', () => {
  assert.deepEqual(validerChapitre(chapitre()), []);
});

test('question à 3 choix refusée', () => {
  const c = chapitre(); c.questions[0].choix.pop();
  assert.ok(validerChapitre(c).length > 0);
});

test('bonne réponse hors limites refusée', () => {
  const c = chapitre(); c.questions[0].bonne = 4;
  assert.ok(validerChapitre(c).length > 0);
});

test('moins de 15 questions refusé', () => {
  const c = chapitre(); c.questions.pop();
  assert.ok(validerChapitre(c).length > 0);
});

test('question en double refusée', () => {
  const c = chapitre(); c.questions[1].q = c.questions[0].q;
  assert.ok(validerChapitre(c).length > 0);
});

test('moins de 3 exercices refusé', () => {
  const c = chapitre(); c.exercices.pop();
  assert.ok(validerChapitre(c).length > 0);
});

test('index UE 5 : 20 chapitres aux ids uniques, liens Drive valides', () => {
  const index = JSON.parse(readFileSync(new URL('../data/ue5/index.json', import.meta.url)));
  assert.equal(index.chapitres.length, 20);
  assert.equal(new Set(index.chapitres.map((c) => c.id)).size, 20);
  for (const c of index.chapitres) {
    assert.ok(Array.isArray(c.drive), `${c.id} drive est une liste`);
    for (const f of c.drive) assert.match(f.url, /^https:\/\/(drive|docs)\.google\.com\//);
  }
});
