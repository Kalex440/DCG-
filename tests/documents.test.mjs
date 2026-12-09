import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nettoyerNom, titreParDefaut, chemin, verifierFichier, anneeValide, trier, filtrer, taille } from '../js/documents.js';

test('nettoyerNom : sans accents ni caractères spéciaux, toujours en .pdf', () => {
  assert.equal(nettoyerNom('Sujet DCG Éco 2024 (corrigé).PDF'), 'Sujet-DCG-Eco-2024-corrige.pdf');
  assert.equal(nettoyerNom('###.pdf'), 'document.pdf');
});

test('titreParDefaut et chemin', () => {
  assert.equal(titreParDefaut('sujet_ue5-2024.pdf'), 'sujet ue5 2024');
  assert.equal(chemin('u1', 'annales', 'abc', 'Sujet 2024.pdf'), 'u1/annales/abc-Sujet-2024.pdf');
});

test('verifierFichier : PDF seulement, 50 Mo max, non vide', () => {
  assert.equal(verifierFichier({ name: 'a.pdf', type: 'application/pdf', size: 10 }), null);
  assert.match(verifierFichier({ name: 'a.docx', type: 'x', size: 10 }), /pas un PDF/);
  assert.match(verifierFichier({ name: 'a.pdf', type: 'application/pdf', size: 51 * 1024 * 1024 }), /50 Mo/);
  assert.match(verifierFichier({ name: 'a.pdf', type: 'application/pdf', size: 0 }), /vide/);
});

test('anneeValide', () => {
  assert.ok(anneeValide('') && anneeValide('2024') && anneeValide(2019));
  assert.ok(!anneeValide('24') && !anneeValide('1800'));
});

test('trier et filtrer', () => {
  const d = [{ titre: 'B', ue: 'ue5', annee: 2022 }, { titre: 'A', ue: 'ue1', annee: 2024 }, { titre: 'C', ue: 'ue5', annee: 2024 }];
  assert.deepEqual(trier(d).map((x) => x.titre), ['A', 'C', 'B']);
  assert.deepEqual(filtrer(d, { ue: 'ue5' }).map((x) => x.titre), ['B', 'C']);
  assert.deepEqual(filtrer(d, { texte: '2022' }).map((x) => x.titre), ['B']);
});

test('taille lisible', () => {
  assert.equal(taille(2048), '2 Ko');
  assert.equal(taille(3.5 * 1024 * 1024), '3,5 Mo');
});
