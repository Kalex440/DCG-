// Plan de révision : répartit les chapitres sur les jours lundi→samedi.

const iso = (d) => d.toISOString().slice(0, 10);
const date = (s) => new Date(s + 'T00:00:00Z');

export function joursDeRevision(debut, fin) {
  const jours = [];
  for (let d = date(debut); d <= date(fin); d.setUTCDate(d.getUTCDate() + 1)) {
    if (d.getUTCDay() !== 0) jours.push(iso(d));
  }
  return jours;
}

export function chapitrePourDate(jour, ids, config) {
  if (jour < config.debut) return { id: ids[0], statut: 'avance' };
  if (jour > config.fin || date(jour).getUTCDay() === 0) return { id: jour > config.fin ? null : idDuJour(jour, ids, config), statut: 'libre' };
  return { id: idDuJour(jour, ids, config), statut: 'prevu' };
}

function idDuJour(jour, ids, config) {
  const jours = joursDeRevision(config.debut, config.fin);
  let i = jours.indexOf(jour);
  if (i < 0) i = jours.findIndex((j) => j > jour); // dimanche → jour suivant
  if (i < 0) i = jours.length - 1;
  return ids[Math.floor((i * ids.length) / jours.length)];
}

// Deux UE par jour, en alternance : Éco + Droit, puis SIG + Compta (le dimanche est libre).
export const BINOMES = [['ue5', 'ue1'], ['ue8', 'ue9']];
const binomeDe = (ue) => Math.max(0, BINOMES.findIndex((b) => b.includes(ue)));

// Jours de révision réservés à une UE.
export function joursUe(ue, plan) {
  return joursDeRevision(plan.debut, plan.fin).filter((_, i) => i % BINOMES.length === binomeDe(ue));
}

// UE travaillées ce jour-là ([] le dimanche ou hors du plan).
export function binomeDuJour(jour, plan) {
  const i = joursDeRevision(plan.debut, plan.fin).indexOf(jour);
  return i < 0 ? [] : BINOMES[i % BINOMES.length];
}

// Date prévue de chaque chapitre d'une UE, réparti sur les jours de cette UE.
export function datesDuPlan(ids, plan, ue = 'ue5') {
  const jours = joursUe(ue, plan);
  return Object.fromEntries(ids.map((id, i) => [id, jours[Math.ceil((i * jours.length) / ids.length)] ?? jours.at(-1)]));
}

// Les chapitres « 0-x » (méthode de l'épreuve) restent dans Mes cours mais ne sont pas planifiés.
export const dansLePlan = (c) => !String(c.id ?? c).startsWith('0-');
