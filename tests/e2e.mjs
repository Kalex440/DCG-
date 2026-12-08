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

async function page() {
  const ctx = await navigateur.newContext({ viewport: { width: 375, height: 800 } });
  const p = await ctx.newPage();
  await p.clock.setFixedTime(new Date('2026-12-10T08:00:00'));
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
  await p.getByText('Chapitre du jour').first().waitFor();
  assert.match(await p.locator('#app').innerText(), /\d+ ?%/);
  await p.screenshot({ path: '/tmp/dcg-accueil.png', fullPage: true });
  assert.deepEqual(p.erreurs, []);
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
