// Méthodes de travail : fiches, boîte GTD et minuteur Pomodoro (fonctions pures, testées).

export const METHODES = [
  { id: 'gtd', famille: 'organisation', nom: 'GTD (Getting Things Done)', icone: '📥',
    but: 'Vider ta tête : tout ce que tu dois faire est noté et trié, rien ne traîne dans ta mémoire.',
    etapes: ['Note tout ce qui te passe par la tête dans la boîte de réception.', 'Trie chaque note : moins de 2 minutes → fais-le tout de suite ; sinon planifie-le, garde-le pour « un jour » ou jette-le.', 'Fais une revue chaque dimanche : vide la boîte et regarde ta semaine.'],
    quand: 'Quand tu te sens débordé entre le lycée, la licence et le DCG.',
    exemple: '« Imprimer le sujet d\'annale UE 9 » → planifié samedi ; « Relire le cours sur les contrats » → mardi.',
    outil: 'boite' },
  { id: 'pomodoro', famille: 'organisation', nom: 'Pomodoro', icone: '🍅',
    but: 'Travailler concentré par blocs courts, sans t\'épuiser.',
    etapes: ['Choisis une seule tâche.', '25 minutes de travail sans téléphone, puis 5 minutes de pause.', 'Après 4 blocs, fais une vraie pause de 15 à 30 minutes.'],
    quand: 'Pour démarrer quand tu procrastines, ou pour tenir tes 2 heures du soir.',
    exemple: '2 h de DCG = 4 pomodoros : 2 sur le chapitre du jour, 1 sur le QCM, 1 sur tes erreurs.',
    outil: 'minuteur' },
  { id: 'eisenhower', famille: 'organisation', nom: 'Matrice d\'Eisenhower', icone: '🧭',
    but: 'Savoir quoi faire en premier.',
    etapes: ['Urgent et important : fais-le maintenant.', 'Important mais pas urgent : planifie-le (c\'est là que se joue le DCG).', 'Urgent mais pas important : expédie-le vite. Ni l\'un ni l\'autre : laisse tomber.'],
    quand: 'Le dimanche, pour préparer la semaine.',
    exemple: 'Réviser l\'UE 1 en retard = important et urgent ; ranger tes PDF = ni l\'un ni l\'autre.' },
  { id: 'time-blocking', famille: 'organisation', nom: 'Time-blocking', icone: '🗓️',
    but: 'Donner un créneau fixe à chaque matière, comme un rendez-vous.',
    etapes: ['Repère tes créneaux libres de la semaine.', 'Bloque une matière précise par créneau.', 'Protège ces créneaux comme un cours obligatoire.'],
    quand: 'Quand ton emploi du temps change d\'une semaine A à une semaine B.',
    exemple: 'Lundi et jeudi 19 h-21 h : binôme du jour ; samedi matin : roue et examen blanc.' },
  { id: 'feynman', famille: 'memoriser', nom: 'Méthode Feynman', icone: '🧒',
    but: 'Vérifier que tu as vraiment compris, pas seulement retenu.',
    etapes: ['Explique la notion avec des mots simples, comme à un élève de 12 ans.', 'Repère les endroits où tu bloques ou utilises du jargon.', 'Retourne au cours, puis réexplique plus simplement.'],
    quand: 'Après avoir lu un chapitre, avant le QCM.',
    exemple: 'Expliquer « le principe de partie double » sans dire « débit » ni « crédit ».',
    lien: { texte: 'Le tuteur IA (le panda en bas à droite) a un mode Feynman' } },
  { id: 'rappel-actif', famille: 'memoriser', nom: 'Rappel actif', icone: '🎯',
    but: 'Mémoriser en allant chercher l\'information dans ta tête, au lieu de relire.',
    etapes: ['Ferme le cours.', 'Écris ou dis tout ce dont tu te souviens, ou réponds à des questions.', 'Compare avec le cours et note ce qui manquait.'],
    quand: 'À chaque séance : c\'est la méthode la plus efficace pour un examen.',
    exemple: 'Faire le QCM du chapitre avant de relire la fiche.',
    lien: { href: '#/', texte: 'Tes QCM du jour' } },
  { id: 'espacee', famille: 'memoriser', nom: 'Répétition espacée', icone: '🔁',
    but: 'Revoir juste avant d\'oublier, pour retenir sur le long terme.',
    etapes: ['Revois une notion le lendemain.', 'Puis 3 jours après, puis une semaine après.', 'Revois plus souvent ce que tu rates.'],
    quand: 'Tous les jours, 10 à 15 minutes.',
    exemple: 'Une question ratée en UE 5 revient à J+1, J+3 puis J+7.',
    lien: { href: '#/revision', texte: 'Mes erreurs fait ça pour toi' } },
  { id: 'carte-mentale', famille: 'memoriser', nom: 'Carte mentale', icone: '🕸️',
    but: 'Voir la structure d\'un chapitre d\'un coup d\'œil.',
    etapes: ['Mets le titre du chapitre au centre.', 'Ajoute les grandes parties en branches, puis les notions clés.', 'Utilise des mots-clés et des couleurs, pas des phrases.'],
    quand: 'En fin de chapitre ou la veille d\'un examen blanc.',
    exemple: 'UE 8, chapitre 1 : SI au centre, branches « acteurs », « données », « processus ».' },
  { id: 'interleaving', famille: 'memoriser', nom: 'Interleaving (alterner)', icone: '🔀',
    but: 'Mieux distinguer les notions en mélangeant les matières.',
    etapes: ['Ne fais pas 3 heures d\'une seule UE.', 'Alterne 2 UE dans la même soirée.', 'Mélange les questions de plusieurs chapitres en révision.'],
    quand: 'Pour tes séances quotidiennes et tes révisions du samedi.',
    exemple: 'Ton binôme du jour (une UE de calcul + une UE de cours) applique déjà ce principe.' },
];

// --- Boîte GTD : [{ id, texte, etat: 'boite' | 'planifie' | 'unjour' | 'fait', date? }]

export function ajouterNote(liste, texte, id) {
  const t = texte.trim();
  return t ? [...liste, { id, texte: t, etat: 'boite' }] : liste;
}

export function trier(liste, id, etat, date = null) {
  return etat === 'supprime'
    ? liste.filter((x) => x.id !== id)
    : liste.map((x) => (x.id === id ? { ...x, etat, date: etat === 'planifie' ? date : x.date ?? null, ...(etat === 'fait' ? { faitLe: date } : {}) } : x));
}

export function sections(liste, jour) {
  const planifies = liste.filter((x) => x.etat === 'planifie').sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  return {
    boite: liste.filter((x) => x.etat === 'boite'),
    aujourdhui: planifies.filter((x) => x.date && x.date <= jour),
    aVenir: planifies.filter((x) => !x.date || x.date > jour),
    unJour: liste.filter((x) => x.etat === 'unjour'),
    faits: liste.filter((x) => x.etat === 'fait'),
  };
}

// --- Pomodoro

export const DUREES = { '25/5': { travail: 25, pause: 5 }, '50/10': { travail: 50, pause: 10 } };

export const mmss = (secondes) => {
  const s = Math.max(0, Math.ceil(secondes));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};
