// Page « Méthodes » : minuteur Pomodoro, boîte GTD et fiches de méthodes de travail.
import { h, aujourdhui } from '../dom.js?v=1797758817';
import { METHODES, ajouterNote, trier, sections, DUREES, mmss } from '../methodes.js?v=1797758817';

const lire = (cle, defaut) => { try { return JSON.parse(localStorage.getItem(cle)) ?? defaut; } catch { return defaut; } };
const ecrire = (cle, v) => { try { localStorage.setItem(cle, JSON.stringify(v)); } catch { /* stockage bloqué */ } };

let tic = null; // un seul minuteur à la fois, arrêté quand on quitte la page

// Temps de concentration réel, en secondes par jour (clé dcg.focus.AAAA-MM-JJ).
// Lu par le Life Planner (même adresse kalex440.github.io, donc même stockage).
const cleFocus = (jour) => `dcg.focus.${jour}`;
let session = null; // { debut, jour } pendant une phase de travail en cours
const compterSession = () => {
  if (!session) return;
  const s = Math.round((Date.now() - session.debut) / 1000);
  if (s > 0) ecrire(cleFocus(session.jour), lire(cleFocus(session.jour), 0) + s);
  session = null;
};
addEventListener('pagehide', compterSession);
addEventListener('hashchange', () => { if (!location.hash.startsWith('#/methodes')) { compterSession(); clearInterval(tic); tic = null; document.title = 'DCG 2027 · Espace de révision'; } });

export function methodes() {
  return h('div', { class: 'methodes' },
    h('h1', {}, 'Méthodes de travail'),
    h('p', { class: 'muted' }, 'Organise-toi avec le Pomodoro et la boîte GTD, puis choisis la bonne méthode pour apprendre.'),
    h('div', { class: 'methodes-outils' }, minuteur(), boiteGtd()),
    fiches());
}

// --- Minuteur Pomodoro
function minuteur() {
  const jour = aujourdhui();
  const cleJour = `dcg.pomodoro.${jour}`;
  let mode = lire('dcg.pomodoro.mode', '25/5');
  let phase = 'travail';
  let reste = DUREES[mode][phase] * 60;
  let fin = null;

  const temps = h('div', { class: 'pomo-temps', role: 'timer', 'aria-live': 'off' });
  const etiquette = h('div', { class: 'pomo-phase' });
  const compte = h('p', { class: 'muted' });
  const demarrer = h('button', { class: 'bouton', type: 'button' });
  const choix = h('div', { class: 'dash-periodes pomo-modes' }, Object.keys(DUREES).map((m) =>
    h('button', { type: 'button', 'data-mode': m, onclick: () => { if (fin) return; mode = m; ecrire('dcg.pomodoro.mode', m); phase = 'travail'; reste = DUREES[m].travail * 60; maj(); } }, m)));

  const maj = () => {
    temps.textContent = mmss(reste);
    etiquette.textContent = phase === 'travail' ? '🎯 Concentration' : '☕ Pause';
    carte.classList.toggle('en-pause', phase === 'pause');
    demarrer.textContent = fin ? 'Mettre en pause' : reste < DUREES[mode][phase] * 60 ? 'Reprendre' : phase === 'travail' ? 'Démarrer' : 'Lancer la pause';
    const n = lire(cleJour, 0);
    compte.textContent = n ? `🍅 ${n} pomodoro${n > 1 ? 's' : ''} aujourd'hui · ${n * DUREES[mode].travail} min de travail` : 'Aucun pomodoro aujourd\'hui pour l\'instant.';
    for (const b of choix.children) b.classList.toggle('actif', b.dataset.mode === mode);
    if (fin) document.title = `${mmss(reste)} · ${phase === 'travail' ? 'Concentration' : 'Pause'}`;
  };
  const arreter = () => { compterSession(); clearInterval(tic); tic = null; fin = null; document.title = 'DCG 2027 · Espace de révision'; };
  const sonner = () => {
    try {
      const ctx = new AudioContext(); const o = ctx.createOscillator(); const g = ctx.createGain();
      o.connect(g); g.connect(ctx.destination); o.frequency.value = 880; g.gain.value = 0.15; o.start(); o.stop(ctx.currentTime + 0.6);
    } catch { /* son indisponible */ }
  };
  const avancer = () => {
    // enregistre le temps chaque minute pour que le Life Planner se mette à jour en direct
    if (session && Date.now() - session.debut >= 60000) { compterSession(); session = { debut: Date.now(), jour: aujourdhui() }; }
    reste = (fin - Date.now()) / 1000;
    if (reste <= 0) {
      arreter(); sonner();
      if (phase === 'travail') ecrire(cleJour, lire(cleJour, 0) + 1);
      phase = phase === 'travail' ? 'pause' : 'travail';
      reste = DUREES[mode][phase] * 60;
    }
    maj();
  };
  demarrer.addEventListener('click', () => {
    if (fin) { arreter(); maj(); return; }
    clearInterval(tic);
    fin = Date.now() + reste * 1000;
    if (phase === 'travail') session = { debut: Date.now(), jour: aujourdhui() };
    tic = setInterval(avancer, 250);
    maj();
  });
  const reinit = h('button', { class: 'bouton secondaire', type: 'button', onclick: () => { arreter(); phase = 'travail'; reste = DUREES[mode].travail * 60; maj(); } }, 'Réinitialiser');

  const carte = h('section', { class: 'carte pomo', 'aria-label': 'Minuteur Pomodoro' },
    h('div', { class: 'entete' }, h('h2', {}, '🍅 Pomodoro'), choix),
    etiquette, temps, h('div', { class: 'pomo-boutons' }, demarrer, reinit), compte);
  maj();
  return carte;
}

