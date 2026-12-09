import { h } from '../dom.js?v=1796792274';
import { cle } from '../donnees.js?v=1796792274';
import { chargerTout, couleur, sur20 } from './commun.js?v=1796792274';

export async function badges({ store }) {
  const [ues, { chapitres }] = await Promise.all([chargerTout(), store.lireTout()]);
  const n = ues.reduce((s, u) => s + u.chapitres.filter((c) => chapitres[cle(u.id, c.id)]?.statut === 'Vu').length, 0);
  return h('div', {}, h('h1', {}, 'Badges'),
    h('p', { class: 'muted' }, `${n} badge(s) gagné(s). Un badge = un chapitre validé avec au moins 15/20 au QCM.`),
    ues.map((u) => h('section', { class: 'carte' },
      h('h2', { style: `border-left:5px solid ${couleur(u.id)};padding-left:10px` }, u.titre),
      h('div', { class: 'badges' }, u.chapitres.map((c) => {
        const s = chapitres[cle(u.id, c.id)];
        const ok = s?.statut === 'Vu';
        return h('a', { class: `badge ${ok ? '' : 'verrou'}`, href: `#/seance/${u.id}/${c.id}`, style: 'color:inherit;text-decoration:none' },
          h('span', {}, ok ? '🏅' : '🔒'), c.titre, ok ? h('small', { class: 'muted' }, `${sur20(s.meilleur_score)}/20`) : null);
      })))));
}
