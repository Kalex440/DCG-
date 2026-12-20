# Tuteur IA : « Explique-moi » et mode Feynman

Spécification pour une nouvelle conversation Claude. Site : https://kalex440.github.io/DCG-/ — dépôt `Kalex440/DCG-`, branche `main`. Lire aussi `docs/ajouter-une-ue.md` (structure du site, tests, `scripts/version.sh`).

## Objectif

Ajouter deux aides IA aux séances, sans exposer de clé secrète :

1. **« Explique-moi »** : sous chaque question de QCM ratée, un bouton demande à l'IA une explication différente de celle de la fiche (pourquoi la bonne réponse est juste, pourquoi la réponse choisie est fausse, un exemple concret).
2. **Mode Feynman** : dans chaque séance, une carte « Explique avec tes mots » : Kendji choisit une notion de la fiche, écrit son explication, et l'IA répond avec : ce qui est juste, ce qui manque, ce qui est faux, une note sur 5 et une version corrigée courte.

Réponses en français, tutoiement, niveau DCG, courtes (moins de 200 mots), sans inventer d'articles de loi ni de chiffres. L'IA s'appuie sur le contenu du chapitre (fiche + question) envoyé avec la demande.

## Architecture

Site (navigateur) → **Supabase Edge Function `tuteur`** (garde la clé API secrète) → **API Google Gemini, offre gratuite** (modèle `gemini-flash-latest`, modifiable par le secret `GEMINI_MODELE`). Choix de Kendji le 08/12 : gratuit plutôt que l'API Claude payante. Sur l'offre gratuite, Google peut utiliser les contenus envoyés pour entraîner ses modèles : ne rien envoyer de personnel.

- La clé API n'apparaît jamais dans le dépôt : elle est stockée comme secret Supabase (`GEMINI_API_KEY`).
- La fonction n'accepte que les utilisateurs connectés à Supabase (JWT vérifié). Le compte Supabase `kalex420@kalex440.github.io` doit exister avec le même mot de passe que l'écran de connexion du site (voir `js/auth.js` : la connexion Supabase est tentée automatiquement).
- Si l'utilisateur n'a pas de session Supabase, les boutons IA affichent : « Connecte la synchronisation pour utiliser le tuteur IA ».

## Fonction `supabase/functions/tuteur/index.ts`

- Entrée JSON : `{ mode: "explique" | "feynman", chapitre: { ue, id, titre, fiche }, question?: { q, choix, bonne, choisie, explication }, notion?: string, texte?: string }`.
- Vérifier : utilisateur authentifié ; `mode` valide ; `texte` ≤ 2 000 caractères ; refuser sinon (400/401).
- Limite d'usage : au plus 30 appels par jour et par utilisateur (table `usage_ia(user_id, jour, nb)` avec RLS ; incrément dans la fonction ; 429 au-delà).
- Appel à l'API Gemini `generateContent` (`maxOutputTokens` 2048, JSON imposé en mode Feynman), avec un prompt système qui fixe le rôle (tuteur DCG), la langue, la longueur, et l'interdiction d'inventer des références. Pour le mode Feynman, demander une sortie JSON `{ juste: string[], manque: string[], faux: string[], note: 0-5, correction: string }`.
- Renvoyer `{ texte }` (explique) ou l'objet JSON (feynman). En cas d'erreur de l'API : message clair, jamais la clé ni la réponse brute.
- CORS : autoriser uniquement `https://kalex440.github.io`.

## Interface

- `js/ia.js` : `demanderExplication(...)` et `evaluerFeynman(...)` via `client.functions.invoke('tuteur', { body })`.
- `js/vues/quiz.js` : après une mauvaise réponse, bouton « Explique-moi » → zone de réponse avec chargement, puis texte ; une seule demande par question.
- `js/vues/seance.js` : carte « Mode Feynman » après la fiche : liste déroulante des notions de la fiche, zone de texte, bouton « Évaluer mon explication », affichage juste / manque / faux / note / correction.
- Ne rien afficher de cassé si l'IA est indisponible (message simple).

## Tests

- Unitaires (`node --test`) : construction de la requête, validation des entrées, lecture de la réponse Feynman (JSON valide, invalide).
- e2e (`tests/e2e.mjs`) : intercepter l'appel à la fonction et renvoyer une réponse factice ; vérifier le bouton « Explique-moi » après une erreur, l'affichage du résultat Feynman, et le message quand il n'y a pas de session.
- Lancer `sh scripts/version.sh` avant de publier.

## À faire par Kendji (guidé pas à pas)

1. Sur aistudio.google.com (compte Google), « Get API key » › « Create API key » : gratuit, sans carte bancaire.
2. Dans Supabase : créer l'utilisateur `kalex420@kalex440.github.io` (Auto Confirm) avec le même mot de passe que le site.
3. Dans Supabase : ajouter le secret `GEMINI_API_KEY` (Edge Functions › Secrets), puis déployer la fonction `tuteur` (éditeur en ligne de Supabase, en collant le code fourni) et exécuter le SQL de la table `usage_ia`.
4. Se déconnecter puis se reconnecter sur le site pour ouvrir la session Supabase, et tester les deux boutons.

## Panda tuteur (question libre)

Le panda en bas à droite envoie des demandes en mode `libre` (question ≤ 2000 caractères, avec le chapitre en cours sur une page de séance).
Après toute modification de `supabase/functions/tuteur/index.ts`, redéploie la fonction dans Supabase (Edge Functions → tuteur → coller le nouveau code → Deploy).

## Passage à Mistral (20/12/2026)

La fonction `tuteur` appelle désormais l'API **Mistral** (modèle `mistral-small-latest`, modifiable par le secret `MISTRAL_MODELE`), payante à l'usage : quelques euros par an pour un seul utilisateur, crédit prépayé avec limite de dépense dans la console Mistral.
- Secret Supabase : `MISTRAL_API_KEY`. S'il est absent, la fonction se rabat sur Gemini (`GEMINI_API_KEY`).
- Délai maximal de 25 s par appel : au-delà, le site affiche une erreur au lieu de rester sur « Je réfléchis… ».
