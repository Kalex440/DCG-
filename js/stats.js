// Calculs pour le tableau de bord (fonctions pures, testées).
import { lireCle } from './cles.js?v=1796733163';
import { joursDeRevision } from './plan.js?v=1796733163';

const arrondi1 = (x) => Math.round(x * 10) / 10;

// { ue: [{ date, note /20 }] } triées par date.
export function notesParJour(tentatives) {
  const acc = {};
  for (const t of tentatives) {
    const { ue } = lireCle(t.chapitre);
    const k = `${ue}|${t.date}`;
    acc[k] = acc[k] || { ue, date: t.date, juste: 0, total: 0 };
    acc[k].total += 1;
    if (t.juste) acc[k].juste += 1;
  }
  const res = {};
  for (const v of Object.values(acc)) (res[v.ue] = res[v.ue] || []).push({ date: v.date, note: arrondi1((v.juste / v.total) * 20) });
  for (const ue of Object.keys(res)) res[ue].sort((a, b) => a.date.localeCompare(b.date));
  return res;
}

export function moyenneRecente(notes, n = 3) {
  const d = notes.slice(-n);
  return d.length ? arrondi1(d.reduce((s, x) => s + x.note, 0) / d.length) : null;
}

export function joursDeTravail(tentatives, aujourdhui) {
  const mois = aujourdhui.slice(0, 7);
  return new Set(tentatives.filter((t) => t.date.startsWith(mois)).map((t) => t.date)).size;
}

// ues : [{ id, titre, chapitres: [{ id, titre }] }] ; chapitres : progrès par clé.
export function calendrier(ues, chapitres, aujourdhui, plan, max = 5) {
  const jours = joursDeRevision(plan.debut, plan.fin);
  const items = [];
  for (const u of ues) {
    const ids = u.chapitres.map((c) => c.id);
    ids.forEach((id, i) => {
      const premierJour = jours[Math.ceil((i * jours.length) / ids.length)] ?? jours.at(-1);
      const cleChap = u.id === 'ue5' ? id : `${u.id}/${id}`;
      if (chapitres[cleChap]?.statut === 'Vu') return;
      const etat = premierJour < aujourdhui ? 'en retard' : premierJour === aujourdhui ? "aujourd'hui" : 'à venir';
      items.push({ ue: u.id, ueTitre: u.titre, id, titre: u.chapitres[i].titre, date: premierJour, etat });
    });
  }
  return items.sort((a, b) => a.date.localeCompare(b.date)).slice(0, max);
}

export const salutation = (heure) => (heure < 12 ? 'Bonjour' : heure < 18 ? 'Bon après-midi' : 'Bonsoir');
