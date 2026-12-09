import { test } from 'node:test';
import assert from 'node:assert/strict';
import { missionsDuJour, datesDuPlan } from '../js/missions.js';

const plan = { debut: '2026-12-07', fin: '2026-12-12' }; // 6 jours, 6 chapitres → 1 par jour
const ues = [
  { id: 'ue5', chapitres: ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => ({ id, titre: id.toUpperCase() })) },
  { id: 'ue1', chapitres: ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => ({ id, titre: 'D' + id })) },
];
const jour = '2026-12-09'; // chapitre « c » prévu ce jour-là

test('datesDuPlan : une date par chapitre', () => {
  assert.deepEqual(datesDuPlan(['a', 'b', 'c'], { debut: '2026-12-07', fin: '2026-12-09' }), { a: '2026-12-07', b: '2026-12-08', c: '2026-12-09' });
});

test('chapitres du jour et retards, validés = barrés', () => {
  const chapitres = { a: { statut: 'Vu' }, 'ue1/c': { statut: 'Vu' }, b: { statut: 'En cours' } };
  const m = missionsDuJour({ ues, chapitres, tentatives: [], jour, plan });
  assert.deepEqual(m.aujourdhui.map((x) => [x.cle, x.fait]), [['c', false], ['ue1/c', true]]);
  // « a » validé avant aujourd'hui : il disparaît des retards.
  assert.deepEqual(m.retard.map((x) => x.cle), ['ue1/a', 'b', 'ue1/b']);
  assert.equal(m.retard[1].enCours, true);
});

test('un retard rattrapé aujourd\'hui reste affiché, barré', () => {
  const chapitres = { a: { statut: 'Vu' } };
  const m = missionsDuJour({ ues: [ues[0]], chapitres, tentatives: [{ chapitre: 'a', date: jour }], jour, plan });
  assert.deepEqual(m.retard.map((x) => [x.cle, x.fait]), [['a', true], ['b', false]]);
});

test('à savoir : 3 points max par chapitre du jour, cochés à la main ou par la validation', () => {
  const fiches = { c: ['1', '2', '3', '4'], 'ue1/c': ['x', 'y'] };
  const m = missionsDuJour({ ues, chapitres: { 'ue1/c': { statut: 'Vu' } }, tentatives: [], jour, plan, fiches, coches: new Set(['c#1']) });
  assert.deepEqual(m.aSavoir.map((x) => [x.id, x.fait]), [['c#0', false], ['c#1', true], ['c#2', false], ['ue1/c#0', true], ['ue1/c#1', true]]);
  assert.equal(m.total, 2 + 4 + 5);
  assert.equal(m.faites, 1 + 0 + 3);
});

test('jour sans nouveau chapitre : le chapitre en cours reste celui du jour', () => {
  const lent = { debut: '2026-12-07', fin: '2026-12-18' }; // 2 jours par chapitre
  const m = missionsDuJour({ ues: [ues[0]], chapitres: {}, tentatives: [], jour: '2026-12-10', plan: lent });
  assert.deepEqual(m.aujourdhui.map((x) => x.cle), ['b']);
  assert.deepEqual(m.retard.map((x) => x.cle), ['a']);
});

test('avant le début du plan : rien en retard', () => {
  const m = missionsDuJour({ ues, chapitres: {}, tentatives: [], jour: '2026-12-01', plan });
  assert.equal(m.retard.length, 0);
  assert.equal(m.aujourdhui.length, 0);
});
