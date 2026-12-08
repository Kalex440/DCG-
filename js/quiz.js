// Outils du QCM : mélange des choix et notation.

export function melanger(question, rng = Math.random) {
  const ordre = question.choix.map((_, i) => i);
  for (let i = ordre.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [ordre[i], ordre[j]] = [ordre[j], ordre[i]];
  }
  return {
    ...question,
    choix: ordre.map((i) => question.choix[i]),
    bonne: ordre.indexOf(question.bonne),
  };
}

export function noter(reponses) {
  const juste = reponses.filter(Boolean).length;
  const total = reponses.length;
  return { juste, total, pourcent: total ? Math.round((juste / total) * 100) : 0 };
}
