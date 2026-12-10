// Test de bout en bout : node tests/e2e.mjs (lance un petit serveur local et Chromium).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const PORT = 8765;
const BASE = `http://localhost:${PORT}/`;
const ues = JSON.parse(readFileSync(new URL('../data/ues.json', import.meta.url)));
const index = { chapitres: ues.flatMap((u) => JSON.parse(readFileSync(new URL(`../data/${u.id}/index.json`, import.meta.url))).chapitres) };

let serveur, navigateur;

before(async () => {
  serveur = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  navigateur = await chromium.launch();
});
after(async () => { await navigateur?.close(); serveur?.kill(); });

// Faux module Supabase servi à la place du CDN : session contrôlée par le test.
const FAUX_SUPABASE = `
const ok = { error: null };
const db = (window.__db = window.__db || JSON.parse(sessionStorage.getItem('fauxDb') || 'null') || { tentatives: [], chapitres: [], documents: [] });
const garder = () => sessionStorage.setItem('fauxDb', JSON.stringify(db));
const fichiers = (window.__fichiers = window.__fichiers || {});
const table = (t) => ({
  insert: (rows) => {
    const liste = [].concat(rows); db[t].push(...liste); garder();
    const p = Promise.resolve(ok);
    p.select = () => ({ single: async () => ({ data: liste[0], error: null }) });
    return p;
  },
  upsert: async (rows) => { db[t].push(...rows); garder(); return ok; },
  select: () => ({
    range: async (a, b) => ({ data: db[t].slice(a, b + 1), error: null }),
    eq: async (k, v) => ({ data: db[t].filter((x) => x[k] === v), error: null }),
  }),
  delete: () => ({ eq: async (k, v) => { db[t] = db[t].filter((x) => x[k] !== v); garder(); return ok; } }),
});
const storage = { from: () => ({
  upload: async (chemin, f) => { fichiers[chemin] = f.size; return { data: { path: chemin }, error: null }; },
  remove: async (chemins) => { chemins.forEach((c) => delete fichiers[c]); window.__supprimes = (window.__supprimes || []).concat(chemins); return ok; },
  createSignedUrl: async (chemin) => ({ data: { signedUrl: location.origin + '/__pdf/' + encodeURIComponent(chemin) }, error: null }),
}) };
export function createClient() {
  return {
    from: table,
    storage,
    functions: {
      invoke: async (nom, { body }) => {
        const r = await fetch('/__fonctions/' + nom, { method: 'POST', body: JSON.stringify(body) });
        return r.ok ? { data: await r.json(), error: null } : { data: null, error: { context: { status: r.status } } };
      },
    },
    auth: {
      getSession: async () => ({ data: { session: JSON.parse(sessionStorage.getItem('faux') || 'null') } }),
      signInWithPassword: async ({ email, password }) => {
        if (email === 'testeur@kalex440.github.io' && password === 'secret-test' && !window.__refus) { const session = { user: { email } }; sessionStorage.setItem('faux', JSON.stringify(session)); return { data: { session }, error: null }; }
        return { data: {}, error: { message: 'Invalid login credentials' } };
      },
      signOut: async () => { sessionStorage.removeItem('faux'); return ok; },
    },
  };
}`;

async function page({ connecte = true, sync = true, largeur = 375, date = '2026-12-10T08:00:00' } = {}) {
  const ctx = await navigateur.newContext({ viewport: { width: largeur, height: largeur > 900 ? 940 : 800 } });
  await ctx.route('**/@supabase/supabase-js@2/+esm', (r) => r.fulfill({ contentType: 'application/javascript', body: FAUX_SUPABASE }));
  // Empreinte de test (testeur / secret-test) à la place de la vraie.
  await ctx.route('**/js/config.js*', async (r) => {
    const reponse = await r.fetch();
    const corps = (await reponse.text()).replace(/empreinte: '[0-9a-f]+'/, "empreinte: '4a49afe5d4a9a1adb4ee5808642c59c37487de83d01f0ae4842d91a6c2f31a48'");
    await r.fulfill({ response: reponse, body: corps });
  });
  await ctx.route('**/__fonctions/tuteur', async (r) => {
    const corps = JSON.parse(r.request().postData());
    const reponse = corps.mode === 'explique'
      ? { texte: `Explication IA pour : ${corps.question.q}` }
      : corps.mode === 'libre'
      ? { texte: `Réponse libre (${corps.chapitre ? corps.chapitre.titre : 'sans chapitre'}) : ${corps.question}` }
      : { juste: ['Bonne idée générale'], manque: ['Un exemple'], faux: [], note: 4, correction: 'Version corrigée courte.' };
    await r.fulfill({ contentType: 'application/json', body: JSON.stringify(reponse) });
  });
  if (connecte) await ctx.addInitScript(() => { localStorage.setItem('dcg.connecte', '1'); });
  if (connecte && sync) await ctx.addInitScript(() => { sessionStorage.setItem('faux', JSON.stringify({ user: { id: 'u-test', email: 'testeur@kalex440.github.io' } })); });
  const p = await ctx.newPage();
  await p.clock.setFixedTime(new Date(date));
  const erreurs = [];
  p.on('pageerror', (e) => erreurs.push(e.message));
  p.erreurs = erreurs;
  return p;
}

