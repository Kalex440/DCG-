# Examens du samedi (roue de révision)

- La roue (`#/roue`) n'ouvre que le samedi. Elle contient les leçons prévues de lundi à samedi (ou travaillées cette semaine) **qui ont un examen**.
- Un examen = 70 questions, 90 min (chrono lancé au clic sur « Commencer »), barème +1 / +0,5 avec indice / −0,5 faux / 0 vide.
- Questions : `scripts/examens/<ue>_<id>.py` → liste `Q` de 70 tuples `(question, bonne réponse, [3 mauvaises], indice, explication)`.
- Générer les fichiers du site : `python3 scripts/construire_examens.py .` (écrit `data/<ue>/examen/<id>.json` et `data/examens.json`), puis `npm test`.
- Chapitres de la semaine : voir `chapitresDeLaSemaine` (js/tableau.js) ; à préparer avant chaque samedi.
