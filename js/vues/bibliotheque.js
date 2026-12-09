// Pages « Bibliothèque » et « Annales » : envoyer, ranger, ouvrir et supprimer des PDF.
import { h } from '../dom.js?v=1796792601';
import { chargerUes } from '../donnees.js?v=1796792601';
import { SEAU, RUBRIQUES, chemin, verifierFichier, anneeValide, titreParDefaut, trier, filtrer, taille } from '../documents.js?v=1796792601';
import { COURT, couleur } from './commun.js?v=1796792601';
import { formulaireSynchro } from '../auth.js?v=1796792601';

export async function bibliotheque({ auth }, rubrique) {
  const R = RUBRIQUES[rubrique];
  const entete = [h('h1', {}, R.titre), h('p', { class: 'muted' }, R.intro)];
  if (!auth.session || !auth.client?.storage) {
    return h('div', {}, entete,
      h('div', { class: 'alerte' }, 'Tes PDF sont gardés sur Supabase : connecte la synchronisation pour les ajouter et les lire depuis tous tes appareils.'),
      formulaireSynchro(auth.client));
  }
  const client = auth.client;
  const userId = auth.session.user.id;
  const ues = await chargerUes();
  const etat = { docs: [], ue: '', texte: '' };

  const lu = await client.from('documents').select().eq('rubrique', rubrique);
  if (lu.error) {
    return h('div', {}, entete, h('div', { class: 'alerte' }, 'La bibliothèque n\'est pas encore installée sur Supabase : colle le fichier ',
      h('code', {}, 'supabase/documents.sql'), ' dans Supabase > SQL Editor puis clique sur Run.'));
  }
  etat.docs = lu.data || [];

  const liste = h('div', { class: 'docs-liste' });
  const compteur = h('span', { class: 'muted' });
  const msg = h('p', { class: 'muted docs-msg', 'aria-live': 'polite' });

  // Formulaire d'envoi
  const fichiers = h('input', { type: 'file', id: `fichiers-${rubrique}`, accept: 'application/pdf,.pdf', multiple: true, required: true });
  const choixUe = h('select', { id: `ue-${rubrique}` }, h('option', { value: '' }, 'Toutes UE / général'), ues.map((u) => h('option', { value: u.id }, COURT[u.id] || u.titre)));
  const titre = h('input', { type: 'text', id: `titre-${rubrique}`, maxlength: 200, placeholder: 'Facultatif : nom du fichier par défaut' });
  const annee = rubrique === 'annales' ? h('input', { type: 'number', id: `annee-${rubrique}`, min: 1990, max: 2100, step: 1, placeholder: 'ex. 2024' }) : null;
  const bouton = h('button', { class: 'bouton', type: 'submit' }, '⬆ Ajouter');

  const formulaire = h('form', { class: 'carte docs-ajout', onsubmit: async (e) => {
    e.preventDefault();
    const liste = [...fichiers.files];
    if (!liste.length) return;
    if (annee && !anneeValide(annee.value)) { msg.textContent = 'Année invalide (4 chiffres, ex. 2024).'; return; }
    const refus = liste.map(verifierFichier).filter(Boolean);
    if (refus.length) { msg.textContent = refus.join(' '); return; }
    bouton.disabled = true;
    let ok = 0;
    for (const [i, f] of liste.entries()) {
      msg.textContent = `Envoi ${i + 1}/${liste.length} : ${f.name}…`;
      const id = crypto.randomUUID();
      const ch = chemin(userId, rubrique, id, f.name);
      const up = await client.storage.from(SEAU).upload(ch, f, { contentType: 'application/pdf', upsert: false });
      if (up.error) { msg.textContent = `Échec de l'envoi de « ${f.name} ».`; continue; }
      const ligne = { id, rubrique, chemin: ch, taille: f.size, ue: choixUe.value || null,
        titre: (liste.length === 1 && titre.value.trim()) || titreParDefaut(f.name),
        annee: annee?.value ? +annee.value : null };
      const ins = await client.from('documents').insert(ligne).select().single();
      if (ins.error) { await client.storage.from(SEAU).remove([ch]); msg.textContent = `Échec de l'enregistrement de « ${f.name} ».`; continue; }
      etat.docs.push(ins.data || ligne);
      ok += 1;
    }
    bouton.disabled = false;
    if (ok) { msg.textContent = `${ok} PDF ajouté${ok > 1 ? 's' : ''}.`; formulaire.reset(); }
    dessiner();
  } },
  h('h2', {}, 'Ajouter des PDF'),
  h('div', { class: 'docs-champs' },
    h('label', {}, 'Fichier(s) PDF', fichiers),
    h('label', {}, 'UE', choixUe),
    annee ? h('label', {}, 'Année de l\'examen', annee) : null,
    h('label', {}, 'Titre', titre)),
  h('div', { class: 'docs-actions' }, bouton, h('span', { class: 'muted' }, 'PDF uniquement, 50 Mo max par fichier. Tu peux en choisir plusieurs.')),
  msg);

  // Filtres
  const filtres = h('div', { class: 'docs-filtres' });
  const recherche = h('input', { type: 'search', placeholder: 'Rechercher…', 'aria-label': 'Rechercher', oninput: (e) => { etat.texte = e.target.value; dessiner(); } });

  async function ouvrir(d) {
    const fen = window.open('', '_blank');
    const { data, error } = await client.storage.from(SEAU).createSignedUrl(d.chemin, 3600);
    if (error || !data?.signedUrl) { fen?.close(); msg.textContent = 'Impossible d\'ouvrir ce PDF.'; return; }
    if (fen) fen.location = data.signedUrl; else location.href = data.signedUrl;
  }

  async function supprimer(d) {
    if (!confirm(`Supprimer définitivement « ${d.titre} » ? Le PDF sera effacé de ton stockage.`)) return;
    const rm = await client.storage.from(SEAU).remove([d.chemin]);
    if (rm.error) { msg.textContent = 'Suppression impossible.'; return; }
    await client.from('documents').delete().eq('id', d.id);
    etat.docs = etat.docs.filter((x) => x.id !== d.id);
    dessiner();
  }

  function dessiner() {
    filtres.replaceChildren(
      ...[{ id: '', t: 'Toutes' }, ...ues.map((u) => ({ id: u.id, t: COURT[u.id] || u.titre }))].map((x) =>
        h('button', { type: 'button', class: `filtre ${etat.ue === x.id ? 'actif' : ''}`, 'aria-pressed': String(etat.ue === x.id), onclick: () => { etat.ue = x.id; dessiner(); } }, x.t)),
      recherche);
    const vus = trier(filtrer(etat.docs, etat));
    compteur.textContent = `${vus.length} PDF`;
    liste.replaceChildren(...(vus.length ? vus.map((d) => h('div', { class: 'doc' },
      h('span', { class: 'doc-icone', style: d.ue ? `background:${couleur(d.ue)}` : '' }, 'PDF'),
      h('div', { class: 'doc-infos' },
        h('button', { type: 'button', class: 'doc-titre', onclick: () => ouvrir(d) }, d.titre),
        h('small', {}, [d.ue ? COURT[d.ue] : 'Général', d.annee ? `Session ${d.annee}` : null, taille(d.taille || 0)].filter(Boolean).join(' · '))),
      h('button', { type: 'button', class: 'bouton secondaire petit', onclick: () => ouvrir(d) }, 'Ouvrir'),
      h('button', { type: 'button', class: 'doc-suppr', title: 'Supprimer', 'aria-label': `Supprimer ${d.titre}`, onclick: () => supprimer(d) }, '🗑')))
      : [h('p', { class: 'muted' }, etat.docs.length ? 'Aucun PDF ne correspond à ta recherche.' : rubrique === 'annales' ? 'Aucune annale pour l\'instant : ajoute ton premier sujet ci-dessus.' : 'Ta bibliothèque est vide : ajoute ton premier PDF ci-dessus.')]));
  }
  dessiner();

  return h('div', {}, entete, formulaire,
    h('section', { class: 'carte' }, h('div', { class: 'entete' }, h('h2', {}, rubrique === 'annales' ? 'Mes sujets' : 'Mes PDF'), compteur), filtres, liste));
}
