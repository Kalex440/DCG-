import { h } from '../dom.js';
import { chargerIndex } from '../donnees.js';

export async function progression({ store }) {
  const index = await chargerIndex();
  const { chapitres } = await store.lireTout();
  return h('div', {}, h('h1', {}, `Progression · ${index.titre}`),
    index.chapitres.map((c) => {
      const s = chapitres[c.id];
      const score = s?.meilleur_score ?? 0;
      return h('a', { class: 'carte', href: `#/seance/${c.id}`, style: 'display:block;color:inherit;text-decoration:none' },
        h('strong', {}, `${c.id} · ${c.titre}`),
        h('p', { class: 'muted' }, `${s?.statut ?? 'À faire'} · meilleur score ${score} %`),
        h('div', { class: 'barre-prog' }, h('span', { style: `width:${score}%` })));
    }));
}