test('révision sans historique : invite à faire une séance', async () => {
  const p = await page();
  await p.goto(BASE + '#/revision');
  await p.getByText('Fais d\'abord une séance').waitFor();
  assert.deepEqual(p.erreurs, []);
});

test('accueil : chapitre du jour et progression', async () => {
  const p = await page();
  await p.goto(BASE);
  await p.getByText(/Chapitres? du jour/).first().waitFor();
  assert.ok((await p.locator('.phrase-jour').innerText()).length > 20, 'phrase de motivation du jour');
  assert.doesNotMatch(await p.locator('#app').innerText(), /object HTMLElement|undefined|null/);
  assert.match(await p.locator('#app').innerText(), /0\/56\s+chapitres validés\s+il en reste 56/);
  assert.match(await p.locator('#app').innerText(), /\d+ ?%/);
  await p.screenshot({ path: '/tmp/dcg-accueil.png', fullPage: true });
  assert.deepEqual(p.erreurs, []);
});

test('accueil : check-list des missions du jour, barrée automatiquement', async () => {
  const p = await page({ sync: false, largeur: 1920 });
  // Le 10/12 est un jour SIG + Compta : 1-1 de SIG validé aujourd'hui, 1-1 de compta à faire.
  await p.addInitScript(() => {
    localStorage.setItem('dcg.chap', JSON.stringify({ 'ue8/1-1': { chapitre: 'ue8/1-1', statut: 'Vu', meilleur_score: 80 } }));
    localStorage.setItem('dcg.hist', JSON.stringify([{ chapitre: 'ue8/1-1', question: 'ue8/1-1#0', juste: true, date: '2026-12-10' }]));
  });
  await p.goto(BASE);
  const carte = p.locator('.missions');
  await carte.getByText('À savoir faire absolument').waitFor();
  assert.equal(await carte.locator('li.fait', { hasText: 'UE 8 SIG · validé' }).count(), 1, 'chapitre validé barré');
  assert.equal(await carte.locator('li:not(.fait)', { hasText: 'UE 9 Compta · à faire' }).count(), 1);
  assert.equal(await carte.locator('li', { hasText: 'UE 5 Éco · à faire' }).count(), 0, 'pas d\'éco un jour SIG + Compta');
  const boite = await carte.boundingBox();
  const deco = await p.getByText('Déconnexion').boundingBox();
  assert.ok(boite.y > deco.y && boite.x + boite.width > deco.x, 'carte sous la barre de connexion, à droite');
  await p.screenshot({ path: '/tmp/dcg-missions-large.png' });
  // Cocher un point « à savoir » à la main : il se barre et le compteur monte.
  const avant = await carte.locator('.missions-score strong').innerText();
  await carte.locator('button.case:not([disabled])').first().click();
  assert.notEqual(await carte.locator('.missions-score strong').innerText(), avant);
  await p.reload();
  await carte.getByText('À savoir faire absolument').waitFor();
  assert.equal(await carte.locator('button.case[aria-pressed="true"]:not([disabled])').count(), 1);
  assert.deepEqual(p.erreurs, []);
});

test('annales : ajouter un PDF, le retrouver, l\'ouvrir, le supprimer', async () => {
  const p = await page({ largeur: 1280 });
  await p.goto(BASE + '#/annales');
  await p.getByText('Ajouter des PDF').waitFor();
  assert.equal(await p.locator('#menu a.actif').innerText(), 'Annales');
  // Un fichier non PDF est refusé.
  await p.setInputFiles('#fichiers-annales', { name: 'notes.docx', mimeType: 'application/msword', buffer: Buffer.from('x') });
  await p.getByRole('button', { name: '⬆ Ajouter' }).click();
  await p.getByText('n\'est pas un PDF').waitFor();
  await p.setInputFiles('#fichiers-annales', { name: 'Sujet DCG Éco 2024.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 test') });
  await p.selectOption('#ue-annales', 'ue5');
  await p.fill('#annee-annales', '2024');
  await p.getByRole('button', { name: '⬆ Ajouter' }).click();
  await p.getByText('1 PDF ajouté').waitFor();
  const ligne = p.locator('.doc', { hasText: 'Sujet DCG Éco 2024' });
  assert.match(await ligne.innerText(), /UE 5 Éco · Session 2024/);
  const chemin = await p.evaluate(() => Object.keys(window.__fichiers)[0]);
  assert.match(chemin, /^u-test\/annales\/[0-9a-f-]+-Sujet-DCG-Eco-2024\.pdf$/);
  // Filtre par UE
  await p.getByRole('button', { name: 'UE 1 Droit' }).click();
  await p.getByText('Aucun PDF ne correspond').waitFor();
  await p.getByRole('button', { name: 'Toutes' }).click();
  // Ouvrir : nouvel onglet vers le lien signé
  await p.route('**/__pdf/**', (r) => r.fulfill({ contentType: 'application/pdf', body: '%PDF-1.4' }));
  const [onglet] = await Promise.all([p.context().waitForEvent('page'), ligne.getByRole('button', { name: 'Ouvrir' }).click()]);
  await onglet.waitForURL(/__pdf/);
  // Toujours là après rechargement, absent de la bibliothèque
  await p.reload();
  await ligne.waitFor();
  await p.screenshot({ path: '/tmp/dcg-annales.png' });
  await p.goto(BASE + '#/bibliotheque');
  await p.getByText('Ta bibliothèque est vide').waitFor();
  await p.goto(BASE + '#/annales');
  p.once('dialog', (d) => d.accept());
  await ligne.getByRole('button', { name: /Supprimer/ }).click();
  await p.getByText('Aucune annale pour l\'instant').waitFor();
  assert.deepEqual(p.erreurs, []);
});

