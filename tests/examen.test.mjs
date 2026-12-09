import { test } from 'node:test';
import assert from 'node:assert/strict';
import { noterExamen, tempsRestant, chrono, estSamedi, joursAvantSamedi } from '../js/examen.js';
import { chapitresDeLaSemaine } from '../js/tableau.js';
import { readFileSync } from 'node:fs';

const qs = Array.from({ length: 70 }, (_, i) => ({ bonne: i % 4 }));

test('barème : +1 juste, +0,5 juste avec indice, −0,5 fausse, 0 sans réponse', () => {
  const rep = { 0: 0, 1: 1, 2: 0, 3: null };
  const n = noterExamen(qs, rep, new Set([1]));
  assert.deepEqual([n.justes, n.avecIndice, n.fausses, n.vides, n.points], [1, 1, 1, 67, 1]);
  const parfait = noterExamen(qs, Object.fromEntries(qs.map((q, i) => [i, q.bonne])));
  assert.equal(parfait.sur20, 20);
  const tout = noterExamen(qs, Object.fromEntries(qs.map((q, i) => [i, (q.bonne + 1) % 4])));
  assert.equal(tout.points, -35);
  assert.equal(tout.sur20, 0, 'la note ne descend pas sous 0');
});

test('chronomètre de 90 minutes', () => {
  assert.equal(tempsRestant(0, 0), 5400);
  assert.equal(tempsRestant(0, 60 * 60000), 1800);
  assert.equal(tempsRestant(0, 100 * 60000), 0);
  assert.equal(chrono(5400), '90:00');
  assert.equal(chrono(65), '01:05');
});

test('samedi', () => {
  assert.ok(estSamedi('2026-12-12'));
  assert.ok(!estSamedi('2026-12-09'));
  assert.equal(joursAvantSamedi('2026-12-09'), 3);
  assert.equal(joursAvantSamedi('2026-12-13'), 6);
});

test('chapitres de la semaine : prévus de lundi à aujourd\'hui ou travaillés', () => {
  const plan = { debut: '2026-12-07', fin: '2026-12-26' };
  const ues = [{ id: 'ue5', chapitres: [{ id: '0-0' }, ...['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((id) => ({ id, titre: id }))] }];
  const c = chapitresDeLaSemaine(ues, [{ chapitre: 'g', date: '2026-12-10' }, { chapitre: 'h', date: '2026-12-01' }], '2026-12-12', plan);
  assert.ok(c.some((x) => x.id === 'g'), 'travaillé cette semaine');
  assert.ok(!c.some((x) => x.id === 'h'), 'travaillé avant lundi : non');
  assert.ok(!c.some((x) => x.id === '0-0'));
  assert.ok(c.every((x) => x.date <= '2026-12-12' || x.id === 'g'));
});

test('banques d\'examen : 70 questions complètes par chapitre disponible', () => {
  const dispo = JSON.parse(readFileSync(new URL('../data/examens.json', import.meta.url)));
  assert.ok(dispo.length >= 4);
  for (const k of dispo) {
    const [ue, id] = k.split('/');
    const e = JSON.parse(readFileSync(new URL(`../data/${ue}/examen/${id}.json`, import.meta.url)));
    assert.equal(e.questions.length, 70, k);
    for (const q of e.questions) {
      assert.equal(q.choix.length, 4); assert.equal(new Set(q.choix).size, 4);
      assert.ok(q.bonne >= 0 && q.bonne < 4 && q.indice && q.explication && q.q, `${k} : ${q.q}`);
    }
    assert.equal(new Set(e.questions.map((q) => q.q)).size, 70, `${k} : doublon`);
  }
});
