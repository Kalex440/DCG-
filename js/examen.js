// Examen du samedi : 70 questions, 90 minutes, points négatifs (fonctions pures, testées).
export const DUREE_MIN = 90;
export const BAREME = { juste: 1, justeIndice: 0.5, fausse: -0.5, vide: 0 };

// reponses : { index: choix } ; indices : Set des questions dont l'indice a été affiché.
export function noterExamen(questions, reponses, indices = new Set()) {
  let justes = 0, avecIndice = 0, fausses = 0, vides = 0, points = 0;
  questions.forEach((q, i) => {
    const r = reponses[i];
    if (r === undefined || r === null) { vides += 1; points += BAREME.vide; return; }
    if (r === q.bonne) {
      if (indices.has(i)) { avecIndice += 1; points += BAREME.justeIndice; } else { justes += 1; points += BAREME.juste; }
    } else { fausses += 1; points += BAREME.fausse; }
  });
  const sur20 = Math.round((Math.max(0, points) / questions.length) * 200) / 10;
  return { justes, avecIndice, fausses, vides, points, max: questions.length, sur20 };
}

// Temps restant en secondes (jamais négatif).
export function tempsRestant(debutMs, maintenantMs, dureeMin = DUREE_MIN) {
  return Math.max(0, Math.round((debutMs + dureeMin * 60000 - maintenantMs) / 1000));
}

export const chrono = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

export const estSamedi = (jour) => new Date(jour + 'T12:00:00Z').getUTCDay() === 6;

export function joursAvantSamedi(jour) {
  const j = new Date(jour + 'T12:00:00Z').getUTCDay();
  return (6 - j + 7) % 7;
}
