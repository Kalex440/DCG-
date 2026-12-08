import { h } from '../dom.js?v=1796733163';
import { chargerTout, couleur, ligneChapitre } from './commun.js?v=1796733163';

export async function cours({ store }) {
  const [ues, { chapitres }] = await Promise.all([chargerTout(), store.lireTout()]);
  return h('div', {}, h('h1', {}, 'Mes cours'),
    h('div', { class: 'cours-ue' }, ues.map((u) => h('section', { class: 'carte' },
      h('h3', { style: 'display:flex;gap:8px;align-items:center;margin:0 0 10px' }, h('span', { class: 'pastille', style: `background:${couleur(u.id)}` }), u.titre),
      u.chapitres.map((c) => ligneChapitre(u, c, chapitres))))));
}
