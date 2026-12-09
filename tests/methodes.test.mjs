import { test } from 'node:test';
import assert from 'node:assert/strict';
import { METHODES, ajouterNote, trier, sections, mmss } from '../js/methodes.js';

test('chaque fiche a un nom, un but, des étapes et un exemple DCG', () => {
  for (const m of METHODES) {
    assert.ok(m.nom && m.but && m.quand && m.exemple, m.id);
    assert.ok(m.etapes.length >= 3, m.id);
    assert.ok(['organisation', 'memoriser'].includes(m.famille), m.id);
  }
  assert.equal(new Set(METHODES.map((m) => m.id)).size, METHODES.length);
});

test('boîte GTD : ajouter, trier, planifier, faire, supprimer', () => {
  let l = ajouterNote([], '  Imprimer annale  ', 'a');
  l = ajouterNote(l, '   ', 'vide');
  l = ajouterNote(l, 'Relire contrats', 'b');
  l = ajouterNote(l, 'Ranger PDF', 'c');
  assert.equal(l.length, 3);
  assert.equal(l[0].texte, 'Imprimer annale');
  l = trier(l, 'a', 'planifie', '2026-12-12');
  l = trier(l, 'b', 'planifie', '2026-12-09');
  l = trier(l, 'c', 'unjour');
  let s = sections(l, '2026-12-09');
  assert.deepEqual(s.aujourdhui.map((x) => x.id), ['b']);
  assert.deepEqual(s.aVenir.map((x) => x.id), ['a']);
  assert.deepEqual(s.unJour.map((x) => x.id), ['c']);
  assert.equal(s.boite.length, 0);
  l = trier(l, 'b', 'fait', '2026-12-09');
  assert.equal(sections(l, '2026-12-09').faits[0].faitLe, '2026-12-09');
  l = trier(l, 'c', 'supprime');
  assert.deepEqual(l.map((x) => x.id), ['a', 'b']);
});

test('minuteur : affichage mm:ss', () => {
  assert.equal(mmss(25 * 60), '25:00');
  assert.equal(mmss(61.2), '01:02');
  assert.equal(mmss(-3), '00:00');
});
