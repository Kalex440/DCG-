import { test } from 'node:test';
import assert from 'node:assert/strict';
import { prochaineRevision, choisirRevision } from '../js/srs.js';

test('question ratée revient à J+1, puis J+3, puis J+7, puis acquise', () => {
  const h = [{ juste: false, date: '2026-12-10' }];
  assert.equal(prochaineRevision(h), '2026-12-11');
  h.push({ juste: true, date: '2026-12-11' });
  assert.equal(prochaineRevision(h), '2026-12-14');
  h.push({ juste: true, date: '2026-12-14' });
  assert.equal(prochaineRevision(h), '2026-12-21');
  h.push({ juste: true, date: '2026-12-21' });
  assert.equal(prochaineRevision(h), null);
});

test('une nouvelle erreur relance le cycle', () => {
  const h = [
    { juste: false, date: '2026-12-10' },
    { juste: true, date: '2026-12-11' },
    { juste: false, date: '2026-12-14' },
  ];
  assert.equal(prochaineRevision(h), '2026-12-15');
});

test('question jamais ratée : pas de révision programmée', () => {
  assert.equal(prochaineRevision([{ juste: true, date: '2026-12-10' }]), null);
});

const Q = (ch, n) => Array.from({ length: n }, (_, i) => ({ id: `${ch}#${i}`, chapitre: ch, q: `${ch} q${i}` }));

test('révision : questions dues d\'abord, complétée avec les chapitres vus, limitée à n', () => {
  const questions = { '1-1': Q('1-1', 15), '1-2': Q('1-2', 15), '2-1': Q('2-1', 15) };
  const tentatives = [
    { chapitre: '1-1', question: '1-1#3', juste: false, date: '2026-12-10' },
    { chapitre: '1-2', question: '1-2#0', juste: true, date: '2026-12-10' },
  ];
  const r = choisirRevision(tentatives, questions, '2026-12-11', 20, () => 0.5);
  assert.equal(r.length, 20);
  assert.equal(r[0].id, '1-1#3');
  assert.ok(r.every((q) => q.chapitre !== '2-1'), 'pas de chapitre jamais vu');
  assert.equal(new Set(r.map((q) => q.id)).size, 20, 'pas de doublon');
});

test('révision sans chapitre vu : liste vide', () => {
  assert.deepEqual(choisirRevision([], { '1-1': Q('1-1', 15) }, '2026-12-11'), []);
});
