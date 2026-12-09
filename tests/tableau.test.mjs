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

import { notesHebdo, lundi } from '../js/tableau.js';

test('notesHebdo : une note /20 par semaine et par UE', () => {
  assert.equal(lundi('2026-12-09'), '2026-12-07');
  assert.equal(lundi('2026-12-13'), '2026-12-07');
  const tt = [T('1-1', true, '2026-12-01'), T('1-1', false, '2026-12-02'), T('1-1', true, '2026-12-09'), T('ue1/1-1', false, '2026-12-09')];
  const s = notesHebdo(tt, 'ue5', '2026-12-09', 3);
  assert.deepEqual(s.map((x) => [x.debut, x.questions, x.note]), [['2026-11-23', 0, null], ['2026-11-30', 2, 10], ['2026-12-07', 1, 20]]);
  assert.equal(notesHebdo(tt, 'ue1', '2026-12-09', 3).at(-1).note, 0);
});

import { datesValidation, progressionHebdo } from '../js/tableau.js';

const seance = (chapitre, date, justes, n = 15) => Array.from({ length: n }, (_, i) => T(chapitre, i < justes, date));

test('datesValidation : 1re séance à 75 % ou plus, seulement pour les chapitres « Vu »', () => {
  const tt = [...seance('a', '2026-11-30', 8), ...seance('a', '2026-12-08', 13), ...seance('b', '2026-12-09', 14)];
  const v = datesValidation({ a: { statut: 'Vu' }, b: { statut: 'En cours' }, c: { statut: 'Vu' } }, tt, '2026-12-09');
  assert.deepEqual(v, { a: '2026-12-08', c: '2026-12-09' });
});

test('progressionHebdo : toute la période du plan, cumulé, semaines à venir sans valeur', () => {
  const u = { id: 'ue5', chapitres: [{ id: '0-0' }, ...['a', 'b', 'c', 'd'].map((id) => ({ id, titre: id }))] };
  const tt = [...seance('a', '2026-12-01', 13), ...seance('b', '2026-12-08', 15)];
  const p = progressionHebdo(u, { a: { statut: 'Vu' }, b: { statut: 'Vu' } }, tt, '2026-12-09', { debut: '2026-11-30', fin: '2026-12-19' });
  assert.deepEqual(p.map((x) => [x.debut, x.valides, x.pct, x.courante]), [['2026-11-30', 1, 25, false], ['2026-12-07', 2, 50, true], ['2026-12-14', null, null, false]]);
  assert.equal(p.at(-1).prevu, 100, 'le plan atteint 100 % à la fin');
  assert.ok(p[1].prevu <= 100);
});

import { planningSamedis } from '../js/tableau.js';

test('planningSamedis : un bloc par samedi du plan, avec le statut de chaque examen', () => {
  const ues = [{ id: 'ue5', chapitres: [{ id: '0-0' }, ...['a', 'b', 'c', 'd'].map((id) => ({ id, titre: id }))] }];
  const p = planningSamedis(ues, { debut: '2026-12-09', fin: '2026-12-26' }, new Set(['ue5/a']));
  assert.deepEqual(p.map((x) => x.samedi), ['2026-12-12', '2026-12-19', '2026-12-26']);
  assert.ok(p[0].chapitres.find((c) => c.id === 'a').pret);
  assert.equal(p.flatMap((x) => x.chapitres).length, 4, 'chaque leçon une seule fois');
});