// --- Boîte GTD
function boiteGtd() {
  const jour = aujourdhui();
  let liste = lire('dcg.gtd', []);
  const corps = h('div');
  const champ = h('input', { type: 'text', placeholder: 'Note une tâche ou une idée…', 'aria-label': 'Nouvelle note', maxlength: '200' });
  const sauver = (l) => { liste = l; ecrire('dcg.gtd', l); dessiner(); };

  const bouton = (texte, titre, action) => h('button', { type: 'button', class: 'gtd-action', title: titre, 'aria-label': titre, onclick: action }, texte);
  const ligne = (x, actions) => h('li', { class: `gtd-ligne ${x.etat === 'fait' ? 'fait' : ''}`, 'data-id': x.id },
    h('span', { class: 'gtd-texte' }, x.texte, x.date && x.etat === 'planifie' ? h('small', {}, x.date === jour ? 'aujourd\'hui' : new Date(x.date + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'short', day: '2-digit', month: '2-digit' })) : null),
    h('span', { class: 'gtd-actions' }, actions));
  const planifier = (x) => () => {
    const date = h('input', { type: 'date', value: jour, min: jour, 'aria-label': 'Date prévue' });
    const li = corps.querySelector(`[data-id="${x.id}"]`);
    li.replaceChildren(h('span', { class: 'gtd-texte' }, x.texte), h('span', { class: 'gtd-actions' }, date,
      bouton('OK', 'Planifier à cette date', () => sauver(trier(liste, x.id, 'planifie', date.value || jour))),
      bouton('✕', 'Annuler', dessiner)));
    date.focus();
  };
  const fait = (x) => () => sauver(trier(liste, x.id, 'fait', jour));
  const suppr = (x) => bouton('🗑', 'Supprimer', () => sauver(trier(liste, x.id, 'supprime')));
  const bloc = (titre, items, actions, vide) => [
    h('h3', { class: 'gtd-titre' }, titre, items.length ? h('span', { class: 'compteur' }, String(items.length)) : null),
    items.length ? h('ul', { class: 'gtd-liste' }, items.map((x) => ligne(x, actions(x)))) : vide ? h('p', { class: 'muted gtd-vide' }, vide) : null];

  function dessiner() {
    const s = sections(liste, jour);
    const faitsDuJour = s.faits.filter((x) => x.faitLe === jour);
    corps.replaceChildren(...[
      ...bloc('📥 Boîte de réception', s.boite, (x) => [
        bouton('✓', 'Fait (moins de 2 minutes)', fait(x)), bouton('📅', 'Planifier', planifier(x)),
        bouton('⏳', 'Un jour, peut-être', () => sauver(trier(liste, x.id, 'unjour'))), suppr(x)], 'Boîte vide : ta tête est libre 🎉'),
      ...bloc('📌 À faire aujourd\'hui', s.aujourdhui, (x) => [bouton('✓', 'Marquer comme fait', fait(x)), bouton('📅', 'Replanifier', planifier(x)), suppr(x)], 'Rien de prévu aujourd\'hui.'),
      ...bloc('🗓️ À venir', s.aVenir, (x) => [bouton('✓', 'Marquer comme fait', fait(x)), bouton('📅', 'Replanifier', planifier(x)), suppr(x)]),
      ...bloc('⏳ Un jour, peut-être', s.unJour, (x) => [bouton('📅', 'Planifier', planifier(x)), suppr(x)]),
      faitsDuJour.length ? h('p', { class: 'muted' }, `✅ ${faitsDuJour.length} tâche${faitsDuJour.length > 1 ? 's' : ''} faite${faitsDuJour.length > 1 ? 's' : ''} aujourd'hui.`) : null,
      s.faits.length ? h('button', { type: 'button', class: 'lien gtd-nettoyer', onclick: () => sauver(liste.filter((x) => x.etat !== 'fait')) }, 'Effacer les tâches faites') : null,
      new Date(jour + 'T12:00:00').getDay() === 0 ? h('div', { class: 'alerte' }, '🔎 C\'est dimanche : fais ta revue GTD. Vide la boîte, regarde « Un jour » et planifie ta semaine.') : null].filter(Boolean));
  }

  const form = h('form', { class: 'gtd-form', onsubmit: (e) => {
    e.preventDefault();
    sauver(ajouterNote(liste, champ.value, `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`));
    champ.value = ''; champ.focus();
  } }, champ, h('button', { class: 'bouton', type: 'submit' }, 'Ajouter'));

  dessiner();
  return h('section', { class: 'carte gtd', 'aria-label': 'Boîte GTD' }, h('h2', {}, '📥 Boîte GTD'),
    h('p', { class: 'muted' }, 'Note tout, puis trie : ✓ fait en moins de 2 min · 📅 planifier · ⏳ un jour · 🗑 jeter.'), form, corps);
}

