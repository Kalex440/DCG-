// Tuteur tableau : le prof écrit la leçon au tableau, étape par étape, puis résumé et mini-quiz.
// Adresses : #/tableau (toutes les UE), #/tableau/<ue>, #/tableau/<ue>/<leçon>.
// Sur une séance : lien vers les leçons du chapitre et « Explique-moi au tableau » (tuteur IA).
import { h } from '../dom.js?v=1796924051';
import { chargerUes } from '../donnees.js?v=1796924051';
import { COURT, couleur } from './commun.js?v=1796924051';
import { LECONS, lecon, leconsDuChapitre, segments, reponseJuste, lireNombre, consigneTableau, etapesDepuisTexte, meilleur } from '../tuteur-tableau.js?v=1796924051';
import { demandeLibre, appelerTuteur } from '../ia.js?v=1796924051';

const MODES = { exo: ['✏️', 'Exercice'], notion: ['📘', 'Notion'], revision: ['⚡', 'Révision'] };
const CLE = (ue, id) => `dcg.tableau.${ue}/${id}`;
const lire = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
const ecrire = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* stockage bloqué */ } };
const melange = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((v) => v[1]);

// Figures dessinées (SVG fixes écrits ici, aucun contenu extérieur).
const FIGURES = {
  offreDemande: `<svg viewBox="0 0 420 220" role="img" aria-label="Courbe de demande décroissante et courbe d'offre croissante qui se croisent au point d'équilibre : prix 20, quantité 60">
    <line x1="50" y1="190" x2="405" y2="190" stroke="#1b2333" stroke-width="2"/><line x1="50" y1="200" x2="50" y2="12" stroke="#1b2333" stroke-width="2"/>
    <text x="360" y="212" class="tb-fx" fill="#1b2333">Quantité</text><text x="8" y="26" class="tb-fx" fill="#1b2333">Prix</text>
    <path class="tb-trace" d="M70 30 L380 175" fill="none" stroke="#2563c9" stroke-width="3.5" stroke-linecap="round"/><text x="340" y="150" class="tb-fx" fill="#2563c9">Demande</text>
    <path class="tb-trace" d="M70 175 L380 30" fill="none" stroke="#d23a3a" stroke-width="3.5" stroke-linecap="round"/><text x="330" y="40" class="tb-fx" fill="#d23a3a">Offre</text>
    <line x1="225" y1="102" x2="225" y2="190" stroke="#2f9d50" stroke-width="2" stroke-dasharray="6 5"/><line x1="50" y1="102" x2="225" y2="102" stroke="#2f9d50" stroke-width="2" stroke-dasharray="6 5"/>
    <circle cx="225" cy="102" r="6" fill="#2f9d50"/><text x="214" y="212" class="tb-fx" fill="#2f9d50">Q*</text><text x="22" y="108" class="tb-fx" fill="#2f9d50">P*</text></svg>`,
  va: `<svg viewBox="0 0 420 150" role="img" aria-label="Barre de la valeur ajoutée de 300 000 euros partagée : 180 000 pour le travail, 20 000 pour l'État, 100 000 d'EBE pour le capital">
    <text x="10" y="24" class="tb-fx" fill="#14284b">VA = 300 000 €</text>
    <rect x="10" y="40" width="240" height="46" rx="6" fill="#dbe8ff" stroke="#2563c9" stroke-width="2.5"/><text x="130" y="70" text-anchor="middle" class="tb-fx" fill="#2563c9">Travail 180 k</text>
    <rect x="250" y="40" width="27" height="46" fill="#fde2e2" stroke="#d23a3a" stroke-width="2.5"/>
    <rect x="277" y="40" width="133" height="46" rx="6" fill="#e3f5e8" stroke="#2f9d50" stroke-width="2.5"/><text x="343" y="70" text-anchor="middle" class="tb-fx" fill="#2f9d50">EBE 100 k</text>
    <path d="M263 90 L263 112" stroke="#d23a3a" stroke-width="2"/><text x="215" y="134" class="tb-fx" fill="#d23a3a">État 20 k</text></svg>`,
};
const figure = (nom) => { const d = h('div', { class: 'tb-fig' }); d.innerHTML = FIGURES[nom]; return d; };

