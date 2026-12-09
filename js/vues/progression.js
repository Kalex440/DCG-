import { h } from '../dom.js?v=1796795307';
import { chargerUes, chargerIndex, cle } from '../donnees.js?v=1796795307';

export async function progression({ store }) {
  const ues = await chargerUes();
  const { chapitres } = await store.lireTout();
  const blocs = [];
  for (const u of ues) {
    const index = await chargerIndex(u.id);
    blocs.push(h('h2', {}, index.titre), index.chapitres.map((c) => {
      const s = chapitres[cle(u.id, c.id)];
      const score = s?.meilleur_score ?? 0;
      return h('a', { class: 'carte', href: `#/seance/${u.id}/${c.id}`, style: 'display:block;color:inherit;text-decoration:none' },
        h('strong', {}, `${c.id} · ${c.titre}`),
        h('p', { class: 'muted' }, `${s?.statut ?? 'À faire'} · meilleur score ${score} %`),
        h('div', { class: 'barre-prog' }, h('span', { style: `width:${score}%` })));
    }));
  }
  return h('div', {}, h('h1', {}, 'Progression'), blocs);
}