// --- Fiches des méthodes
function fiches() {
  const grille = h('div', { class: 'methodes-grille' });
  let filtre = 'tout';
  const filtres = h('div', { class: 'dash-periodes' }, [['tout', 'Toutes'], ['organisation', 'S\'organiser'], ['memoriser', 'Comprendre et retenir']].map(([v, t]) =>
    h('button', { type: 'button', 'data-filtre': v, onclick: () => { filtre = v; dessiner(); } }, t)));
  const dessiner = () => {
    for (const b of filtres.children) b.classList.toggle('actif', b.dataset.filtre === filtre);
    grille.replaceChildren(...METHODES.filter((m) => filtre === 'tout' || m.famille === filtre).map((m) =>
      h('details', { class: 'carte methode', id: `methode-${m.id}` },
        h('summary', {}, h('span', { class: 'methode-icone', 'aria-hidden': 'true' }, m.icone),
          h('span', {}, h('strong', {}, m.nom), h('small', {}, m.famille === 'organisation' ? 'S\'organiser' : 'Comprendre et retenir'), h('span', { class: 'methode-but' }, m.but))),
        h('ol', {}, m.etapes.map((e) => h('li', {}, e))),
        h('p', {}, h('strong', {}, 'Quand ? '), m.quand),
        h('p', { class: 'methode-exemple' }, h('strong', {}, 'Exemple DCG : '), m.exemple),
        m.lien ? h('p', {}, m.lien.href ? h('a', { class: 'lien', href: m.lien.href }, `${m.lien.texte} →`) : h('span', { class: 'muted' }, `💡 ${m.lien.texte}`)) : null,
        m.outil ? h('p', { class: 'muted' }, `💡 L'outil est en haut de la page.`) : null)));
  };
  dessiner();
  return h('section', {}, h('div', { class: 'entete methodes-entete' }, h('h2', {}, 'Les fiches'), filtres), grille);
}
