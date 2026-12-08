import { test } from 'node:test';
import assert from 'node:assert/strict';
import { demandeExplique, demandeFeynman, lireFeynman, messageErreur } from '../js/ia.js';

const chapitre = { ue: 'ue5', id: '1-1', titre: 'Objet', fiche: { notions: [{ terme: 'Rareté', definition: 'Ressources limitées.' }], auteurs: [], aRetenir: ['x'] } };
const question = { q: 'Q ?', choix: ['a', 'b', 'c', 'd'], bonne: 2, explication: 'parce que c' };

test('demandeExplique : mode, chapitre, bonne réponse et réponse choisie en clair', () => {
  const d = demandeExplique(chapitre, question, 0);
  assert.equal(d.mode, 'explique');
  assert.equal(d.question.bonneReponse, 'c');
  assert.equal(d.question.reponseChoisie, 'a');
  assert.equal(d.chapitre.titre, 'Objet');
  assert.deepEqual(d.chapitre.notions, [{ terme: 'Rareté', definition: 'Ressources limitées.' }]);
});

test('demandeFeynman : texte coupé à 2000 caractères, notion de la fiche', () => {
  const d = demandeFeynman(chapitre, 'Rareté', 'x'.repeat(2500));
  assert.equal(d.mode, 'feynman');
  assert.equal(d.texte.length, 2000);
  assert.deepEqual(d.notion, { terme: 'Rareté', definition: 'Ressources limitées.' });
});

test('lireFeynman : objet valide accepté, note bornée 0-5', () => {
  const r = lireFeynman({ juste: ['a'], manque: [], faux: ['b'], note: 7, correction: 'c' });
  assert.equal(r.note, 5);
  assert.deepEqual(r.juste, ['a']);
});

test('lireFeynman : réponse invalide → null', () => {
  assert.equal(lireFeynman(null), null);
  assert.equal(lireFeynman({ texte: 'bonjour' }), null);
});

test('messageErreur : limite et connexion expliquées simplement', () => {
  assert.match(messageErreur({ context: { status: 429 } }), /30 demandes/);
  assert.match(messageErreur({ context: { status: 401 } }), /connect/i);
  assert.match(messageErreur({}), /indisponible/i);
});

test('demandeLibre : question coupée à 2000 caractères, chapitre facultatif', async () => {
  const { demandeLibre } = await import('../js/ia.js');
  const d = demandeLibre(chapitre, 'y'.repeat(2500));
  assert.equal(d.mode, 'libre');
  assert.equal(d.question.length, 2000);
  assert.equal(d.chapitre.titre, 'Objet');
  assert.equal(demandeLibre(null, 'Bonjour ?').chapitre, null);
});

test('chapitreDepuisHash : reconnaît la page de séance', async () => {
  const { chapitreDepuisHash } = await import('../js/ia.js');
  assert.deepEqual(chapitreDepuisHash('#/seance/ue1/2-3'), { ue: 'ue1', id: '2-3' });
  assert.deepEqual(chapitreDepuisHash('#/seance/1-1'), { ue: 'ue5', id: '1-1' });
  assert.equal(chapitreDepuisHash('#/cours'), null);
});