// Texte au feutre : couleurs et exposants, construit sans HTML brut.
function feutre(texte) {
  return segments(texte).map((s) => s.t === 'br' ? h('br')
    : s.t === 'texte' ? s.v
    : s.t === 'sup' ? h('sup', {}, s.v)
    : h('span', { class: `tb-${s.t}` }, s.v));
}

const icone = () => h('span', { class: 'tb-prof', 'aria-hidden': 'true' }, '🧑‍🏫');

function atoi(a) {
  const retour = h('span', { class: 'tb-retour', 'aria-live': 'polite' });
  const dire = (ok) => { retour.className = `tb-retour ${ok ? 'ok' : 'ko'}`; retour.textContent = ok ? 'Bravo, c\'est ça ! ✓' : `Pas tout à fait. Indice : ${a.aide}`; };
  if (a.choix) {
    const boutons = a.choix.map((c, k) => h('button', { type: 'button', 'data-c': k, onclick: (e) => {
      boutons.forEach((b) => b.classList.remove('bon', 'faux'));
      const ok = k === a.bon; e.currentTarget.classList.add(ok ? 'bon' : 'faux'); dire(ok);
    } }, c));
    return h('div', { class: 'tb-atoi tb-choix' }, boutons, retour);
  }
  const champ = h('input', { inputmode: 'decimal', 'aria-label': 'Ta réponse', placeholder: 'ta réponse' });
  const verifier = () => {
    if (lireNombre(champ.value) === null) { retour.className = 'tb-retour ko'; retour.textContent = 'Écris un nombre.'; return; }
    dire(reponseJuste(champ.value, a));
  };
  champ.addEventListener('keydown', (e) => { if (e.key === 'Enter') verifier(); });
  return h('div', { class: 'tb-atoi' }, champ, h('button', { type: 'button', class: 'bouton petit', onclick: verifier }, 'Vérifier'), retour);
}

