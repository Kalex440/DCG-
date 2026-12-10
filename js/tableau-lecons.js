// Tuteur tableau : leçons écrites à l'avance, rangées par UE.
// Pour ajouter une leçon : copier un bloc { id, chapitre, mode, ... } dans la bonne UE et le modifier.
// chapitre = identifiant du chapitre lié (ex. '4-1') : la leçon apparaît aussi sur cette séance.
// Modes : 'exo' (exercice), 'notion', 'revision'.
// Texte écrit au tableau (champ e) : {b:texte} bleu, {r:texte} rouge, {v:texte} vert, ^texte^ exposant, \n retour à la ligne.
// « À toi » (atoi) : { rep, tol, aide } réponse en nombre, ou { choix: [...], bon, aide } réponse à choisir.
// Figures (f) : nom d'une figure de js/vues/tuteur.js (FIGURES).
export const LECONS = {
  ue5: [
    { id: 'valeur-ajoutee', chapitre: '1-1', mode: 'exo', titre: 'Calculer et répartir la valeur ajoutée',
      enonce: 'Une entreprise réalise 500 000 € de chiffre d\'affaires (sa production, sans variation de stocks) et consomme 200 000 € de biens et services (consommations intermédiaires). Elle verse 180 000 € de salaires et cotisations et 20 000 € d\'impôts sur la production.',
      etapes: [
        { t: 'Ce que l\'entreprise crée vraiment', e: 'Valeur ajoutée = production − {b:consommations intermédiaires}', x: 'Le chiffre d\'affaires contient la valeur créée par les fournisseurs. Pour mesurer la richesse créée par l\'entreprise elle-même, on retire ce qu\'elle a acheté et transformé.' },
        { t: 'Le calcul', e: 'VA = 500 000 − 200 000\nVA = {v:300 000 €}', x: 'C\'est cette valeur ajoutée qui sera partagée entre les facteurs de production.', p: 'Piège : prendre le CA pour la richesse créée' },
        { t: 'Qui reçoit quoi ? (répartition primaire)', f: 'va', e: '{b:Travail} : salaires + cotisations\n{r:État} : impôts sur la production\n{v:Capital} : excédent brut d\'exploitation (EBE)', x: 'L\'EBE est ce qui reste à l\'entreprise après avoir payé le travail et l\'État : il sert à investir, rembourser, rémunérer les actionnaires.' },
        { t: 'À toi : l\'EBE', e: 'EBE = VA − salaires et cotisations − impôts sur la production\nEBE = 300 000 − 180 000 − 20 000 = ?', x: 'Calcule l\'EBE en euros.', atoi: { rep: 100000, tol: 0, aide: '300 000 − 180 000 = 120 000, puis − 20 000.' } },
        { t: 'Lire le résultat', e: 'Part du travail = 180 000 / 300 000 = {b:60 %}\nPart de l\'EBE = 100 000 / 300 000 ≈ {v:33 %}', x: 'À l\'examen, on commente ce partage : une part salariale élevée laisse moins de marge pour investir.' },
      ],
      resume: ['VA = production (ou CA) − consommations intermédiaires.', 'La VA se partage entre travail (salaires, cotisations), État (impôts sur la production) et capital (EBE).', 'La somme des valeurs ajoutées forme l\'essentiel du PIB.'],
      quiz: [
        { q: 'Les consommations intermédiaires sont…', o: ['les biens et services transformés ou détruits pendant la production', 'les machines achetées pour plusieurs années', 'les salaires versés'], b: 0 },
        { q: 'L\'EBE revient…', o: ['au capital (l\'entreprise et ses apporteurs de fonds)', 'aux salariés', 'à l\'État'], b: 0 },
        { q: 'CA 80 000 €, consommations intermédiaires 30 000 € : la VA vaut…', o: ['50 000 €', '110 000 €', '80 000 €'], b: 0 },
      ] },
    { id: 'equilibre-marche', chapitre: '2-1', mode: 'notion', titre: 'Le prix d\'équilibre sur un marché',
      enonce: 'Demande : Qd = 100 − 2P. Offre : Qo = 20 + 2P. Trouver le prix et la quantité d\'équilibre.',
      etapes: [
        { t: 'Deux courbes qui se croisent', f: 'offreDemande', x: 'La quantité demandée baisse quand le prix monte, la quantité offerte augmente quand le prix monte. Le point où elles se croisent est l\'équilibre.' },
        { t: 'La condition d\'équilibre', e: 'À l\'équilibre : {b:Qd = Qo}\n100 − 2P = 20 + 2P', x: 'Au prix d\'équilibre, tout ce qui est offert trouve un acheteur : ni pénurie, ni surplus.' },
        { t: 'À toi : le prix d\'équilibre', e: '100 − 20 = 2P + 2P\n80 = 4P   →   P* = ?', x: 'Calcule P* (en euros).', atoi: { rep: 20, tol: 0, aide: '80 / 4 = 20.' } },
        { t: 'La quantité échangée', e: 'Q* = 100 − 2 × 20 = {v:60}\nVérification : 20 + 2 × 20 = {v:60} ✓', x: 'On vérifie toujours avec les deux équations : elles doivent donner la même quantité.' },
        { t: 'Et si la demande augmente ?', e: 'La courbe de demande se déplace {b:vers la droite}', x: 'Que devient le prix d\'équilibre ?', atoi: { choix: ['Il augmente', 'Il baisse', 'Il ne change pas'], bon: 0, aide: 'Plus d\'acheteurs pour la même offre : la rareté fait monter le prix.' } },
      ],
      resume: ['Équilibre : quantité demandée = quantité offerte.', 'On résout Qd = Qo pour trouver P*, puis on remplace pour trouver Q*.', 'Une hausse de la demande fait monter le prix et la quantité d\'équilibre.'],
      quiz: [
        { q: 'Si le prix est au-dessus du prix d\'équilibre, il y a…', o: ['un excédent d\'offre', 'une pénurie', 'l\'équilibre'], b: 0 },
        { q: 'Qd = 60 − P et Qo = 2P : le prix d\'équilibre est…', o: ['20', '30', '60'], b: 0 },
        { q: 'En concurrence pure et parfaite, les agents sont…', o: ['preneurs de prix', 'faiseurs de prix', 'en monopole'], b: 0 },
      ] },
    { id: 'taux-croissance', chapitre: '4-1', mode: 'exo', titre: 'Croissance en valeur et en volume',
      enonce: 'Le PIB en valeur passe de 2 400 à 2 460 milliards d\'euros. Les prix ont augmenté de 1,5 %. Quelle est la croissance réelle ?',
      etapes: [
        { t: 'La formule du taux de variation', e: 'Taux = ({b:arrivée} − {b:départ}) / {b:départ} × 100', x: 'On divise toujours par la valeur de départ.', p: 'Piège : diviser par la valeur d\'arrivée' },
        { t: 'À toi : la croissance en valeur', e: '(2 460 − 2 400) / 2 400 × 100 = ? %', x: 'Calcule le taux de croissance du PIB en valeur (en %).', atoi: { rep: 2.5, tol: 0.01, aide: '60 / 2 400 = 0,025, soit 2,5 %.' } },
        { t: 'Retirer l\'effet des prix', e: 'Croissance en volume ≈ croissance en valeur − hausse des prix\n≈ 2,5 − 1,5 = {v:1 %}', x: 'Le PIB en valeur augmente aussi quand seuls les prix montent (on corrige avec l\'indice des prix du PIB, le « déflateur »). La croissance économique se mesure en volume.' },
        { t: 'Le calcul exact (pour aller plus loin)', e: '(1,025 / 1,015 − 1) × 100 ≈ {v:0,99 %}', x: 'L\'approximation par la soustraction est très proche quand les taux sont faibles.' },
      ],
      resume: ['Taux de variation = (arrivée − départ) / départ × 100.', 'PIB en valeur : prix courants ; PIB en volume : corrigé de l\'inflation.', 'Croissance en volume ≈ croissance en valeur − inflation.'],
      quiz: [
        { q: 'La croissance économique se mesure par le PIB…', o: ['en volume', 'en valeur', 'par habitant uniquement'], b: 0 },
        { q: 'PIB en valeur +4 %, inflation +3 % : croissance en volume ≈', o: ['+1 %', '+7 %', '+4 %'], b: 0 },
        { q: 'Un PIB qui passe de 200 à 210 augmente de…', o: ['5 %', '10 %', '4,8 %'], b: 0 },
      ] },
  ],
  ue9: [
    { id: 'facture-tva', chapitre: '3-1', mode: 'exo', titre: 'Enregistrer une facture de vente avec remise et TVA',
      enonce: 'Vente de marchandises : 2 000 € HT, remise de 10 % sur facture, TVA à 20 %. Le client paiera plus tard.',
      etapes: [
        { t: 'D\'abord la remise', e: 'Net commercial = 2 000 − 10 % × 2 000\n= {v:1 800 € HT}', x: 'Une remise sur facture n\'est pas enregistrée à part : on comptabilise directement le montant net.' },
        { t: 'Puis la TVA, sur le net', e: 'TVA = 1 800 × 20 % = {b:360 €}', x: 'La TVA se calcule après les réductions commerciales.', p: 'Piège : calculer la TVA sur 2 000 €' },
        { t: 'À toi : le montant TTC', e: 'TTC = 1 800 + 360 = ?', x: 'C\'est la somme que le client doit payer.', atoi: { rep: 2160, tol: 0, aide: '1 800 + 360 = 2 160 €.' } },
        { t: 'L\'écriture au journal', e: '{b:411 Clients}                  débit  2 160\n   {v:707 Ventes de marchandises}  crédit 1 800\n   {v:44571 TVA collectée}         crédit   360', x: 'Débit total = crédit total : 2 160 = 1 800 + 360. Le client doit le TTC ; la vente est en HT ; la TVA est une dette envers l\'État.' },
      ],
      resume: ['Remise sur facture : on enregistre le net commercial.', 'La TVA se calcule sur le montant net, après les réductions.', 'Vente : débit 411 (TTC), crédit 707 (HT) et 44571 (TVA collectée).'],
      quiz: [
        { q: 'La TVA collectée sur une vente va au compte…', o: ['44571', '44566', '411'], b: 0 },
        { q: 'Une vente de 1 000 € HT avec TVA à 20 % donne un TTC de…', o: ['1 200 €', '1 020 €', '800 €'], b: 0 },
        { q: 'Une remise accordée hors facture (avoir) s\'enregistre au compte…', o: ['709', '609', '665'], b: 0 },
      ] },
    { id: 'amortissement-lineaire', chapitre: '4-1', mode: 'exo', titre: 'Amortissement linéaire avec prorata temporis',
      enonce: 'Machine achetée 30 000 € HT, mise en service le 1er avril N, durée d\'utilisation 5 ans. Clôture le 31 décembre.',
      etapes: [
        { t: 'L\'annuité pleine', e: 'Annuité = base / durée\n= 30 000 / 5 = {b:6 000 €}', x: 'En linéaire, chaque année complète supporte la même charge.' },
        { t: 'Combien de temps en N ?', e: 'Du 1er avril au 31 décembre : {b:9 mois}\nsoit 270 jours sur 360', x: 'La première année, on amortit seulement à partir de la mise en service (année de 360 jours).', p: 'Piège : partir de la date de commande' },
        { t: 'À toi : la dotation de N', e: 'Dotation N = 6 000 × 270 / 360 = ?', x: 'Calcule la dotation de la première année (en euros).', atoi: { rep: 4500, tol: 0, aide: '6 000 × 0,75 = 4 500 €.' } },
        { t: 'L\'écriture d\'inventaire', e: '{b:6811 Dotations aux amortissements}   débit  4 500\n   {v:2815 Amortissements du matériel}   crédit 4 500', x: 'La dotation est une charge ; l\'amortissement cumulé vient en diminution de l\'actif.' },
        { t: 'La valeur nette comptable', e: 'VNC fin N = 30 000 − 4 500 = {v:25 500 €}', x: 'La dernière annuité (en N+5) sera elle aussi réduite : 6 000 − 4 500 = 1 500 €.' },
      ],
      resume: ['Annuité linéaire = base amortissable / durée d\'utilisation.', 'Première année : prorata temporis à partir de la mise en service (360 jours).', 'Écriture : débit 6811, crédit 28x ; VNC = valeur d\'origine − amortissements cumulés.'],
      quiz: [
        { q: 'Base 12 000 €, durée 4 ans, mise en service le 1er juillet : dotation de la 1re année…', o: ['1 500 €', '3 000 €', '6 000 €'], b: 0 },
        { q: 'Le compte de dotation aux amortissements des immobilisations corporelles est…', o: ['6811', '7811', '2815'], b: 0 },
        { q: 'La VNC est égale à…', o: ['valeur d\'origine − amortissements cumulés', 'valeur d\'origine + dotation', 'prix de vente du bien'], b: 0 },
      ] },
  ],
  ue1: [
    { id: 'validite-contrat', chapitre: '3-1', mode: 'notion', titre: 'Les conditions de validité d\'un contrat',
      enonce: 'Un client te demande si le contrat qu\'il a signé peut être annulé. Par quoi commencer ?',
      etapes: [
        { t: 'La règle (art. 1128 C. civ.)', e: '1. {b:Consentement} des parties\n2. {b:Capacité} de contracter\n3. {b:Contenu} licite et certain', x: 'Ces trois conditions sont nécessaires : s\'il en manque une, le contrat peut être annulé.' },
        { t: 'Un consentement libre et éclairé', e: 'Vices du consentement :\n{r:erreur} · {r:dol} · {r:violence}', x: 'La violence couvre aussi l\'abus d\'un état de dépendance. Le dol, ce sont des manœuvres ou un mensonge pour tromper l\'autre partie.' },
        { t: 'La sanction : la nullité', e: '{b:Relative} : protège une partie → elle seule peut agir\n{b:Absolue} : protège l\'intérêt général → toute personne intéressée', x: 'Un contrat annulé est censé n\'avoir jamais existé : chacun restitue ce qu\'il a reçu.' },
        { t: 'À toi : un cas pratique', e: 'Un mineur non émancipé achète seul une moto.', x: 'Quelle condition de validité pose problème ?', atoi: { choix: ['La capacité de contracter', 'Le contenu licite', 'L\'effet relatif du contrat'], bon: 0, aide: 'Le mineur non émancipé est en principe incapable de conclure seul les actes importants.' } },
        { t: 'La méthode au DCG', e: 'Faits → {b:problème juridique} → {b:règle} → {v:application} → conclusion', x: 'Cite toujours l\'article et applique-le aux faits précis du cas : c\'est là que se gagnent les points.' },
      ],
      resume: ['Art. 1128 : consentement, capacité, contenu licite et certain.', 'Vices du consentement : erreur, dol, violence.', 'Nullité relative (protège une partie) ou absolue (intérêt général) ; restitutions.'],
      quiz: [
        { q: 'Le dol est…', o: ['une manœuvre ou un mensonge pour tromper l\'autre partie', 'une simple erreur sur la valeur', 'une contrainte physique uniquement'], b: 0 },
        { q: 'Qui peut invoquer une nullité relative ?', o: ['La partie que la règle protège', 'Toute personne intéressée', 'Seulement le juge'], b: 0 },
        { q: 'Les conditions de validité du contrat sont posées par…', o: ['l\'article 1128 du Code civil', 'l\'article 1103 du Code civil', 'l\'article 1240 du Code civil'], b: 0 },
      ] },
  ],
  ue8: [
    { id: 'requete-sql', chapitre: '2-2', mode: 'exo', titre: 'Écrire une requête SQL avec jointure et regroupement',
      enonce: 'Tables CLIENT(num_client, nom, ville) et COMMANDE(num_cde, date_cde, montant, #num_client). Afficher, pour chaque client de Saint-Paul, le total de ses commandes.',
      etapes: [
        { t: 'Quelles tables ?', e: 'Nom du client → {b:CLIENT}\nMontant → {b:COMMANDE}\nLien : {v:num_client}', x: 'Les informations sont dans deux tables : il faut une jointure sur la clé étrangère.' },
        { t: 'La jointure', e: 'FROM COMMANDE\nINNER JOIN CLIENT\n  ON COMMANDE.num_client = CLIENT.num_client', x: 'INNER JOIN ne garde que les commandes qui ont un client correspondant.' },
        { t: 'Filtrer les lignes', e: 'WHERE CLIENT.ville = {b:\'Saint-Paul\'}', x: 'WHERE filtre les lignes avant le regroupement.' },
        { t: 'Regrouper et totaliser', e: 'SELECT CLIENT.nom, {v:SUM(montant)} AS total\n…\nGROUP BY CLIENT.num_client, CLIENT.nom', x: 'Chaque colonne du SELECT qui n\'est pas une fonction d\'agrégat doit être dans le GROUP BY.', p: 'Piège : oublier le GROUP BY' },
        { t: 'À toi : garder les gros clients', e: 'Seulement les clients dont le total dépasse 1 000 €', x: 'Quelle clause ajouter après le GROUP BY ?', atoi: { choix: ['HAVING SUM(montant) > 1000', 'WHERE SUM(montant) > 1000', 'ORDER BY montant > 1000'], bon: 0, aide: 'Un filtre sur un groupe (après regroupement) se fait avec HAVING.' } },
      ],
      resume: ['Jointure : INNER JOIN … ON clé étrangère = clé primaire.', 'WHERE filtre les lignes, HAVING filtre les groupes.', 'Toute colonne non agrégée du SELECT va dans le GROUP BY.'],
      quiz: [
        { q: 'Pour compter les commandes de chaque client, on utilise…', o: ['COUNT avec GROUP BY', 'SUM sans GROUP BY', 'ORDER BY seul'], b: 0 },
        { q: 'LEFT JOIN garde…', o: ['toutes les lignes de la table de gauche', 'seulement les lignes avec correspondance', 'toutes les lignes de la table de droite'], b: 0 },
        { q: 'DELETE FROM COMMANDE; sans WHERE…', o: ['supprime toutes les commandes', 'ne fait rien', 'supprime la table'], b: 0 },
      ] },
  ],
};
