import { test } from 'node:test';
import assert from 'node:assert/strict';
import { missionsDuJour } from '../js/missions.js';
import { binomeDuJour, joursUe, datesDuPlan } from '../js/plan.js';

// Jours de révision : 07 08 09 10 11 12 | 14 15 16 17 18 (dimanche 13 libre).
// Éco + Droit : 07 09 11 14 16 18 ; SIG + Compta : 08 10 12 15 17.
const plan = { debut: '2026-12-07', fin: '2026-12-18' };
const six = (prefixe) => ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => ({ id, titre: prefixe + id }));
const ues = [{ id: 'ue5', chapitres: six('E') }, { id: 'ue8', chapitres: six('S') }];
const jour = '2026-12-11'; // jour Éco + Droit, chapitre « c » d'éco

test('binômes : deux UE par jour, en alternance, dimanche libre', () => {
  assert.deepEqual(binomeDuJour('2026-12-07', plan), ['ue5', 'ue1']);
  assert.deepEqual(binomeDuJour('2026-12-08', plan), ['ue8', 'ue9']);
  assert.deepEqual(binomeDuJour('2026-12-13', plan), []);
  assert.deepEqual(joursUe('ue1', plan), ['2026-12-07', '2026-12-09', '2026-12-11', '2026-12-14', '2026-12-16', '2026-12-18']);
  assert.equal(datesDuPlan(['a', 'b', 'c', 'd', 'e', 'f'], plan, 'ue5').c, '2026-12-11');
});

test('chapitres du jour : seulement les UE du binôme ; retards de toutes les UE', () => {
  const m = missionsDuJour({ ues, chapitres: { a: { statut: 'Vu' }, b: { statut: 'En cours' } }, tentatives: [], jour, plan });
  assert.deepEqual(m.aujourdhui.map((x) => x.cle), ['c']);
  // SIG : « b » (10/12) est encore son chapitre en cours, « a » (08/12) est en retard.
  assert.deepEqual(m.retard.map((x) => [x.cle, x.enCours]), [['ue8/a', false], ['b', true]]);
});

test('chapitre validé = barré ; retard rattrapé aujourd\'hui reste affiché, barré', () => {
  const chapitres = { a: { statut: 'Vu' }, c: { statut: 'Vu' } };
  const m = missionsDuJour({ ues: [ues[0]], chapitres, tentatives: [{ chapitre: 'a', date: jour }], jour, plan });
  assert.deepEqual(m.aujourdhui.map((x) => [x.cle, x.fait]), [['c', true]]);
  assert.deepEqual(m.retard.map((x) => [x.cle, x.fait]), [['a', true], ['b', false]]);
});

test('savoir-faire : 4 max par chapitre du jour, cochés à la main ou par la validation', () => {
  const fiches = { c: ['1', '2', '3', '4', '5'] };
  const m = missionsDuJour({ ues: [ues[0]], chapitres: {}, tentatives: [], jour, plan, fiches, coches: new Set(['c#1']) });
  assert.deepEqual(m.aSavoir.map((x) => [x.id, x.fait]), [['c#0', false], ['c#1', true], ['c#2', false], ['c#3', false]]);
  assert.equal(m.total, 1 + 2 + 4);
  assert.equal(m.faites, 1);
  const v = missionsDuJour({ ues: [ues[0]], chapitres: { c: { statut: 'Vu' } }, tentatives: [], jour, plan, fiches });
  assert.ok(v.aSavoir.every((x) => x.fait && x.auto));
});

test('dimanche et avant le plan : pas de chapitre du jour', () => {
  assert.equal(missionsDuJour({ ues, chapitres: {}, tentatives: [], jour: '2026-12-13', plan }).aujourdhui.length, 0);
  const avant = missionsDuJour({ ues, chapitres: {}, tentatives: [], jour: '2026-12-01', plan });
  assert.equal(avant.aujourdhui.length + avant.retard.length, 0);
});

test('les chapitres de méthode (0-x) ne sont pas planifiés', () => {
  const u = { id: 'ue5', chapitres: [{ id: '0-0', titre: 'Méthode' }, ...six('E')] };
  const m = missionsDuJour({ ues: [u], chapitres: {}, tentatives: [], jour, plan });
  assert.deepEqual(m.aujourdhui.map((x) => x.cle), ['c']);
  assert.ok(!m.retard.some((x) => x.id === '0-0'));
});