// Lecteur de leçon au tableau. l = { titre, enonce, mode, etapes, resume?, quiz? }.
export function lecteur(l, { cle, retour, clavier = false } = {}) {
  let pos = 0;
  const [ic, nm] = MODES[l.mode] || MODES.notion;
  const etapes = l.etapes.map((s, i) => h('div', { class: 'tb-et', 'data-i': i, hidden: i > 0 },
    h('span', { class: 'tb-num' }, String(i + 1)),
    h('div', {},
      h('h3', {}, s.t),
      s.e ? h('div', { class: 'tb-ecr' }, h('span', { class: 'tb-ecrire' }, feutre(s.e))) : null,
      s.f && FIGURES[s.f] ? figure(s.f) : null,
      s.x ? h('p', { class: 'tb-expl' }, s.x) : null,
      s.p ? h('span', { class: 'tb-piege' }, `⚠ ${s.p}`) : null,
      s.atoi ? atoi(s.atoi) : null)));
  const points = l.etapes.map(() => h('i'));
  const prec = h('button', { type: 'button', class: 'bouton secondaire', onclick: () => aller(pos - 1) }, '◀ Précédente');
  const suiv = h('button', { type: 'button', class: 'bouton tb-go', onclick: () => (pos < etapes.length - 1 ? aller(pos + 1) : finir()) });
  const fin = h('section', { class: 'tb-fin', hidden: true });
  const annonce = h('p', { class: 'cache', 'aria-live': 'polite' });

  function aller(p) {
    pos = Math.max(0, Math.min(etapes.length - 1, p));
    annonce.textContent = `Étape ${pos + 1} sur ${etapes.length} : ${l.etapes[pos].t}`;
    etapes.forEach((e, i) => { e.hidden = i > pos; });
    points.forEach((d, i) => d.classList.toggle('on', i <= pos));
    prec.disabled = pos === 0;
    const dernier = pos === etapes.length - 1;
    suiv.textContent = dernier ? (l.quiz?.length ? 'Résumé et quiz ✓' : (l.resume?.length ? 'Résumé ✓' : 'Terminé ✓')) : 'Étape suivante ▶';
    suiv.disabled = dernier && !l.quiz?.length && !l.resume?.length;
    if (pos) etapes[pos].scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function finir() {
    if (!fin.hidden) { fin.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; } // déjà affiché : on garde les réponses du quiz
    const score = h('p', { class: 'tb-score', 'aria-live': 'polite' });
    let pts = 0, faits = 0;
    const questions = (l.quiz || []).map((q, i) => {
      const opts = h('div', { class: 'tb-opts' });
      const zone = h('div', { class: 'tb-q' }, h('p', {}, `${i + 1}. `, feutre(q.q)), opts);
      for (const [o, j] of melange(q.o.map((o, j) => [o, j]))) {
        opts.append(h('button', { type: 'button', 'data-j': j, onclick: (e) => {
          if (zone.dataset.fait) return;
          zone.dataset.fait = '1'; faits += 1;
          const ok = j === q.b; if (ok) pts += 1;
          e.currentTarget.classList.add(ok ? 'bon' : 'faux');
          if (!ok) opts.querySelector(`[data-j="${q.b}"]`).classList.add('bon');
          if (faits === l.quiz.length) {
            score.textContent = `Score : ${pts} / ${faits}${pts === faits ? ' — parfait ! 🎉' : ' — relis le résumé et retente !'}`;
            if (cle) ecrire(cle, meilleur(lire(cle), pts, faits));
          }
        } }, feutre(o)));
      }
      return zone;
    });
    fin.replaceChildren(...[
      l.resume?.length ? h('div', { class: 'carte' }, h('h2', {}, '📝 Résumé'), h('ul', {}, l.resume.map((r) => h('li', {}, feutre(r)))),
        h('div', { class: 'tb-suite' }, retour ? h('a', { class: 'bouton secondaire', href: retour }, '📚 Autres leçons') : null,
          h('button', { type: 'button', class: 'bouton secondaire', onclick: () => { fin.hidden = true; aller(0); racine.scrollIntoView({ behavior: 'smooth' }); } }, '🔁 Revoir la leçon'))) : null,
      questions.length ? h('div', { class: 'carte' }, h('h2', {}, '🎯 Mini-quiz'), questions, score) : null].filter(Boolean));
    fin.hidden = false;
    fin.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  const racine = h('div', { class: 'tb' },
    l.enonce ? h('div', { class: 'tb-demande' }, h('span', { class: `tb-mode tb-m-${l.mode || 'notion'}` }, `${ic} ${nm}`), h('span', {}, l.enonce)) : null,
    annonce,
    h('section', { class: 'tb-board' },
      h('h2', { class: 'tb-ttl' }, l.titre),
      h('div', { class: 'tb-etapes' }, etapes),
      h('div', { class: 'tb-feutres', 'aria-hidden': 'true' }, h('i', { style: 'background:#2563c9' }), h('i', { style: 'background:#d23a3a' }), h('i', { style: 'background:#2f9d50' }))),
    h('div', { class: 'tb-ctl' }, prec, h('div', { class: 'tb-dots', 'aria-hidden': 'true' }, points), suiv),
    fin);

  // Flèches du clavier : seulement sur la page d'une leçon (pas sur une séance), retirées au changement de page.
  if (clavier) {
    const fin2 = new AbortController();
    document.addEventListener('keydown', (e) => {
      if (!racine.isConnected) { fin2.abort(); return; }
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.target.isContentEditable) return;
      if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || !fin.hidden) return;
      if (e.key === 'ArrowRight' && !suiv.disabled) suiv.click();
      if (e.key === 'ArrowLeft' && !prec.disabled) prec.click();
    }, { signal: fin2.signal });
    addEventListener('hashchange', () => fin2.abort(), { once: true, signal: fin2.signal });
  }
  aller(0);
  return racine;
}

