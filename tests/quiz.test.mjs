import { test } from 'node:test';
import assert from 'node:assert/strict';
import { melanger, noter } from '../js/quiz.js';

test('mélanger garde la bonne réponse', () => {
  const q = { q: 'Capitale ?', choix: ['A', 'B', 'C', 'D'], bonne: 2, explication: 'C' };
  let s = 0.9;
  const rng = () => (s = (s * 7.3) % 1);
  for (let i = 0; i < 20; i++) {
    const m = melanger(q, rng);
    assert.equal(m.choix[m.bonne], 'C');
    assert.deepEqual([...m.choix].sort(), ['A', 'B', 'C', 'D']);
  }
  assert.deepEqual(q.choix, ['A', 'B', 'C', 'D'], 'original intact');
});

test('noter calcule le pourcentage', () => {
  assert.deepEqual(noter([true, true, false, true]), { juste: 3, total: 4, pourcent: 75 });
  assert.deepEqual(noter([]), { juste: 0, total: 0, pourcent: 0 });
});
