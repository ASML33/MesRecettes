# Accueil et classement personnel sur DEV

[Ouvrir le carnet de test](https://mesrecettes-dev.laurent-068.workers.dev/cuisine/)

## Parcours

### Progression de chaque recette

La connexion Google déclenche la synchronisation de la préparation. L’application retrouve le dossier privé de préparation DEV ou le crée automatiquement au premier usage. Elle refuse de remplacer un dossier connu disparu, partagé ou ambigu. La fenêtre de connexion se ferme 500 ms après la réussite de la synchronisation. Les erreurs et les comparaisons entre versions restent accessibles. Le menu du compte conserve l’accès au carnet et à la synchronisation manuelle.

Le guide de l’entremets conserve son format, ses notes, ses ingrédients et ses réglages. Les autres préparations possèdent chacune leur propre champ de progression dans la réplique privée du compte. Chaque changement d’étape est enregistré localement puis synchronisé. Une préparation terminée peut être recommencée indépendamment des autres. La progression du lecteur ne remonte pas au propriétaire du partage.

Les trois fiches d’essai utilisent leurs étapes numérotées. Les entrées du carnet personnel et des partages sont pour l’instant du texte libre. Elles disposent donc d’un compteur d’étapes sans nombre d’étapes imposé par une fiche. Deux titres identiques du même auteur dans la même rubrique sont indiscernables. Renommer une ligne crée une nouvelle identité. Sans connexion, les étapes des fiches publiques restent locales au navigateur.

Recharger les anciens onglets DEV avant de tester les nouveaux champs de progression. L’ancien lecteur peut refuser les champs inconnus.

### Vues

Le bouton rond à droite de « Toutes les catégories » ouvre cinq rubriques. « Toutes les recettes » arrive en premier et sert de valeur par défaut, suivie de « Mes recettes ». Une fois le menu fermé, seule l’icône sélectionnée reste visible.

Le changement de rubrique réutilise les recettes chargées pour le compte courant. Les droits des partages sont revérifiés à l’ouverture. Seul l’identifiant du filtre rejoint la synchronisation automatique des progressions sur Drive, sans position de défilement ni réécriture du classement pour ce choix. L’ancienne préférence du classement reste lisible. En mode invité, le choix reste dans le navigateur. Un lien direct reste prioritaire sans modifier la préférence.

- **Toutes les recettes** réunit les fiches publiques, les recettes personnelles et les partages accessibles. Le classement d’une fiche reste le même dans chaque vue.

- **Recettes publiques** présente la recette complète Champagne, poire & vanille et trois fiches fictives avec ingrédients et préparation. Le velouté est une entrée, le risotto un plat et le crumble un dessert. Les fiches d’essai se déplient sur place. Seule la recette originale dispose du guide complet.
- **Mes recettes** reprend les lignes enregistrées dans le carnet personnel. Pour les modifier ou inviter un lecteur, ouvrir « Mes recettes et partages » depuis le menu du compte.
- **Recettes partagées avec moi** regroupe les lignes en lecture seule par auteur. Une seule révision par auteur est retenue. Le bouton Actualiser relit les droits et les données.
- Une silhouette sur fond doré distingue une recette personnelle. Deux silhouettes sur fond vert identifient une recette reçue. Le pictogramme se trouve à gauche du titre.
- **Mes favoris** conserve les favoris libres du carnet. Le cœur ajoute ou retire une fiche publique par son titre exact.
- La recherche ignore les accents et combine les mots avec le filtre. Les catégories principales incluent leurs sous-catégories.
- Changer la catégorie utilise les titres déjà chargés, sans requête Drive. À l’ouverture, la lecture démarre sur les dossiers vérifiés et les sources de partage sont consultées en parallèle. Fermer le carnet sans changement conserve la liste. « Actualiser » force une nouvelle lecture.
- À l’ouverture et pendant la relecture du carnet, « Chargement en cours... » disparaît dès la fin de la lecture, y compris en cas d’erreur. L’icône à deux flèches à droite du filtre affiche « Actualiser » au survol pour le compte connecté.
- Le carnet Drive fournit les titres par fichier entier. La recherche et les catégories portent sur cet index complet. L’accueil construit les fiches par lots de dix, toutes origines confondues. « Afficher plus » ajoute le lot suivant et disparaît au dernier lot. Le scénario automatisé combine 4 fiches publiques, 16 personnelles et 3 reçues, puis recherche une recette du dernier lot.
- Le logo et « Retour au carnet » ramènent à l’accueil sans rechargement. Les liens directs de la recette restent utilisables. Le site d’administration reste à la racine du Worker.

## Classer une recette

Le filtre propose uniquement les catégories et sous-catégories utilisées dans la vue courante. Une catégorie parente reste visible si une de ses sous-catégories contient une recette. « Sans catégorie » apparaît seulement pour des recettes non classées.

Pour classer une recette, utiliser le sélecteur de sa fiche. Choisir « ＋ Nouvelle catégorie… », saisir son nom et éventuellement choisir une catégorie parente. « Créer et classer » affecte aussitôt la recette. Une catégorie vide reste réutilisable dans le sélecteur de la fiche. Le classement des recettes reçues est personnel.

Dans le même sélecteur, choisir « Supprimer une catégorie… », puis sélectionner la catégorie ou sous-catégorie, même vide. Avant confirmation, la fenêtre indique les sous-catégories incluses et le nombre de classements concernés dans le carnet, toutes vues confondues. Ce décompte inclut les classements mémorisés des partages devenus inaccessibles. Supprimer une catégorie principale retire ses sous-catégories. Supprimer uniquement une sous-catégorie conserve son parent et les autres sous-catégories.

Les recettes concernées passent dans « Sans catégorie ». Ce choix reste enregistré même après relecture du partage. La suppression ne retire ni recette ni accès et ne modifie pas le classement personnel des autres utilisateurs.

Sans connexion, favoris et classement restent dans le navigateur. Avec un compte actif, ils utilisent l’espace privé DEV. Le classement est une révision indépendante dans Profil, jamais dans le dossier partagé. Les lignes libres sont identifiées par une empreinte de la rubrique, de l’auteur éventuel et du texte. Deux lignes identiques chez le même auteur ont le même classement. Une ligne renommée doit être reclassée. Le classement est limité à 14 000 caractères. Une modification concurrente impose une relecture. Le passage du mode invité au compte ne fusionne aucune donnée.

## Classement à la réception

Quand A partage son carnet, le relais associe à chaque recette courante uniquement les noms de sa catégorie et de sa sous-catégorie éventuelle. Il ne reçoit ni les autres catégories ni le fichier de classement. Le dossier Profil reste privé. Si A change le classement de ses propres recettes, l’application actualise le partage existant pour les nouveaux destinataires.

À la première lecture, MesRecettes recherche les mêmes noms chez B, sans distinction de casse ou d’accents et sous le même parent. Les niveaux manquants sont créés dans son espace privé, puis enregistrés et relus. Une recette non classée reste sans catégorie. Les classements déjà enregistrés chez B, y compris un déplacement volontaire vers « Sans catégorie », sont conservés.

Pour un partage antérieur sans classement transmis, A peut actualiser les accès dans Partager, puis B actualise ses recettes reçues. Une lecture directe de Drive seule ne contient pas les noms des catégories.

## Vérification

Le test Chrome avec Google et Drive simulés vérifie la création automatique du dossier privé, la fermeture de la fenêtre, la réouverture et la lecture sur un deuxième navigateur vierge. L’entremets reste à l’étape 12, le velouté passe de 2 à 3 depuis le second appareil, le risotto reste terminé et deux recettes personnelle et reçue restent respectivement aux étapes 1 et 2. Le premier navigateur relit le changement effectué sur le second.

Depuis `developpement`, exécuter `npm test`, puis `node apercu/cuisine.mjs --accueil` et `python tests/cuisine.py` avec Playwright et Chrome ou Chromium. Le paramètre `--accueil` est activé dans la configuration Wrangler DEV uniquement.

- 37 tests Node réussis avec identités, Drive et Worker simulés. Le choix de vue est relu entre deux ouvertures du même compte, absent du partage et séparé du compte B. Le retrait d’une sous-catégorie reste effectif après relecture Drive et réception du partage.
- Chrome à 320, 390 et 1 366 px avec services simulés. Annulation, suppression d’une catégorie vide et suppression de Desserts avec ses deux sous-catégories et quatre recettes. Les fiches sont conservées sous Sans catégorie et le classement Viande reste intact.
- Premier essai réel sur PC et Android. A a classé la tarte dans Buffet DEV → Froid DEV et conservé le crumble sans catégorie. B a vu les deux icônes vertes, mais les deux recettes étaient sans catégorie. Le premier titre « Ingrédients » de l’accueil entrait à tort dans la clé du classement personnel. La correction conserve les anciens classements et le test Chrome contrôle désormais les catégories effectivement envoyées lors d’une invitation. Nouvelle lecture Android à confirmer.
- Chrome à 320, 390 et 1 366 px avec services simulés. Les pictogrammes sont distincts. Une tarte reçue dans Douceurs → Fruits est déplacée dans Plats → Viande et reste à cet emplacement après actualisation.
- Chrome à 320, 390 (tactile) et 1 366 px avec services simulés. Recherche, filtres, classement, rechargement, favoris, listes, partage, retrait, notes de l’étape 12, guide et déconnexion vérifiés.
- Accueil initial du Worker DEV vérifié dans Chrome sur PC et en émulation Pixel 7 sans compte. Quatre fiches au départ, deux desserts, ouverture de la recette, accès à Mesures et retour au catalogue.
- Après correction, B a confirmé sur Android la réception de la tarte dans Buffet DEV → Froid DEV et du crumble sans catégorie. Le déplacement dans Plats → Viande a persisté après actualisation chez B. A a conservé le classement original sur PC. Retrait du partage confirmé sur PC et Android.
- Nouveau menu sur Android physique à confirmer. Choisir Mes favoris, rouvrir l’accueil sur un autre appareil avec le même compte et vérifier le cœur rouge. Créer une sous-catégorie depuis une fiche, puis en déplacer la dernière recette et vérifier la disparition du filtre.

Aucune modification de la production.
