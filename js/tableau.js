// Calculs du Dashboard et de la roue de révision (fonctions pures, testées).
import { lireCle, cle } from './cles.js?v=1796924051';
import { dansLePlan, datesDuPlan } from './plan.js?v=1796924051';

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

// Lundi de la semaine d'une date.
export function lundi(iso) {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

// Niveau hebdomadaire d'une UE : n dernières semaines (lundi → dimanche), la plus ancienne d'abord.
export function notesHebdo(tentatives, ue, jour, n = 8) {
  const debut = lundi(jour);
  const semaines = Array.from({ length: n }, (_, i) => ({ debut: decaler(debut, (i - n + 1) * 7), questions: 0, justes: 0 }));
  for (const t of tentatives) {
    if (lireCle(t.chapitre).ue !== ue) continue;
    const s = semaines.find((x) => x.debut === lundi(t.date));
    if (s) { s.questions += 1; if (t.juste) s.justes += 1; }
  }
  return semaines.map((s) => ({ ...s, fin: decaler(s.debut, 6), note: sur20(s.justes, s.questions) }));
}

// Semaine où chaque chapitre a été validé : 1er jour où la séance du chapitre a 75 % de bonnes
// réponses (10 réponses au moins) ; à défaut (statut « Vu » sans trace), le jour de sa dernière réponse.
export function datesValidation(chapitres, tentatives, jour) {
  const parJour = new Map();
  for (const t of tentatives) {
    const k = `${t.chapitre}|${t.date}`;
    const p = parJour.get(k) || { chapitre: t.chapitre, date: t.date, n: 0, j: 0 };
    p.n += 1; if (t.juste) p.j += 1;
    parJour.set(k, p);
  }
  const res = {};
  for (const p of [...parJour.values()].sort((a, b) => a.date.localeCompare(b.date))) {
    if (!res[p.chapitre] && p.n >= 10 && p.j / p.n >= 0.75) res[p.chapitre] = p.date;
  }
  for (const [k, c] of Object.entries(chapitres)) {
    if (c.statut !== 'Vu' || res[k]) continue;
    const dates = tentatives.filter((t) => t.chapitre === k).map((t) => t.date).sort();
    res[k] = dates.at(-1) || jour;
  }
  for (const k of Object.keys(res)) if (chapitres[k]?.statut !== 'Vu') delete res[k];
  return res;
}

// Progression hebdomadaire d'une UE sur toute la période du plan (semaines du lundi au dimanche) :
// % de leçons validées en fin de semaine (null pour les semaines à venir) et % prévu par le plan.
export function progressionHebdo(u, chapitres, tentatives, jour, plan) {
  const lecons = u.chapitres.filter(dansLePlan);
  const total = lecons.length || 1;
  const valid = datesValidation(chapitres, tentatives, jour);
  const dates = datesDuPlan(lecons.map((c) => c.id), plan, u.id);
  const semaines = [];
  for (let d = lundi(plan.debut); d <= plan.fin; d = decaler(d, 7)) {
    const fin = decaler(d, 6);
    const borne = fin < jour ? fin : jour;
    const passee = d <= jour;
    const valides = passee ? lecons.filter((c) => (valid[cle(u.id, c.id)] ?? '9999') <= borne).length : null;
    const prevus = lecons.filter((c) => dates[c.id] <= (passee ? borne : fin)).length;
    semaines.push({ debut: d, fin, valides, pct: passee ? Math.round((valides / total) * 100) : null, prevu: Math.round((prevus / total) * 100), courante: d === lundi(jour) });
  }
  return semaines;
}

// Roue du samedi : leçons prévues de lundi à aujourd'hui, ou travaillées cette semaine.
export function chapitresDeLaSemaine(ues, tentatives, jour, plan) {
  const debut = lundi(jour);
  const travailles = new Set(tentatives.filter((t) => t.date >= debut && t.date <= jour).map((t) => t.chapitre));
  return ues.flatMap((u) => {
    const lecons = u.chapitres.filter(dansLePlan);
    const dates = datesDuPlan(lecons.map((c) => c.id), plan, u.id);
    return lecons.filter((c) => (dates[c.id] >= debut && dates[c.id] <= jour) || travailles.has(cle(u.id, c.id)))
      .map((c) => ({ ue: u.id, id: c.id, titre: c.titre, cle: cle(u.id, c.id), date: dates[c.id] }));
  });
}

// Planning de tous les samedis du plan : pour chacun, les leçons qui seront sur la roue.
export function planningSamedis(ues, plan, dispo = new Set()) {
  const premier = new Date(plan.debut + 'T12:00:00Z');
  premier.setUTCDate(premier.getUTCDate() + ((6 - premier.getUTCDay() + 7) % 7));
  const res = [];
  for (let d = premier; d.toISOString().slice(0, 10) <= plan.fin; d.setUTCDate(d.getUTCDate() + 7)) {
    const samedi = d.toISOString().slice(0, 10);
    const chapitres = chapitresDeLaSemaine(ues, [], samedi, plan).map((c) => ({ ...c, pret: dispo.has(`${c.ue}/${c.id}`) }));
    res.push({ samedi, chapitres });
  }
  return res;
}
