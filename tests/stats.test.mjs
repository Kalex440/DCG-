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
  const plan = { debut: '2026-12-07', fin: '2026-12-12' }; // l'Éco a 3 jours (07, 09, 11) : un jour sur deux
  const ues = [{ id: 'ue5', titre: 'Éco', chapitres: ['a', 'b', 'c'].map((id) => ({ id, titre: id.toUpperCase() })) }];
  const c = calendrier(ues, { a: { statut: 'Vu' } }, '2026-12-10', plan, 4);
  assert.deepEqual(c.map((x) => [x.id, x.date, x.etat]), [['b', '2026-12-09', 'en retard'], ['c', '2026-12-11', 'à venir']]);
  const avecMethode = [{ ...ues[0], chapitres: [{ id: '0-0', titre: 'Méthode' }, ...ues[0].chapitres] }];
  assert.ok(!calendrier(avecMethode, {}, '2026-12-10', plan, 9).some((x) => x.id === '0-0'), 'méthode hors du plan');
});

test('salutation selon l\'heure', () => {
  assert.equal(salutation(8), 'Bonjour');
  assert.equal(salutation(14), 'Bon après-midi');
  assert.equal(salutation(20), 'Bonsoir');
});
