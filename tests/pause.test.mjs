import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tic, cacher, doitRappeler, reporter, duree, SEUIL } from '../js/pause.js';

const min = 60000;

test('compte le temps visible, 60 s au plus par tic', () => {
  let e = tic(null, 0);
  e = tic(e, 30000); e = tic(e, 60000);
  assert.equal(e.cumul, 60);
  e = tic(e, 60000 + 10 * min); // 10 min sans tic (veille) : 60 s seulement
  assert.equal(e.cumul, 120);
});

test('rappel au bout de 3 h, report de 15 min', () => {
  let e = tic(null, 0);
  for (let t = 30000; t <= 3 * 3600000; t += 30000) e = tic(e, t);
  assert.equal(e.cumul, SEUIL);
  assert.ok(doitRappeler(e));
  e = reporter(e);
  assert.ok(!doitRappeler(e));
  for (let t = 3 * 3600000 + 30000; t <= 3 * 3600000 + 15 * min; t += 30000) e = tic(e, t);
  assert.ok(doitRappeler(e));
});

test('15 min loin du site = pause prise, compteur remis à zéro', () => {
  let e = { cumul: 7000, dernierTic: 0, prochainRappel: SEUIL };
  e = cacher(e, 1000);
  assert.equal(e.cumul, 7000, 'le temps caché ne compte pas');
  e = tic(e, 1000 + 14 * min);
  assert.equal(e.cumul, 7060, '14 min : pas une vraie pause');
  e = tic(e, 1000 + 14 * min + 16 * min);
  assert.equal(e.cumul, 0);
});

test('duree lisible', () => {
  assert.equal(duree(10800), '3 h');
  assert.equal(duree(11700), '3 h 15');
  assert.equal(duree(600), '10 min');
});
