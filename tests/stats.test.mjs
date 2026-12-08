import { test } from 'node:test';
import assert from 'node:assert/strict';
import { notesParJour, moyenneRecente, joursDeTravail, calendrier, salutation } from '../js/stats.js';

const T = (chapitre, juste, date) => ({ chapitre, question: `${chapitre}#0`, juste, date });

test('notesParJour : une note /20 par UE et par jour', () => {
  const t = [T('1-1', true, '2026-12-10'), T('1-1', false, '2026-12-10'), T('ue1/1-1', true, '2026-12-10'), T('1-2', true, '2026-12-11')];
  const n = notesParJour(t);
  assert.deepEqual(n.ue5, [{ date: '2026-12-10', note: 10 }, { date: '2026-12-11', note: 20 }]);
  assert.deepEqual(n.ue1, [{ date: '2026-12-10', note: 20 }]);
});

test('moyenneRecente : moyenne des 3 dernières notes, null sans note', () => {
  assert.equal(moyenneRecente([{ note: 8 }, { note: 12 }, { note: 14 }, { note: 17 }]), 14.3);
  assert.equal(moyenneRecente([]), null);
});

test('joursDeTravail : jours distincts du mois en cours', () => {
  const t = [T('1-1', true, '2026-12-01'), T('1-1', true, '2026-12-01'), T('1-2', true, '2026-12-05'), T('1-2', true, '2026-11-30')];
  assert.equal(joursDeTravail(t, '2026-12-10'), 2);
});

test('calendrier : chapitres prévus en retard puis à venir, sans les chapitres validés', () => {
  const plan = { debut: '2026-12-07', fin: '2026-12-12' }; // 6 jours de révision, 6 chapitres
  const ues = [{ id: 'ue5', titre: 'Éco', chapitres: ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => ({ id, titre: id.toUpperCase() })) }];
  const chapitres = { a: { statut: 'Vu' } };
  const c = calendrier(ues, chapitres, '2026-12-09', plan, 4);
  assert.deepEqual(c.map((x) => [x.id, x.etat]), [['b', 'en retard'], ['c', "aujourd'hui"], ['d', 'à venir'], ['e', 'à venir']]);
});

test('salutation selon l\'heure', () => {
  assert.equal(salutation(8), 'Bonjour');
  assert.equal(salutation(14), 'Bon après-midi');
  assert.equal(salutation(20), 'Bonsoir');
});