// Page #/tableau…
export async function tuteurTableau(ctx, ue, id) {
  const l = ue && id ? lecon(ue, id) : null;
  if (l) {
    return h('div', {},
      h('p', { class: 'muted' }, h('a', { href: '#/tableau' }, 'Tuteur tableau'), ' · ', h('a', { href: `#/tableau/${ue}` }, COURT[ue] || ue),
        ' · ', h('a', { href: `#/seance/${ue}/${l.chapitre}` }, `chapitre ${l.chapitre}`)),
      lecteur(l, { cle: CLE(ue, l.id), retour: `#/tableau/${ue}`, clavier: true }));
  }
  const toutes = await chargerUes();
  const ues = toutes.filter((u) => !ue || u.id === ue);
  const introuvable = (ue && !ues.length) || (id && !l);
  return h('div', {},
    introuvable ? h('div', { class: 'alerte' }, 'Cette leçon n\'existe pas (ou plus). Voici les leçons disponibles.') : null,
    h('header', { class: 'tb-tete' }, icone(),
      h('div', {}, h('h1', {}, 'Tuteur tableau'), h('p', { class: 'muted' }, 'Le prof écrit la leçon au tableau, étape par étape. À la fin : un résumé et un mini-quiz. Sur chaque séance, tu peux aussi demander au tuteur IA d\'expliquer une notion au tableau.'))),
    (ues.length ? ues : toutes).map((u) => {
      const ls = LECONS[u.id] || [];
      return h('section', { class: 'tb-mat', style: `--c:${couleur(u.id)}` },
        h('h2', {}, h('span', { class: 'pastille', style: `background:${couleur(u.id)}` }), ' ', u.titre),
        ls.length ? h('div', { class: 'tb-grille' }, ls.map((x) => {
          const [ic, nm] = MODES[x.mode] || MODES.notion;
          const best = lire(CLE(u.id, x.id));
          return h('a', { class: 'tb-carte', href: `#/tableau/${u.id}/${x.id}` },
            h('span', { class: `tb-mode tb-m-${x.mode}` }, `${ic} ${nm}`),
            h('b', {}, x.titre),
            h('span', { class: 'muted' }, `Chapitre ${x.chapitre} · ${x.etapes.length} étapes · quiz de ${x.quiz.length} questions${best ? ` · ton score : ${best.s}/${best.n}` : ''}`));
        })) : h('p', { class: 'muted' }, 'Pas encore de leçon écrite pour cette UE : utilise « Explique-moi au tableau » sur une séance.'));
    }));
}

// Lien affiché sur une séance quand des leçons existent pour ce chapitre.
export function invitationTableau(ue, chapitre) {
  const ls = leconsDuChapitre(ue, chapitre);
  if (!ls.length) return null;
  return h('div', { class: 'tb-invits' }, ls.map((l) => h('a', { class: 'tb-invit', href: `#/tableau/${ue}/${l.id}` }, icone(),
    h('span', {}, h('b', {}, `Au tableau : ${l.titre}`), h('small', { class: 'muted' }, 'Le prof t\'explique étape par étape, puis un mini-quiz')),
    h('span', { class: 'tb-fleche', 'aria-hidden': 'true' }, '→'))));
}

// Carte « Explique-moi au tableau » (tuteur IA) sur une séance.
export function tableauIA(auth, chapitre) {
  const notion = h('select', { id: 'notion-tableau' }, chapitre.fiche.notions.map((n) => h('option', { value: n.terme }, n.terme)));
  const zone = h('div', { 'aria-live': 'polite' });
  const bouton = h('button', { class: 'bouton', type: 'submit' }, '🧑‍🏫 Explique-moi au tableau');
  return h('form', { class: 'carte tb-ia', onsubmit: async (e) => {
    e.preventDefault();
    const n = chapitre.fiche.notions.find((x) => x.terme === notion.value) || { terme: notion.value };
    bouton.disabled = true;
    zone.replaceChildren(h('p', { class: 'muted' }, 'Le prof prend son feutre…'));
    const r = await appelerTuteur(auth.client, auth.session, demandeLibre({ ...chapitre }, consigneTableau(n)));
    bouton.disabled = false;
    if (r.erreur) { zone.replaceChildren(h('p', { class: 'alerte' }, r.erreur)); return; }
    const etapes = etapesDepuisTexte(r.data?.texte);
    if (!etapes.length) { zone.replaceChildren(h('p', { class: 'alerte' }, 'Le tuteur n\'a pas répondu, réessaie.')); return; }
    zone.replaceChildren(lecteur({ titre: n.terme, mode: 'notion', etapes, resume: n.definition ? [`Définition de ta fiche : ${n.definition}`] : [] }),
      h('p', { class: 'muted' }, 'Explication générée par l\'IA : elle peut se tromper. En cas de doute, ta fiche fait foi.'));
  } },
  h('h2', {}, '🧑‍🏫 Explique-moi au tableau'),
  h('p', { class: 'muted' }, 'Choisis une notion : le tuteur IA te l\'explique au tableau, étape par étape.'),
  h('label', { for: 'notion-tableau' }, 'Notion'), notion, bouton, zone);
}
