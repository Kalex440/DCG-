import { h } from '../dom.js';
import { chargerIndex } from '../donnees.js';

export async function drive() {
  const index = await chargerIndex();
  return h('div', {}, h('h1', {}, 'Mes cours sur Drive'),
    h('div', { class: 'carte' },
      h('p', {}, h('a', { class: 'bouton', href: index.dcg, target: '_blank', rel: 'noopener' }, 'Dossier DCG')),
      h('p', {}, h('a', { class: 'bouton secondaire', href: index.drive, target: '_blank', rel: 'noopener' }, `Dossier ${index.titre}`)),
      h('p', { class: 'muted' }, 'Les fichiers s\'ouvrent avec ton compte Google.')),
    index.chapitres.filter((c) => c.drive.length).map((c) => h('div', { class: 'carte' },
      h('strong', {}, `${c.id} · ${c.titre}`),
      h('ul', {}, c.drive.map((f) => h('li', {}, h('a', { class: 'fichier-drive', href: f.url, target: '_blank', rel: 'noopener' }, f.titre)))))));
}