test('bibliothèque sans synchronisation : formulaire qui explique l\'échec puis connecte', async () => {
  const p = await page({ sync: false });
  await p.goto(BASE + '#/bibliotheque');
  const form = p.locator('form.synchro');
  await form.getByLabel('Utilisateur').fill('testeur');
  await form.getByLabel('Mot de passe').fill('mauvais');
  await form.getByRole('button', { name: 'Connecter la synchronisation' }).click();
  await p.getByText('n\'existe pas encore dans Supabase').waitFor();
  await form.getByLabel('Mot de passe').fill('secret-test');
  await form.getByRole('button', { name: 'Connecter la synchronisation' }).click();
  await p.getByText('Ajouter des PDF').waitFor();
  assert.deepEqual(p.erreurs, []);
});

test('menu : lien externe Les Geeks des Chiffres dans Liens', async () => {
  const p = await page({ largeur: 1280 });
  await p.goto(BASE);
  const lien = p.locator('#menu a', { hasText: 'Les Geeks des Chiffres' });
  assert.equal(await lien.getAttribute('href'), 'https://www.lesgeeksdeschiffres.com/');
  assert.equal(await lien.getAttribute('target'), '_blank');
  assert.equal(await lien.evaluate((a) => a.previousElementSibling.textContent), 'Mes cours Drive');
  const annales = p.locator('#menu a', { hasText: 'MyProLearning' });
  assert.equal(await annales.getAttribute('href'), 'https://www.myprolearning.fr/pages/annales-dcg');
  assert.equal(await annales.getAttribute('target'), '_blank');
});

test('menu K : Dashboard et Roue de révision', async () => {
  const p = await page({ sync: false, largeur: 1440 });
  await p.addInitScript(() => {
    const t = [];
    for (let d = 1; d <= 9; d++) for (let i = 0; i < 6; i++) t.push({ chapitre: d % 2 ? '1-1' : 'ue1/1-1', question: `q${d}${i}`, juste: i % 3 !== 0, date: `2026-12-${String(d).padStart(2, '0')}` });
    localStorage.setItem('dcg.hist', JSON.stringify(t));
    localStorage.setItem('dcg.chap', JSON.stringify({ '1-1': { chapitre: '1-1', statut: 'Vu', meilleur_score: 80 } }));
  });
  await p.goto(BASE);
  await p.getByText(/Chapitres? du jour/).first().waitFor();
  const k = p.getByRole('button', { name: 'Menu de Kendji' });
  await k.click();
  assert.equal(await k.getAttribute('aria-expanded'), 'true');
  await p.keyboard.press('Escape');
  assert.equal(await p.locator('#menu-compte').isHidden(), true);
  await k.click();
  await p.getByRole('menuitem', { name: 'Dashboard' }).click();
  await p.getByText('Dernières séances').waitFor();
  const texte = await p.locator('.dash').innerText();
  assert.equal(await p.locator('.dash-kpi').count(), 4, 'une carte par UE');
  assert.match(texte, /Économie contemporaine[\s\S]*?5 %\s*1\/19 leçons[\s\S]*?\+1 leçon validée cette semaine/);
  assert.match(texte, /Fondamentaux du droit[\s\S]*?0 %\s*0\/9 leçons/);
  assert.equal(await p.locator('.dash-hebdo').count(), 4);
  assert.doesNotMatch(texte, /NaN|undefined|object HTMLElement|\bnull\b/);
  await p.locator('.dash-activite rect[fill="transparent"]').nth(28).hover();
  await p.locator('.dash-bulle').getByText('6 questions').waitFor();
  await p.screenshot({ path: '/tmp/dcg-dashboard.png', fullPage: true });
  await k.click();
  await p.getByRole('menuitem', { name: 'Roue de révision' }).click();
  await p.getByText('La roue ouvre le samedi').waitFor();
  await p.getByText('Encore 2 jours').waitFor();
  assert.deepEqual(p.erreurs, []);
});

