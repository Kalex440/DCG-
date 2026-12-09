// Vérifie le format des fichiers de chapitre. Usage : node scripts/valider.mjs data/ue5
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export function validerChapitre(c) {
  const e = [];
  const id = c?.id ?? '?';
  if (!c?.id || !c?.titre) e.push(`${id} : id ou titre manquant`);
  const f = c?.fiche;
  if (!f || !Array.isArray(f.notions) || !f.notions.length) e.push(`${id} : fiche.notions vide`);
  if (!f || !Array.isArray(f.auteurs)) e.push(`${id} : fiche.auteurs manquant`);
  if (!f || !Array.isArray(f.aRetenir) || !f.aRetenir.length) e.push(`${id} : fiche.aRetenir vide`);
  if (!f || !Array.isArray(f.savoirFaire) || !f.savoirFaire.length) e.push(`${id} : fiche.savoirFaire vide`);
  const qs = Array.isArray(c?.questions) ? c.questions : [];
  if (qs.length < 15) e.push(`${id} : ${qs.length} questions (15 minimum)`);
  const vues = new Set();
  qs.forEach((q, i) => {
    if (!q.q || !q.explication) e.push(`${id} q${i + 1} : texte ou explication manquant`);
    if (!Array.isArray(q.choix) || q.choix.length !== 4) e.push(`${id} q${i + 1} : il faut 4 choix`);
    else if (new Set(q.choix).size !== 4) e.push(`${id} q${i + 1} : choix en double`);
    if (!Number.isInteger(q.bonne) || q.bonne < 0 || q.bonne > 3) e.push(`${id} q${i + 1} : bonne réponse invalide`);
    if (vues.has(q.q)) e.push(`${id} q${i + 1} : question en double`);
    vues.add(q.q);
  });
  const ex = Array.isArray(c?.exercices) ? c.exercices : [];
  if (ex.length < 3) e.push(`${id} : ${ex.length} exercices (3 minimum)`);
  ex.forEach((x, i) => { if (!x.enonce || !x.corrige) e.push(`${id} ex${i + 1} : énoncé ou corrigé manquant`); });
  if (!Array.isArray(c?.annales)) e.push(`${id} : annales manquant`);
  return e;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dossiers = process.argv[2] ? [process.argv[2]] : JSON.parse(readFileSync('data/ues.json', 'utf8')).map((u) => `data/${u.id}`);
  const erreurs = [];
  for (const dossier of dossiers) {
  const index = JSON.parse(readFileSync(join(dossier, 'index.json'), 'utf8'));
  const presents = new Set(readdirSync(dossier));
  for (const { id } of index.chapitres) {
    if (!presents.has(`${id}.json`)) { erreurs.push(`${id} : fichier absent`); continue; }
    erreurs.push(...validerChapitre(JSON.parse(readFileSync(join(dossier, `${id}.json`), 'utf8'))));
  }
  }
  erreurs.forEach((x) => console.log('✗', x));
  console.log(`${erreurs.length} erreur(s)`);
  process.exit(erreurs.length ? 1 : 0);
}
