import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cle, lireCle } from '../js/cles.js';

test('UE5 garde ses identifiants historiques', () => {
  assert.equal(cle('ue5', '1-1'), '1-1');
  assert.deepEqual(lireCle('1-1'), { ue: 'ue5', id: '1-1' });
});

test('les autres UE sont préfixées et réversibles', () => {
  assert.equal(cle('ue1', '1-1'), 'ue1/1-1');
  assert.deepEqual(lireCle('ue1/1-1'), { ue: 'ue1', id: '1-1' });
});

test('ues.json liste les UE disponibles avec un index existant', () => {
  const ues = JSON.parse(readFileSync(new URL('../data/ues.json', import.meta.url)));
  assert.ok(ues.some((u) => u.id === 'ue5'));
  for (const u of ues) readFileSync(new URL(`../data/${u.id}/index.json`, import.meta.url));
});
