// Check-list « Missions du jour » (fonctions pures, testées).
// Une mission est barrée automatiquement quand le chapitre est validé (QCM ≥ 15/20).
import { datesDuPlan, binomeDuJour, dansLePlan } from './plan.js?v=1796797513';
import { cle } from './cles.js?v=1796797513';

export { datesDuPlan };

// ues : [{ id, chapitres: [{ id, titre }] }] ; chapitres : progrès par clé ; tentatives : [{ chapitre, date }].
// fiches : { cle: [savoir-faire] } ; coches : Set des points « à savoir » cochés à la main.
export function missionsDuJour({ ues, chapitres, tentatives, jour, plan, fiches = {}, coches = new Set(), maxSavoir = 4 }) {
  const vu = (k) => chapitres[k]?.statut === 'Vu';
  const travailleAujourdhui = new Set(tentatives.filter((t) => t.date === jour).map((t) => t.chapitre));
  const aujourdhui = [];
  const retard = [];

  const binome = binomeDuJour(jour, plan);

  for (const u0 of ues) {
    const u = { ...u0, chapitres: u0.chapitres.filter(dansLePlan) };
    const dates = datesDuPlan(u.chapitres.map((c) => c.id), plan, u.id);
    // Chapitre du jour (UE du binôme du jour) = le dernier chapitre dont la date est arrivée.
    // Les chapitres d'avant qui ne sont pas validés sont « en retard ».
    const courant = u.chapitres.findLastIndex((c) => dates[c.id] <= jour);
    const duJour = binome.includes(u.id);
    u.chapitres.forEach((c, i) => {
      if (i > courant || (i === courant && !duJour)) return;
      const k = cle(u.id, c.id);
      const m = { ue: u.id, id: c.id, titre: c.titre, cle: k, date: dates[c.id], fait: vu(k), enCours: chapitres[k]?.statut === 'En cours' };
      if (i === courant) aujourdhui.push(m);
      // En retard : pas encore validé, ou rattrapé aujourd'hui (on le garde, barré, pour voir le progrès).
      else if (!m.fait || travailleAujourdhui.has(k)) retard.push(m);
    });
  }
  retard.sort((a, b) => a.date.localeCompare(b.date));

  const aSavoir = aujourdhui.flatMap((m) => (fiches[m.cle] || []).slice(0, maxSavoir).map((texte, i) => {
    const id = `${m.cle}#${i}`;
    return { id, ue: m.ue, chapitre: m.id, texte, fait: m.fait || coches.has(id), auto: m.fait };
  }));

  const toutes = [...aujourdhui, ...retard, ...aSavoir];
  return { aujourdhui, retard, aSavoir, total: toutes.length, faites: toutes.filter((x) => x.fait).length };
}