test('samedi : roue des chapitres de la semaine, puis examen de 70 questions chronométré', async () => {
  const p = await page({ sync: false, largeur: 1280, date: '2026-12-12T09:00:00' });
  await p.goto(BASE + '#/roue');
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.getByText('Sur la roue cette semaine (4)').waitFor();
  await p.getByRole('button', { name: /Lancer la roue/ }).click();
  await p.getByRole('link', { name: 'Passer l\'examen →' }).click();
  await p.getByRole('button', { name: /Commencer le QCM/ }).click();
  await p.locator('.examen-temps').getByText('90:00').waitFor();
  assert.equal(await p.locator('.examen-question').count(), 70);
  // Q1 : bonne réponse ; Q2 : bonne réponse après indice ; Q3 : mauvaise réponse ; le reste vide.
  const bonnes = await p.evaluate(async () => {
    const k = Object.keys(localStorage).find((x) => x.startsWith('dcg.examen.'));
    const [, ue, id] = k.match(/dcg\.examen\.(ue\d)\/(.+)$/);
    const ex = await (await fetch(`data/${ue}/examen/${id}.json`)).json();
    return ex.questions.slice(0, 3).map((q) => q.bonne);
  });
  const q = (i) => p.locator(`#question-${i}`);
  await q(0).locator('input').nth(bonnes[0]).check();
  await q(1).getByRole('button', { name: '💡 Indice' }).click();
  await q(1).locator('.examen-indice').waitFor();
  await q(1).locator('input').nth(bonnes[1]).check();
  await q(2).locator('input').nth((bonnes[2] + 1) % 4).check();
  await p.getByText('3/70 répondues').waitFor();
  await p.screenshot({ path: '/tmp/dcg-examen.png' });
  // La copie survit à un rechargement (chrono non remis à zéro).
  await p.reload();
  await p.getByText('3/70 répondues').waitFor();
  p.once('dialog', (d) => d.accept());
  await p.getByRole('button', { name: 'Rendre ma copie' }).click();
  await p.locator('.examen-note').waitFor();
  // 1 + 0,5 − 0,5 = 1 point sur 70 → 0,3/20
  assert.equal(await p.locator('.examen-note').innerText(), '0,3/20');
  assert.match(await p.locator('.examen-score').innerText(), /1 point sur 70 · 1 juste · 1 juste avec indice · 1 fausse/);
  await p.getByRole('button', { name: 'Voir seulement mes erreurs' }).click();
  assert.equal(await p.locator('.examen-corrige').count(), 68);
  await p.screenshot({ path: '/tmp/dcg-correction.png' });
  await p.goto(BASE + '#/roue');
  await p.getByText('Mes derniers examens').waitFor();
  assert.deepEqual(p.erreurs, []);
});

test('roue : planning des samedis et calculateur de note, même en semaine', async () => {
  const p = await page({ sync: false, largeur: 1280 });
  await p.goto(BASE + '#/roue');
  const pl = p.locator('.planning-samedis');
  await pl.getByText('Planning des samedis').waitFor();
  assert.match(await pl.locator('.entete').innerText(), /4 prêts\s+51 à rédiger/);
  assert.equal(await pl.locator('tbody').count(), 10, '10 samedis');
  assert.match(await pl.locator('tbody.courant').innerText(), /ce samedi[\s\S]*1-1/);
  await p.fill('#calc-justes', '50');
  await p.fill('#calc-indices', '6');
  await p.fill('#calc-fausses', '10');
  // 50 + 3 − 5 = 48 points → 13,7/20
  assert.match(await p.locator('.calc-resultat').innerText(), /Sans réponse\s+4[\s\S]*48 \/ 70[\s\S]*13,7\/20/);
  await p.fill('#calc-justes', '60');
  await p.locator('.calc-resultat').getByText('Ça fait 76 réponses').waitFor();
  await p.fill('#calc-indices', '0');
  await p.fill('#calc-fausses', '4');
  await p.locator('.calc-resultat').getByText('Objectif 15/20 atteint').waitFor();
  assert.match(await p.locator('.calc-resultat').innerText(), /16,6\/20/);
  await p.screenshot({ path: '/tmp/dcg-planning.png', fullPage: true });
  assert.deepEqual(p.erreurs, []);
});

test('rappel de pause après 3 h d\'écran, pas pendant un examen', async () => {
  const p = await page({ sync: false, largeur: 1280 });
  await p.addInitScript(() => localStorage.setItem('dcg.ecran', JSON.stringify({ cumul: 10800, dernierTic: Date.now(), prochainRappel: 10800 })));
  await p.goto(BASE);
  await p.getByRole('heading', { name: 'Il est temps de faire une pause' }).waitFor();
  assert.match(await p.locator('.pause-fenetre').innerText(), /depuis 3 h/);
  await p.getByRole('button', { name: 'Je fais une pause (15 min)' }).click();
  await p.locator('.pause-chrono').getByText('15:00').waitFor();
  await p.screenshot({ path: '/tmp/dcg-pause.png' });
  await p.getByRole('button', { name: 'Reprendre plus tôt' }).click();
  assert.equal(await p.locator('.pause-fenetre').count(), 0);
  const e = await p.evaluate(() => JSON.parse(localStorage.getItem('dcg.ecran')));
  assert.ok(e.prochainRappel >= e.cumul + 899, 'prochain rappel dans 15 min');
  // Pendant un examen, pas de fenêtre.
  const q = await page({ sync: false, largeur: 1280 });
  await q.addInitScript(() => localStorage.setItem('dcg.ecran', JSON.stringify({ cumul: 20000, dernierTic: Date.now(), prochainRappel: 10800 })));
  await q.goto(BASE + '#/examen/ue5/1-1');
  await q.getByText('s\'ouvrent le samedi').waitFor();
  assert.equal(await q.locator('.pause-fenetre').count(), 0);
  assert.deepEqual(p.erreurs, []);
});

test('examen fermé en semaine', async () => {
  const p = await page({ sync: false });
  await p.goto(BASE + '#/examen/ue5/1-1');
  await p.getByText('s\'ouvrent le samedi').waitFor();
});

