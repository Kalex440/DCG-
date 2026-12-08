import { h } from '../dom.js?v=1796732396';
import { chargerUes, chargerIndex } from '../donnees.js?v=1796732396';

export async function drive() {
  const ues = await chargerUes();
  const index = await Promise.all(ues.map((u) => chargerIndex(u.id)));
  return h('div', {}, h('h1', {}, 'Mes cours sur Drive'),
    h('div', { class: 'carte' },
      h('p', {}, h('a', { class: 'bouton', href: index[0].dcg, target: '_blank', rel: 'noopener' }, 'Dossier DCG')),
      index.map((i) => h('p', {}, h('a', { class: 'bouton secondaire', href: i.drive, target: '_blank', rel: 'noopener' }, `Dossier ${i.titre}`))),
      h('p', { class: 'muted' }, 'Les fichiers s\'ouvrent avec ton compte Google.')),
    index.flatMap((i) => i.chapitres.filter((c) => c.drive.length).map((c) => h('div', { class: 'carte' },
      h('strong', {}, `${i.titre} · ${c.id} · ${c.titre}`),
      h('ul', {}, c.drive.map((f) => h('li', {}, h('a', { class: 'fichier-drive', href: f.url, target: '_blank', rel: 'noopener' }, f.titre))))))));
}
