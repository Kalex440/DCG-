import { h } from '../dom.js?v=1796733163';
import { chargerUes, chargerIndex, cle } from '../donnees.js?v=1796733163';

export const COURT = { ue1: 'UE 1 Droit', ue5: 'UE 5 Éco', ue8: 'UE 8 SIG', ue9: 'UE 9 Compta' };
export const couleur = (ue) => `var(--${ue})`;

// [{ id, titre, chapitres: [{ id, titre, partie, drive }] }]
export async function chargerTout() {
  const ues = await chargerUes();
  return Promise.all(ues.map(async (u) => ({ ...(await chargerIndex(u.id)), id: u.id })));
}

export const sur20 = (pourcent) => Math.round(pourcent / 5 * 10) / 10;

export function ligneChapitre(u, c, chapitres) {
  const s = chapitres[cle(u.id, c.id)];
  const etat = s?.statut === 'Vu' ? 'vu' : s?.statut === 'En cours' ? 'encours' : '';
  const note = s && s.meilleur_score > 0 ? h('span', { class: 'note' }, `${sur20(s.meilleur_score)}/20`) : h('span', { class: 'note afaire' }, 'à faire');
  return h('a', { class: 'ligne-chap', href: `#/seance/${u.id}/${c.id}` },
    h('span', { class: `etat ${etat}` }, etat === 'vu' ? '✓' : ''), h('span', {}, `${c.id} · ${c.titre}`), note);
}