test('connexion : carte centrée dans l\'écran', async () => {
  const p = await page({ connecte: false, sync: false, largeur: 1920 });
  await p.goto(BASE);
  const b = await p.locator('.connexion').boundingBox();
  assert.ok(Math.abs(b.x + b.width / 2 - 960) < 5, `centre horizontal : ${b.x + b.width / 2}`);
  assert.ok(Math.abs(b.y + b.height / 2 - 470) < 10, `centre vertical : ${b.y + b.height / 2}`);
  await p.screenshot({ path: '/tmp/dcg-connexion.png' });
});

test('séance : fiche, explication, score final', async () => {
  const p = await page();
  await p.goto(BASE + '#/seance/1-1');
  await p.getByText('Valeur ajoutée').first().waitFor();
  const questions = p.locator('.question');
  const n = await questions.count();
  assert.ok(n >= 15);
  for (let i = 0; i < n; i++) {
    await questions.nth(i).locator('.choix').first().click();
    await questions.nth(i).locator('.explication').waitFor();
  }
  await p.getByText(new RegExp(`/ ?${n}`)).first().waitFor();
  await p.screenshot({ path: '/tmp/dcg-seance.png', fullPage: false });
  // la tentative est enregistrée : la révision n'est plus vide
  await p.goto(BASE + '#/revision');
  await p.locator('.question').first().waitFor();
  assert.deepEqual(p.erreurs, []);
});

