// Rappel de pause : temps passé sur le site (onglet visible), remis à zéro après une vraie pause.
export const SEUIL = 3 * 3600;          // 3 h d'écran
export const VRAIE_PAUSE = 15 * 60;     // 15 min loin du site = pause prise
export const REPORT = 15 * 60;          // « encore 15 minutes »
const SAUT_MAX = 60;                    // au plus 60 s comptées entre deux tics (veille, onglet gelé)

export const etatInitial = (maintenant) => ({ cumul: 0, dernierTic: maintenant, prochainRappel: SEUIL });

// À appeler régulièrement tant que l'onglet est visible, et quand il le redevient.
export function tic(etat, maintenant) {
  const e = etat || etatInitial(maintenant);
  const ecart = (maintenant - e.dernierTic) / 1000;
  if (ecart >= VRAIE_PAUSE) return { ...etatInitial(maintenant) };
  return { ...e, cumul: e.cumul + Math.max(0, Math.min(ecart, SAUT_MAX)), dernierTic: maintenant };
}

// Onglet caché : on note l'heure, le temps caché ne compte pas.
export const cacher = (etat, maintenant) => ({ ...(etat || etatInitial(maintenant)), dernierTic: maintenant });

export const doitRappeler = (etat) => !!etat && etat.cumul >= etat.prochainRappel;
export const reporter = (etat, secondes = REPORT) => ({ ...etat, prochainRappel: etat.cumul + secondes });

export function duree(secondes) {
  const h = Math.floor(secondes / 3600), m = Math.floor((secondes % 3600) / 60);
  return h ? `${h} h${m ? ` ${String(m).padStart(2, '0')}` : ''}` : `${m} min`;
}
