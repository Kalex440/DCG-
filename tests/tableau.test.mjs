import { test } from 'node:test';
import assert from 'node:assert/strict';
import { serieJours, notePeriode, serieActuelle, dernieresSeances, progressionUes, secteursRoue, tirer } from '../js/tableau.js';

const T = (chapitre, juste, date) => ({ chapitre, question: `${chapitre}#0`, juste, date });
const t = [T('1-1', true, '2026-12-08'), T('1-1', false, '2026-12-08'), T('ue1/1-1', true, '2026-12-09'), T('1-1', true, '2026-12-09')];

test('serieJours : un point par jour, jours vides à zéro', () => {
  const s = serieJours(t, '2026-12-09', 3);
  assert.deepEqual(s.map((x) => [x.date, x.questions, x.note]), [['2026-12-07', 0, null], ['2026-12-08', 2, 10], ['2026-12-09', 2, 20]]);
});

test('notePeriode et série de jours', () => {
  assert.equal(notePeriode(t, '2026-12-08', '2026-12-09'), 15);
  assert.equal(notePeriode(t, '2026-12-01', '2026-12-02'), null);
  assert.equal(serieActuelle(t, '2026-12-09'), 2);
  assert.equal(serieActuelle(t, '2026-12-10'), 2, 'rien aujourd\'hui : la série d\'hier compte encore');
  assert.equal(serieActuelle(t, '2026-12-12'), 0);
});

test('dernieresSeances : par chapitre et par jour, la plus récente d\'abord', () => {
  const s = dernieresSeances(t);
  assert.deepEqual(s.map((x) => [x.date, x.chapitre, x.n, x.note]), [['2026-12-09', '1-1', 1, 20], ['2026-12-09', 'ue1/1-1', 1, 20], ['2026-12-08', '1-1', 2, 10]]);
});

const ues = [
  { id: 'ue5', titre: 'Éco', chapitres: [{ id: '0-0', titre: 'M' }, ...['a', 'b', 'c'].map((id) => ({ id, titre: id }))] },
  { id: 'ue1', titre: 'Droit', chapitres: ['a', 'b'].map((id) => ({ id, titre: id })) },
];

test('progressionUes : leçons hors méthode, note des 14 jours', () => {
  const p = progressionUes(ues, { a: { statut: 'Vu' }, '0-0': { statut: 'Vu' } }, [T('a', true, '2026-12-09')], '2026-12-09');
  assert.deepEqual(p.map((x) => [x.ue, x.valides, x.total, x.note]), [['ue5', 1, 3, 20], ['ue1', 0, 2, null]]);
});

test('secteursRoue : chapitres fragiles d\'abord, complétés par la suite du plan', () => {
  const plan = { debut: '2026-12-07', fin: '2026-12-12' };
  const s = secteursRoue(ues, { a: { statut: 'Vu', meilleur_score: 90 }, b: { statut: 'En cours', meilleur_score: 40 } }, [T('b', false, '2026-12-08')], '2026-12-09', plan, 4);
  assert.equal(s.length, 4);
  assert.ok(!s.some((x) => x.id === '0-0'));
  assert.ok(s.findIndex((x) => x.cle === 'b') < s.findIndex((x) => x.cle === 'a'), 'le chapitre à 40 % passe avant celui à 90 %');
});

test('tirer : secteur valide et angle qui pointe dessus', () => {
  for (const r of [0, 0.3, 0.99]) {
    const { i, angle } = tirer(8, () => r);
    assert.ok(i >= 0 && i < 8);
    const sousPointeur = Math.floor((((360 - (angle % 360)) % 360) + 360) % 360 / 45);
    assert.equal(sousPointeur, i);
  }
});
