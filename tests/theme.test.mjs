import { test } from 'node:test';
import assert from 'node:assert/strict';
import { themeInitial, autreTheme } from '../js/theme.js';

test('themeInitial : le choix enregistré gagne, sinon le réglage du téléphone/ordinateur', () => {
  assert.equal(themeInitial('sombre', false), 'sombre');
  assert.equal(themeInitial('clair', true), 'clair');
  assert.equal(themeInitial(null, true), 'sombre');
  assert.equal(themeInitial(null, false), 'clair');
  assert.equal(themeInitial('bizarre', false), 'clair');
});

test('autreTheme : bascule clair ↔ sombre', () => {
  assert.equal(autreTheme('clair'), 'sombre');
  assert.equal(autreTheme('sombre'), 'clair');
});
