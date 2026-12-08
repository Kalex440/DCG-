# Site DCG de Kendji — conception

Date : 2026-12-08 · Statut : à valider par Kendji

## Pourquoi

Kendji prépare 4 UE du DCG (Économie UE 5, Droit fondamental UE 1, SIG UE 8, Comptabilité UE 9) avec l'objectif de les maîtriser avant le 15/02/2027. Aujourd'hui, des tâches planifiées Claude lui préparent chaque jour QCM, séances et bilans : cela consomme des tokens tous les jours. Le site doit faire ce travail seul. Claude ne sert plus qu'à faire évoluer le site et à écrire le contenu une fois.

## Objectifs

- Réviser l'UE 5 Économie (premier lot) sans aucun appel à Claude au quotidien.
- Suivre la progression (scores, chapitres vus) sur téléphone et PC, synchronisée.
- Accéder en un clic aux cours rangés dans son Google Drive.
- Structure prête pour ajouter ensuite les 3 autres UE.

## Non-objectifs

- Pas de génération de contenu par IA dans le site (pas d'API payante).
- Pas d'intégration Google Drive par API (simples liens, choix de Kendji).
- Pas de reprise automatique des données du Cockpit / Plan DCG existants dans Claude (on pourra importer les scores à la main plus tard).
- Pas de site trading dans ce projet (projet séparé, après).

## Anti-objectifs

- Recopier les cours payants (Les Geeks des Chiffres, Dunod…) : tout le contenu écrit est original ; les cours restent dans son Drive.
- Un site qui ne marche que sur un appareil, ou qui perd les progrès.
- Un contenu faux : chaque définition, auteur et chiffre doit être exact et vérifié.

## Contraintes

- Hébergement : GitHub Pages, compte Kalex440 (comme 14.03.1879 et 25.05.1976). Kendji crée un dépôt vide `dcg` (Claude ne peut pas créer de dépôt).
- Stockage des progrès : Supabase, offre gratuite. Kendji crée le compte et le projet ; Claude le guide et écrit le schéma SQL et les règles d'accès.
- Le dépôt est public : aucune clé secrète dans le code (seule la clé publique « anon » de Supabase, protégée par les règles d'accès).
- Téléphone d'abord (iPhone), puis PC. Français, tutoiement.

## Approches envisagées

1. Site statique + progrès dans le navigateur (localStorage) : zéro configuration, mais un seul appareil et perte possible.
2. **Site statique GitHub Pages + Supabase (retenue par Kendji)** : synchronisé, gratuit, une petite mise en place.
3. Tout garder dans Claude : ce qu'on cherche à quitter.

## Ce que fait le site

### Programme

UE 5 suivie dans l'ordre du programme officiel : 7 parties, 20 chapitres (1.1 à 7.3).

### Pages

- **Accueil** : chapitre du jour selon le plan (date du jour → chapitre prévu d'ici le 15/02), progression en % par UE, bouton « Commencer la séance », rappel du QCM de révision.
- **Séance (un chapitre)** : fiche de cours courte (notions clés, auteurs, définitions), QCM du chapitre (~15 questions), exercices progressifs avec corrigé dévoilable, bouton vers les fichiers Drive du chapitre, liens vers les annales officielles (pages publiques, pas de copie).
- **Révision** : QCM de ~20 questions tirées des chapitres déjà vus, avec priorité aux questions ratées (répétition espacée simple : une question ratée revient le lendemain, puis à 3 jours, puis à 7 jours).
- **Progression** : par chapitre, statut (À faire / En cours / Vu) et meilleur score ; courbe des scores.
- **Drive** : par UE, lien vers le dossier ; par chapitre, liens vers les fiches correspondantes du dossier « Economie ».

### Données

- Contenu : un fichier JSON par chapitre dans le dépôt (`data/ue5/1-1.json`…) : fiche, questions `{q, choix[4], bonne, explication}`, exercices `{enonce, corrige}`, liens Drive.
- Progrès (Supabase) : table `tentatives` (chapitre, question, juste/faux, date), table `chapitres` (statut, meilleur score), liées à l'utilisateur. Règles d'accès : chacun ne lit et n'écrit que ses lignes.
- Connexion : lien magique par e-mail (Supabase Auth), une seule fois par appareil.

### Coût en tokens

Écriture du contenu UE 5 en une fois (20 chapitres), puis 0 token au quotidien. Les autres UE suivront chacune dans une session dédiée.

## Décidé par Kendji

- Option 2 (GitHub Pages + Supabase).
- Commencer par l'UE Économie.
- Drive : liens vers ses dossiers et fichiers, pas d'intégration par API.

## Laissé au constructeur (choix de Claude)

- Site en HTML/CSS/JS sans framework ni étape de build (simple à maintenir, comme ses autres sites), bibliothèque Supabase chargée par CDN.
- Plan de révision : répartition des 20 chapitres de l'UE 5 sur les jours ouvrés jusqu'au 15/02, modifiable dans un fichier de config.
- Style visuel sobre, couleurs bleues qu'il apprécie.
- Nom du dépôt proposé : `dcg` → https://kalex440.github.io/dcg/
