import { test } from 'node:test';
import assert from 'node:assert/strict';
import { joursDeRevision, chapitrePourDate } from '../js/plan.js';

const IDS = ['0-0','1-1','1-2','2-1','2-2','2-3','3-1','3-2','4-1','4-2','4-3',
  '5-1','5-2','5-3','6-1','6-2','6-3','7-1','7-2','7-3'];
const CFG = { debut: '2026-12-09', fin: '2027-02-15' };

test('joursDeRevision exclut le dimanche', () => {
  const j = joursDeRevision('2026-12-07', '2026-12-13');
  assert.equal(j.length, 6);
  assert.ok(!j.includes('2026-12-13'));
  assert.equal(j[0], '2026-12-07');
});

test('le plan couvre chaque chapitre dans l\'ordre', () => {
  const jours = joursDeRevision(CFG.debut, CFG.fin);
  const vus = [];
  for (const d of jours) {
    const { id } = chapitrePourDate(d, IDS, CFG);
    if (vus[vus.length - 1] !== id) vus.push(id);
  }
  assert.deepEqual(vus, IDS);
  assert.equal(chapitrePourDate(jours.at(-1), IDS, CFG).id, '7-3');
});

test('un dimanche renvoie révision libre', () => {
  assert.equal(chapitrePourDate('2026-12-13', IDS, CFG).statut, 'libre');
});

test('avant le début : premier chapitre en avance', () => {
  assert.deepEqual(chapitrePourDate('2026-12-01', IDS, CFG), { id: '0-0', statut: 'avance' });
});

test('après la fin : révision libre sans chapitre', () => {
  assert.deepEqual(chapitrePourDate('2027-03-01', IDS, CFG), { id: null, statut: 'libre' });
});
