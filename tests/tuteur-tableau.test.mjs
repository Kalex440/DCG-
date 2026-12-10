import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LECONS, lecon, leconsDuChapitre, segments, lireNombre, reponseJuste, etapesDepuisTexte, consigneTableau, meilleur } from '../js/tuteur-tableau.js';

const ues = JSON.parse(readFileSync(new URL('../data/ues.json', import.meta.url))).map((u) => u.id);
const chapitres = (ue) => JSON.parse(readFileSync(new URL(`../data/${ue}/index.json`, import.meta.url))).chapitres.map((c) => c.id);

test('chaque leçon est complète et liée à un chapitre existant', () => {
  for (const [ue, ls] of Object.entries(LECONS)) {
    assert.ok(ues.includes(ue), `UE inconnue : ${ue}`);
    const ids = new Set();
    for (const l of ls) {
      assert.ok(!ids.has(l.id), `id en double : ${ue}/${l.id}`); ids.add(l.id);
      assert.ok(chapitres(ue).includes(l.chapitre), `${ue}/${l.id} : chapitre ${l.chapitre} inexistant`);
      assert.ok(['exo', 'notion', 'revision'].includes(l.mode), `${l.id} : mode`);
      assert.ok(l.titre && l.enonce, `${l.id} : titre et énoncé`);
      assert.ok(l.etapes.length >= 3, `${l.id} : au moins 3 étapes`);
      assert.ok(l.resume.length >= 2, `${l.id} : résumé`);
      assert.equal(l.quiz.length, 3, `${l.id} : 3 questions de quiz`);
      for (const q of l.quiz) assert.ok(Number.isInteger(q.b) && q.b >= 0 && q.b < q.o.length, `${l.id} : bonne réponse hors limites`);
      for (const s of l.etapes) {
        assert.ok(s.t, `${l.id} : étape sans titre`);
        if (s.atoi?.choix) assert.ok(s.atoi.bon >= 0 && s.atoi.bon < s.atoi.choix.length && s.atoi.aide, `${l.id} : À toi (choix)`);
        else if (s.atoi) assert.ok(Number.isFinite(s.atoi.rep) && s.atoi.aide, `${l.id} : À toi (nombre)`);
        // Pas d'accolade orpheline : tout {x:…} doit être reconnu par le feutre.
        if (s.e) assert.ok(!segments(s.e).some((g) => g.t === 'texte' && /[{}]/.test(g.v)), `${l.id} : balise de couleur mal fermée`);
      }
    }
  }
});

test('toutes les UE ont au moins une leçon', () => {
  for (const ue of ues) assert.ok((LECONS[ue] || []).length >= 1, `aucune leçon pour ${ue}`);
});

test('les réponses chiffrées des « À toi » sont justes (recalculées)', () => {
  const rep = (ue, id) => lecon(ue, id).etapes.find((s) => s.atoi && !s.atoi.choix).atoi.rep;
  assert.equal(rep('ue5', 'valeur-ajoutee'), 300000 - 180000 - 20000);
  assert.equal(rep('ue5', 'equilibre-marche'), (100 - 20) / 4);
  assert.equal(rep('ue5', 'taux-croissance'), Math.round((2460 - 2400) / 2400 * 1000) / 10);
  assert.equal(rep('ue9', 'facture-tva'), 2000 * 0.9 * 1.2);
  assert.equal(rep('ue9', 'amortissement-lineaire'), 30000 / 5 * 270 / 360);
});

test('leçons d\'un chapitre', () => {
  assert.deepEqual(leconsDuChapitre('ue9', '4-1').map((l) => l.id), ['amortissement-lineaire']);
  assert.deepEqual(leconsDuChapitre('ue9', '9-9'), []);
  assert.equal(lecon('ue5', 'inconnue'), null);
});

test('feutre : couleurs, exposants, retours à la ligne', () => {
  assert.deepEqual(segments('a {b:bleu} e^2^\nfin'), [
    { t: 'texte', v: 'a ' }, { t: 'b', v: 'bleu' }, { t: 'texte', v: ' e' }, { t: 'sup', v: '2' }, { t: 'br' }, { t: 'texte', v: 'fin' }]);
  assert.deepEqual(segments(''), []);
});

test('lecture des nombres saisis', () => {
  assert.equal(lireNombre('2 160'), 2160);
  assert.equal(lireNombre('2,5'), 2.5);
  assert.equal(lireNombre('100 000'), 100000);
  assert.equal(lireNombre('abc'), null);
  assert.equal(lireNombre(''), null);
  assert.ok(reponseJuste('2,5', { rep: 2.5, tol: 0.01 }));
  assert.ok(!reponseJuste('2,6', { rep: 2.5, tol: 0.01 }));
  assert.ok(!reponseJuste('', { rep: 0, tol: 0 }));
  // Relecture du 10/12 : saisies partielles refusées, point des milliers accepté.
  assert.equal(lireNombre('20 ou 30'), null);
  assert.equal(lireNombre('4500abc'), null);
  assert.equal(lireNombre('4.500'), 4500);
  assert.equal(lireNombre('1.000.000'), 1000000);
  assert.equal(lireNombre('2.5'), 2.5);
  assert.equal(lireNombre('4 500 €'), 4500);
  assert.equal(lireNombre('-3,5'), -3.5);
});

test('réponse de l\'IA découpée en étapes', () => {
  const e = etapesDepuisTexte('1. **Le principe** : on compare.\n2. Le calcul : 6 000 × 9/12.\nsuite du calcul\n3) Exemple : une machine.');
  assert.deepEqual(e, [{ t: 'Le principe', x: 'on compare.' }, { t: 'Le calcul', x: '6 000 × 9/12. suite du calcul' }, { t: 'Exemple', x: 'une machine.' }]);
  assert.deepEqual(etapesDepuisTexte('Un seul paragraphe.'), [{ t: 'Pour commencer', x: 'Un seul paragraphe.' }]);
  assert.deepEqual(etapesDepuisTexte(''), []);
  // « 2.5 % » ou « 2024-2025 » en début de ligne ne créent pas d'étape ; « Étape 1 : » est reconnu.
  assert.deepEqual(etapesDepuisTexte('Étape 1 : Le taux : on divise.\n2.5 % de hausse.\n2024-2025 a été calme.\nÉtape 2 : Bilan : fini.'),
    [{ t: 'Le taux', x: 'on divise. 2.5 % de hausse. 2024-2025 a été calme.' }, { t: 'Bilan', x: 'fini.' }]);
  assert.deepEqual(etapesDepuisTexte('Intro.\n1. A : a\n2. B : b').map((e) => e.t), ['Pour commencer', 'A', 'B']);
  assert.deepEqual(etapesDepuisTexte(undefined), []);
});

test('consigne IA : nomme la notion et impose le format', () => {
  const c = consigneTableau({ terme: 'TVA' });
  assert.match(c, /« TVA »/);
  assert.match(c, /1\. Titre court/);
  assert.ok(c.length <= 2000);
});

test('meilleur score conservé', () => {
  assert.deepEqual(meilleur(null, 1, 3), { s: 1, n: 3 });
  assert.deepEqual(meilleur({ s: 3, n: 3 }, 2, 3), { s: 3, n: 3 });
  assert.deepEqual(meilleur({ s: 1, n: 3 }, 3, 3), { s: 3, n: 3 });
});
