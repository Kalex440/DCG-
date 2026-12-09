// Calculs du Dashboard et de la roue de révision (fonctions pures, testées).
import { lireCle, cle } from './cles.js?v=1796795307';
import { dansLePlan, datesDuPlan } from './plan.js?v=1796795307';

const decaler = (iso, n) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const sur20 = (j, n) => (n ? Math.round((j / n) * 200) / 10 : null);

// n derniers jours (le plus ancien d'abord) : { date, questions, justes, note }.
export function serieJours(tentatives, jour, n = 30) {
  const parJour = {};
  for (const t of tentatives) { const p = (parJour[t.date] ||= { q: 0, j: 0 }); p.q += 1; if (t.juste) p.j += 1; }
  return Array.from({ length: n }, (_, i) => {
    const date = decaler(jour, i - n + 1);
    const p = parJour[date] || { q: 0, j: 0 };
    return { date, questions: p.q, justes: p.j, note: sur20(p.j, p.q) };
  });
}

// Note /20 sur [debut, fin] (inclus), null sans réponse.
export function notePeriode(tentatives, debut, fin) {
  const t = tentatives.filter((x) => x.date >= debut && x.date <= fin);
  return sur20(t.filter((x) => x.juste).length, t.length);
}

// Jours de travail d'affilée qui finissent aujourd'hui (ou hier si rien encore aujourd'hui).
export function serieActuelle(tentatives, jour) {
  const jours = new Set(tentatives.map((t) => t.date));
  let d = jours.has(jour) ? jour : decaler(jour, -1);
  let n = 0;
  while (jours.has(d)) { n += 1; d = decaler(d, -1); }
  return n;
}

// Séances = réponses regroupées par chapitre et par jour, les plus récentes d'abord.
export function dernieresSeances(tentatives, max = 6) {
  const g = new Map();
  tentatives.forEach((t, i) => {
    const k = `${t.date}|${t.chapitre}`;
    const s = g.get(k) || { ...lireCle(t.chapitre), chapitre: t.chapitre, date: t.date, n: 0, justes: 0, ordre: i };
    s.n += 1; if (t.juste) s.justes += 1; s.ordre = i;
    g.set(k, s);
  });
  return [...g.values()].map((s) => ({ ...s, note: sur20(s.justes, s.n) }))
    .sort((a, b) => b.date.localeCompare(a.date) || b.ordre - a.ordre).slice(0, max);
}

// Par UE : leçons validées / total, et note /20 des 14 derniers jours.
export function progressionUes(ues, chapitres, tentatives, jour) {
  const debut = decaler(jour, -13);
  return ues.map((u) => {
    const lecons = u.chapitres.filter(dansLePlan);
    const valides = lecons.filter((c) => chapitres[cle(u.id, c.id)]?.statut === 'Vu').length;
    const t = tentatives.filter((x) => lireCle(x.chapitre).ue === u.id);
    return { ue: u.id, titre: u.titre, valides, total: lecons.length, note: notePeriode(t, debut, jour) };
  });
}

// Secteurs de la roue : chapitres déjà au programme (date passée) ou déjà travaillés,
// les plus fragiles d'abord ; complétés par les prochains chapitres si besoin.
export function secteursRoue(ues, chapitres, tentatives, jour, plan, max = 8) {
  const travailles = new Set(tentatives.map((t) => t.chapitre));
  const tous = ues.flatMap((u) => {
    const lecons = u.chapitres.filter(dansLePlan);
    const dates = datesDuPlan(lecons.map((c) => c.id), plan, u.id);
    return lecons.map((c) => {
      const k = cle(u.id, c.id);
      return { ue: u.id, id: c.id, titre: c.titre, cle: k, date: dates[c.id], score: chapitres[k]?.meilleur_score ?? 0, vu: chapitres[k]?.statut === 'Vu' };
    });
  });
  const vus = tous.filter((c) => c.date <= jour || travailles.has(c.cle)).sort((a, b) => a.score - b.score || a.date.localeCompare(b.date));
  const suite = tous.filter((c) => !vus.includes(c)).sort((a, b) => a.date.localeCompare(b.date));
  return [...vus, ...suite].slice(0, max);
}

// Tirage : un secteur au hasard et l'angle final de la roue (plusieurs tours, pointeur en haut).
export function tirer(n, rng = Math.random, tours = 5) {
  const i = Math.min(n - 1, Math.floor(rng() * n));
  const part = 360 / n;
  const decalage = (rng() - 0.5) * part * 0.6; // pas pile au milieu, plus naturel
  return { i, angle: tours * 360 + (360 - (i * part + part / 2)) + decalage };
}
