# Ajouter une UE au site DCG

Mode d'emploi pour une nouvelle conversation Claude. Site : https://kalex440.github.io/DCG-/ — dépôt `Kalex440/DCG-`, branche `main` (GitHub Pages publie `main` à la racine).

## Ce qu'on attend

Une UE complète, au même niveau que l'UE 5 (`data/ue5/`) : un fichier JSON par chapitre du programme officiel, dans l'ordre du programme, plus un chapitre `0-0` « Méthode de l'épreuve et ressources ».

Chaque chapitre contient :
- une fiche : `notions` (terme + définition), `auteurs` (liste, peut être vide en compta/SIG), `aRetenir`, `savoirFaire` (ce qu'il faut savoir faire, 3 ou 4 phrases à l'infinitif) ;
- au moins 15 questions de QCM `{ q, choix[4], bonne (0-3), explication }` ;
- au moins 3 exercices progressifs `{ enonce, corrige }` (en compta et SIG : exercices chiffrés, écritures, calculs) ;
- `annales` : liens vers des pages officielles publiques (rapports du jury sur siec.education.fr).

Règles :
- **Contenu 100 % original.** Ne jamais recopier les cours de Kendji (Les Geeks des Chiffres) ni un manuel. Ses cours restent dans son Drive, le site y renvoie par des liens.
- **Exactitude.** Vérifier chaque définition, article de loi, auteur, date, compte du PCG et chaque calcul (refaire les calculs avec un script). Le droit et les normes comptables changent : vérifier en ligne ce qui est daté.
- Français, tutoiement, phrases simples.

## Programme

Programme officiel du DCG (annexe 1) : https://www.enseignementsup-recherche.gouv.fr/sites/default/files/annexe-1-programme-des-unit-s-d-enseignement-du-dipl-me-de-comptabilit-et-de-gestion-dcg--37751.pdf
Vérifier s'il existe une mise à jour pour la session 2027 (réforme), et utiliser la version en vigueur.

## Fichiers à créer

1. `data/<ue>/index.json`, sur le modèle de `data/ue5/index.json` :
   `{ ue, titre, drive: <lien du dossier Drive de l'UE>, dcg: <lien du dossier DCG>, chapitres: [{ id: "1-1", partie: 1, titre, drive: [{ titre, url }] }] }`.
   Ids des chapitres : `partie-numéro` (`1-1`, `1-2`…), comme dans le programme.
2. `data/<ue>/<id>.json` pour chaque chapitre (même format que `data/ue5/1-1.json`).
3. Ajouter l'UE dans `data/ues.json`, dans l'ordre : Économie (ue5), Droit (ue1), SIG (ue8), Compta (ue9).

Identifiants : `ue1` Fondamentaux du droit, `ue8` Systèmes d'information de gestion, `ue9` Comptabilité. Ne pas toucher aux fichiers de `ue5`.

## Liens Drive

Dossier DCG : https://drive.google.com/drive/folders/1ItL19bvq9yClqHwbMm4q8msY2E2OwCxp
- Droit fondamental : https://drive.google.com/drive/folders/1eUy6FP2ucUm18vm6ooBs_BIo0YcQxkfX
- SIG : https://drive.google.com/drive/folders/1qK4PE8CMV9vBHjz5UsP6Cl20_zEEu0aI
- Comptabilité : https://drive.google.com/drive/folders/1xujeZOd_ZYQy0bZywusXtVLNrn1VFrtB

Avec le connecteur Google Drive, lister les fichiers du dossier de l'UE (`parentId = '<id du dossier>'`) et relier chaque fichier au chapitre correspondant (les noms suivent la numérotation « Step N Partie M »). Un chapitre sans fichier garde `drive: []`. Attention : certains fichiers de compta ont été rangés par erreur dans le dossier Économie.

## Vérifier puis publier

```bash
npm test            # tests unitaires
npm run valider     # format de tous les chapitres : doit afficher 0 erreur(s)
PLAYWRIGHT_PATH=<chemin de playwright> node --test tests/e2e.mjs
```

Avant de publier une modification du code JS, lance `sh scripts/version.sh` (force le rechargement chez l'utilisateur). Un commit par partie du programme (`content: UE1 partie 2`), puis `git push origin main`. Le site se met à jour en une à deux minutes.

## Fonctionnement utile à connaître

- Le site affiche un « chapitre du jour » par UE, réparti du 09/12/2026 au 15/02/2027 (lundi → samedi), d'après `js/plan.js` et `js/config.js`.
- Les progrès sont stockés par clé de chapitre : `1-1` pour l'UE 5, `ue1/1-1` pour les autres (`js/cles.js`).
- Supabase (projet DCG) synchronise les progrès ; rien à changer côté base pour ajouter une UE.