test('drive : liens présents, chapitres sans fichier sans lien cassé', async () => {
  const p = await page();
  await p.goto(BASE + '#/drive');
  await p.locator('a.fichier-drive').first().waitFor();
  const attendus = index.chapitres.reduce((s, c) => s + c.drive.length, 0);
  assert.equal(await p.locator('a.fichier-drive').count(), attendus);
  const hrefs = await p.locator('a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  assert.ok(hrefs.every((h) => h && h !== '#' && !h.includes('undefined')));
  assert.deepEqual(p.erreurs, []);
});

test('sans connexion : écran de connexion, accueil masqué', async () => {
  const p = await page({ connecte: false });
  await p.goto(BASE);
  await p.getByRole('button', { name: 'Se connecter' }).waitFor();
  assert.equal(await p.getByText(/Chapitres? du jour/).count(), 0);
  assert.equal(await p.locator('.lateral').isVisible(), false);
  assert.deepEqual(p.erreurs, []);
});

test('mauvais mot de passe : message d\'erreur', async () => {
  const p = await page({ connecte: false });
  await p.goto(BASE);
  await p.getByLabel('Utilisateur').fill('Testeur');
  await p.getByLabel('Mot de passe').fill('faux');
  await p.getByRole('button', { name: 'Se connecter' }).click();
  await p.getByText('Utilisateur ou mot de passe incorrect').waitFor();
  assert.equal(await p.getByText(/Chapitres? du jour/).count(), 0);
});

test('bon mot de passe : accès à l\'accueil', async () => {
  const p = await page({ connecte: false });
  await p.goto(BASE);
  await p.getByLabel('Utilisateur').fill('Testeur');
  await p.getByLabel('Mot de passe').fill('secret-test');
  await p.getByRole('button', { name: 'Se connecter' }).click();
  await p.getByText(/Chapitres? du jour/).first().waitFor();
  await p.getByRole('button', { name: 'Déconnexion' }).waitFor();
  assert.deepEqual(p.erreurs, []);
});

test('bons identifiants mais Supabase refuse : accès quand même, progrès en local', async () => {
  const p = await page({ connecte: false });
  await p.addInitScript(() => { window.__refus = true; });
  await p.goto(BASE);
  await p.getByLabel('Utilisateur').fill('testeur');
  await p.getByLabel('Mot de passe').fill('secret-test');
  await p.getByRole('button', { name: 'Se connecter' }).click();
  await p.getByText(/Chapitres? du jour/).first().waitFor();
  await p.getByText('Progrès enregistrés sur cet appareil').waitFor();
  assert.deepEqual(p.erreurs, []);
});

test('tableau de bord : courbe, calendrier, badges après un QCM', async () => {
  const p = await page();
  await p.setViewportSize({ width: 1280, height: 900 });
  await p.goto(BASE + '#/seance/ue5/1-1');
  const q = p.locator('.question');
  await q.first().waitFor();
  for (let i = 0; i < await q.count(); i++) await q.nth(i).locator('.choix').first().click();
  await p.goto(BASE + '#/');
  await p.getByText('Tes notes par UE').waitFor();
  await p.locator('svg[aria-label="Courbe des notes par UE"] circle').first().waitFor();
  await p.getByText('Ton calendrier').waitFor();
  await p.getByText('Accomplissements').waitFor();
  await p.screenshot({ path: '/tmp/dcg-tableau.png', fullPage: true });
  for (const r of ['cours', 'badges', 'progression']) { await p.goto(BASE + '#/' + r); await p.locator('main h1').waitFor(); }
  assert.deepEqual(p.erreurs, []);
});

async function premiereErreur(p) {
  const q = p.locator('.question');
  await q.first().waitFor();
  for (let i = 0; i < await q.count(); i++) {
    const bloc = q.nth(i);
    await bloc.locator('.choix').first().click();
    if (await bloc.locator('.choix.faux').count()) return bloc;
  }
  throw new Error('aucune erreur provoquée');
}

test('Explique-moi : explication IA après une mauvaise réponse', async () => {
  const p = await page();
  await p.goto(BASE + '#/seance/ue5/1-1');
  const bloc = await premiereErreur(p);
  await bloc.getByRole('button', { name: 'Explique-moi' }).click();
  await bloc.getByText('Explication IA pour').waitFor();
  assert.equal(await bloc.getByRole('button', { name: 'Explique-moi' }).count(), 0, 'une seule demande par question');
  assert.deepEqual(p.erreurs, []);
});

test('mode Feynman : évaluation affichée', async () => {
  const p = await page();
  await p.goto(BASE + '#/seance/ue5/1-1');
  await p.getByText('Explique avec tes mots').waitFor();
  await p.getByLabel('Ton explication').fill('La rareté oblige à faire des choix entre plusieurs usages.');
  await p.getByRole('button', { name: 'Évaluer mon explication' }).click();
  await p.getByText('Version corrigée courte.').waitFor();
  await p.getByText('4/5').waitFor();
  assert.deepEqual(p.erreurs, []);
});

test('tuteur sans synchronisation : message clair', async () => {
  const p = await page({ sync: false });
  await p.goto(BASE + '#/seance/ue5/1-1');
  const bloc = await premiereErreur(p);
  await bloc.getByRole('button', { name: 'Explique-moi' }).click();
  await bloc.getByText('nécessite la synchronisation').waitFor();
  assert.deepEqual(p.erreurs, []);
});

test('panda IA : bouton flottant, panneau de discussion avec le chapitre en cours', async () => {
  const p = await page();
  await p.goto(BASE + '#/seance/ue5/1-1');
  await p.locator('.question').first().waitFor();
  const bouton = p.getByRole('button', { name: 'Ouvrir le tuteur IA' });
  await bouton.waitFor();
  const boite = await bouton.boundingBox();
  const vue = p.viewportSize();
  assert.ok(boite.x + boite.width > vue.width - 40 && boite.y + boite.height > vue.height - 40, 'en bas à droite');
  await bouton.click();
  await p.getByLabel('Ta question').fill('C\'est quoi la valeur ajoutée ?');
  await p.getByRole('button', { name: 'Envoyer' }).click();
  await p.getByText(/Réponse libre \(.+\) : C'est quoi la valeur ajoutée/).waitFor();
  assert.doesNotMatch(await p.locator('.chat-ia').innerText(), /sans chapitre/);
  await p.screenshot({ path: '/tmp/dcg-robot.png' });
  await p.getByRole('button', { name: 'Fermer le tuteur' }).click();
  assert.equal(await p.locator('.chat-ia').isVisible(), false);
  assert.deepEqual(p.erreurs, []);
});

test('panda IA : absent de l\'écran de connexion', async () => {
  const p = await page({ connecte: false });
  await p.goto(BASE);
  await p.getByRole('button', { name: 'Se connecter' }).waitFor();
  assert.equal(await p.getByRole('button', { name: 'Ouvrir le tuteur IA' }).count(), 0);
});

test('mode sombre : bouton, fond sombre, choix gardé après rechargement', async () => {
  const p = await page();
  await p.emulateMedia({ colorScheme: 'light' });
  await p.goto(BASE);
  await p.getByText(/Chapitres? du jour/).first().waitFor();
  await p.getByRole('button', { name: 'Passer en mode sombre' }).click();
  assert.equal(await p.locator('html').getAttribute('data-theme'), 'sombre');
  const fond = () => p.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const [r] = (await fond()).match(/\d+/g).map(Number);
  assert.ok(r < 60, 'fond sombre');
  await p.screenshot({ path: '/tmp/dcg-sombre.png', fullPage: true });
  await p.reload();
  await p.getByRole('button', { name: 'Passer en mode clair' }).waitFor();
  assert.equal(await p.locator('html').getAttribute('data-theme'), 'sombre');
  assert.deepEqual(p.erreurs, []);
});

test('méthodes : boîte GTD, Pomodoro et fiches', async () => {
  const p = await page({ largeur: 1440 });
  await p.goto(BASE + '#/methodes');
  await p.getByRole('heading', { name: 'Méthodes de travail' }).waitFor();
  assert.equal(await p.locator('#menu a.actif').innerText(), 'Méthodes');
  await p.getByLabel('Nouvelle note').fill('Imprimer le sujet UE 9');
  await p.getByRole('button', { name: 'Ajouter' }).click();
  await p.getByLabel('Nouvelle note').fill('Ranger mes PDF');
  await p.keyboard.press('Enter');
  const boite = p.locator('.gtd');
  await boite.getByText('Ranger mes PDF').waitFor();
  await boite.locator('[data-id]', { hasText: 'Imprimer' }).getByRole('button', { name: 'Planifier' }).click();
  await boite.getByLabel('Date prévue').fill('2026-12-12');
  await boite.getByRole('button', { name: 'Planifier à cette date' }).click();
  await boite.getByRole('heading', { name: /À venir/ }).waitFor();
  await boite.locator('[data-id]', { hasText: 'Ranger' }).getByRole('button', { name: 'Un jour, peut-être' }).click();
  await boite.getByText('Boîte vide').waitFor();
  assert.equal(JSON.parse(await p.evaluate(() => localStorage.getItem('dcg.gtd'))).length, 2);
  assert.doesNotMatch(await p.locator('.methodes').innerText(), /\bnull\b|undefined/);
  await p.getByText('25:00').waitFor();
  await p.getByRole('button', { name: 'Démarrer' }).click();
  await p.getByRole('button', { name: 'Mettre en pause' }).waitFor();
  await p.getByRole('button', { name: 'Comprendre et retenir' }).click();
  assert.equal(await p.locator('.methode').count(), 5);
  await p.locator('#methode-feynman summary').click();
  await p.getByText('Exemple DCG').first().waitFor();
  await p.screenshot({ path: '/tmp/dcg-methodes.png', fullPage: true });
  assert.deepEqual(p.erreurs, []);
});

test('tuteur tableau : catalogue, leçon étape par étape, « À toi » juste et faux, quiz, score gardé', async () => {
  for (const largeur of [1280, 375]) {
    const p = await page({ largeur });
    await p.goto(BASE + '#/tableau');
    await p.getByRole('heading', { name: 'Tuteur tableau' }).waitFor();
    for (const ue of ['Économie contemporaine', 'Fondamentaux du droit', 'Systèmes d\'information de gestion', 'Comptabilité']) {
      assert.ok(await p.locator('.tb-mat h2', { hasText: ue }).count(), `UE ${ue} listée`);
    }
    assert.equal(await p.locator('#menu a[data-route="tableau"].actif').count(), 1, 'lien du menu actif');
    await p.screenshot({ path: `/tmp/dcg-tb-catalogue-${largeur}.png`, fullPage: true });
    await p.locator('.tb-carte', { hasText: 'Amortissement linéaire' }).click();
    await p.locator('.tb-ttl', { hasText: 'Amortissement linéaire' }).waitFor();
    assert.equal(await p.locator('.tb-et:visible').count(), 1, 'une seule étape au départ');
    assert.ok(await p.getByRole('button', { name: '◀ Précédente' }).isDisabled());
    await p.getByRole('button', { name: 'Étape suivante ▶' }).click();
    await p.getByRole('button', { name: 'Étape suivante ▶' }).click();
    const atoi = p.locator('.tb-atoi');
    await atoi.locator('input').fill('6000');
    await atoi.getByRole('button', { name: 'Vérifier' }).click();
    assert.match(await atoi.locator('.tb-retour').innerText(), /Pas tout à fait\. Indice/);
    await atoi.locator('input').fill('4 500');
    await atoi.locator('input').press('Enter');
    assert.equal(await atoi.locator('.tb-retour').innerText(), 'Bravo, c\'est ça ! ✓');
    await atoi.locator('input').fill('');
    await atoi.getByRole('button', { name: 'Vérifier' }).click();
    assert.equal(await atoi.locator('.tb-retour').innerText(), 'Écris un nombre.');
    await p.screenshot({ path: `/tmp/dcg-tb-lecon-${largeur}.png`, fullPage: true });
    await p.getByRole('button', { name: 'Étape suivante ▶' }).click();
    await p.getByRole('button', { name: 'Étape suivante ▶' }).click();
    await p.getByRole('button', { name: 'Résumé et quiz ✓' }).click();
    await p.getByText('📝 Résumé').waitFor();
    const lecon = (await import('../js/tuteur-tableau.js')).lecon('ue9', 'amortissement-lineaire');
    for (const [i, q] of lecon.quiz.entries()) await p.locator(`.tb-q >> nth=${i}`).locator(`[data-j="${q.b}"]`).click();
    assert.match(await p.locator('.tb-score').innerText(), /Score : 3 \/ 3/);
    await p.screenshot({ path: `/tmp/dcg-tb-quiz-${largeur}.png`, fullPage: true });
    // Relecture du 10/12 : un second clic sur « Résumé et quiz » ou la flèche → ne refait pas le quiz.
    await p.getByRole('button', { name: 'Résumé et quiz ✓' }).click();
    await p.keyboard.press('ArrowRight');
    assert.match(await p.locator('.tb-score').innerText(), /Score : 3 \/ 3/, 'réponses du quiz conservées');
    await p.goto(BASE + '#/tableau/ue9');
    await p.locator('.tb-carte', { hasText: 'ton score : 3/3' }).waitFor();
    // Leçon inconnue : message clair et liste des leçons.
    await p.goto(BASE + '#/tableau/ue5/inconnue');
    await p.locator('.alerte', { hasText: 'Cette leçon n\'existe pas' }).waitFor();
    assert.ok(await p.locator('.tb-carte').count() >= 3);
    assert.deepEqual(p.erreurs, []);
    await p.context().close();
  }
});

test('tuteur tableau : chaque leçon se joue jusqu\'au quiz sans erreur', async () => {
  const { LECONS } = await import('../js/tuteur-tableau.js');
  const p = await page({ largeur: 1280 });
  for (const [ue, ls] of Object.entries(LECONS)) {
    for (const l of ls) {
      await p.goto(BASE + `#/tableau/${ue}/${l.id}`);
      await p.locator('.tb-ttl', { hasText: l.titre }).waitFor();
      for (let i = 1; i < l.etapes.length; i += 1) await p.getByRole('button', { name: 'Étape suivante ▶' }).click();
      assert.equal(await p.locator('.tb-et:visible').count(), l.etapes.length, `${l.id} : toutes les étapes visibles`);
      for (const box of await p.locator('.tb-choix').all()) {
        const s = l.etapes.find((e) => e.atoi?.choix);
        await box.locator(`[data-c="${s.atoi.bon}"]`).click();
        assert.equal(await box.locator('.tb-retour').innerText(), 'Bravo, c\'est ça ! ✓', `${l.id} : bon choix`);
      }
      await p.getByRole('button', { name: 'Résumé et quiz ✓' }).click();
      for (const [i, q] of l.quiz.entries()) await p.locator(`.tb-q >> nth=${i}`).locator(`[data-j="${q.b}"]`).click();
      assert.match(await p.locator('.tb-score').innerText(), /Score : 3 \/ 3/, `${l.id} : quiz`);
      assert.doesNotMatch(await p.locator('#app').innerText(), /\{[brv]:|undefined|\bnull\b|object HTMLElement/, `${l.id} : texte propre`);
    }
  }
  assert.deepEqual(p.erreurs, []);
  await p.context().close();
});

test('séance : lien vers la leçon au tableau et « Explique-moi au tableau » par l\'IA, en mode sombre', async () => {
  for (const largeur of [1280, 375]) {
    const p = await page({ largeur });
    await p.addInitScript(() => localStorage.setItem('dcg.theme', 'sombre'));
    let demande = null;
    await p.route('**/__fonctions/tuteur', async (r) => {
      demande = JSON.parse(r.request().postData());
      await r.fulfill({ contentType: 'application/json', body: JSON.stringify({ texte: '1. **Le principe** : on répartit le coût du bien sur sa durée d\'utilisation.\n2. Le calcul : base / durée.\n3. Exemple : 30 000 € sur 5 ans, soit 6 000 € par an.' }) });
    });
    await p.goto(BASE + '#/seance/ue9/4-1');
    await p.locator('.tb-invit', { hasText: 'Amortissement linéaire' }).waitFor();
    await p.locator('#notion-tableau').selectOption('Amortissements');
    await p.getByRole('button', { name: '🧑‍🏫 Explique-moi au tableau' }).click();
    const ia = p.locator('.tb-ia');
    await ia.locator('.tb-ttl', { hasText: 'Amortissements' }).waitFor();
    assert.equal(demande.mode, 'libre');
    assert.equal(demande.chapitre.id, '4-1');
    assert.match(demande.question, /« Amortissements »/);
    assert.equal(await ia.locator('.tb-et:visible h3').innerText(), 'Le principe');
    await ia.getByRole('button', { name: 'Étape suivante ▶' }).click();
    await ia.getByRole('button', { name: 'Étape suivante ▶' }).click();
    assert.equal(await ia.locator('.tb-et:visible').count(), 3);
    // Sur une séance, les flèches du clavier ne pilotent pas le tableau IA.
    await p.locator('h1').click();
    await p.keyboard.press('ArrowLeft');
    assert.equal(await ia.locator('.tb-et:visible').count(), 3, 'flèche ← sans effet sur la séance');
    await ia.getByRole('button', { name: 'Résumé ✓' }).click();
    await ia.getByText('Définition de ta fiche').waitFor();
    assert.doesNotMatch(await ia.innerText(), /\bnull\b|undefined/, 'aucun « null » affiché sous le résumé');
    assert.equal(await p.locator('html[data-theme="sombre"]').count(), 1);
    await ia.screenshot({ path: `/tmp/dcg-tb-ia-${largeur}.png` });
    await p.locator('.tb-invit').first().screenshot({ path: `/tmp/dcg-tb-invit-${largeur}.png` });
    await p.locator('.tb-invit').first().click();
    await p.locator('.tb-ttl', { hasText: 'Amortissement linéaire' }).waitFor();
    // Les retraits des écritures de journal sont gardés au tableau (white-space: pre-wrap).
    assert.equal(await p.locator('.tb-ecr').first().evaluate((e) => getComputedStyle(e).whiteSpace), 'pre-wrap');
    // Flèche → sur la page de la leçon : étape suivante, annoncée aux lecteurs d'écran.
    await p.locator('.tb-ttl').click();
    await p.keyboard.press('ArrowRight');
    assert.equal(await p.locator('.tb-et:visible').count(), 2);
    assert.match(await p.locator('.tb p.cache').innerText(), /Étape 2 sur 5/);
    await p.screenshot({ path: `/tmp/dcg-tb-sombre-${largeur}.png`, fullPage: true });
    assert.deepEqual(p.erreurs, []);
    await p.context().close();
  }
});

test('Explique-moi au tableau : sans synchronisation ou en erreur, message clair', async () => {
  const p = await page({ sync: false });
  await p.goto(BASE + '#/seance/ue5/1-1');
  await p.getByRole('button', { name: '🧑‍🏫 Explique-moi au tableau' }).click();
  await p.locator('.tb-ia .alerte', { hasText: 'synchronisation' }).waitFor();
  const q = await page();
  await q.route('**/__fonctions/tuteur', (r) => r.fulfill({ status: 429, body: '{}' }));
  await q.goto(BASE + '#/seance/ue5/1-1');
  await q.getByRole('button', { name: '🧑‍🏫 Explique-moi au tableau' }).click();
  await q.locator('.tb-ia .alerte', { hasText: 'limite de 30 demandes' }).waitFor();
  assert.equal(await q.getByRole('button', { name: '🧑‍🏫 Explique-moi au tableau' }).isDisabled(), false, 'bouton réactivé');
  assert.deepEqual([...p.erreurs, ...q.erreurs], []);
});
