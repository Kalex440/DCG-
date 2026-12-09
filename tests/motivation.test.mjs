import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PHRASES, phraseDuJour } from '../js/motivation.js';

test('une phrase par jour, différente d\'un jour à l\'autre, stable dans la journée', () => {
  assert.equal(phraseDuJour('2026-12-09'), phraseDuJour('2026-12-09'));
  const jours = Array.from({ length: PHRASES.length }, (_, i) => new Date(Date.UTC(2026, 11, 9 + i)).toISOString().slice(0, 10));
  const vues = jours.map((j) => phraseDuJour(j));
  assert.equal(new Set(vues).size, PHRASES.length, 'toutes les phrases passent avant de revenir');
  assert.equal(new Set(PHRASES).size, PHRASES.length, 'pas de doublon');
});
