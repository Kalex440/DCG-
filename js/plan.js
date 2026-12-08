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
