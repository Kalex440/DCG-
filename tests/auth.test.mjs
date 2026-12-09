import { test } from 'node:test';
import assert from 'node:assert/strict';
import { messageErreurSynchro, versEmail } from '../js/auth.js';

test('messageErreurSynchro : raison claire selon l\'erreur Supabase', () => {
  assert.match(messageErreurSynchro({ message: 'Invalid login credentials' }), /n'existe pas encore dans Supabase/);
  assert.match(messageErreurSynchro({ message: 'Email not confirmed' }), /pas confirmé/);
  assert.match(messageErreurSynchro(new TypeError('Failed to fetch')), /injoignable/);
  assert.match(messageErreurSynchro({ message: 'autre' }), /autre/);
});

test('versEmail : identifiant du site → e-mail Supabase', () => {
  assert.equal(versEmail(' Kalex420 '), 'kalex420@kalex440.github.io');
});
