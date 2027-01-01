# Accueil et classement personnel sur DEV

[Ouvrir le carnet de test](https://mesrecettes-dev.laurent-068.workers.dev/cuisine/)

## Parcours

- **Recettes publiques** présente la recette complète Champagne, poire & vanille et trois fiches fictives avec ingrédients et préparation. Le velouté est une entrée, le risotto un plat et le crumble un dessert. Les fiches d’essai se déplient sur place. Seule la recette originale dispose du guide complet.
- **Mes recettes** reprend les lignes enregistrées dans le carnet personnel. Utiliser « Mes recettes et partages » pour les modifier ou inviter un lecteur.
- **Recettes partagées avec moi** regroupe les lignes en lecture seule par auteur. Une seule révision par auteur est retenue. Le bouton Actualiser relit les droits et les données.
- **Mes favoris** conserve les favoris libres du carnet. Le cœur ajoute ou retire une fiche publique par son titre exact.
- La recherche ignore les accents et combine les mots avec le filtre. Les catégories principales incluent leurs sous-catégories.
- Le logo et « Retour au carnet » ramènent à l’accueil sans rechargement. Les liens directs de la recette restent utilisables. Le site d’administration reste à la racine du Worker.

## Classer une recette

Le bouton à curseurs près du filtre ouvre « Mes catégories ». Choisir « Nouvelle catégorie », saisir son nom et éventuellement choisir un parent. Pour renommer, déplacer ou supprimer un élément, le sélectionner dans cette fenêtre. Il existe deux niveaux. Une catégorie qui possède des enfants reste au premier niveau. Les doublons au même niveau sont refusés.

Le sélecteur sur chaque fiche attribue un classement personnel, y compris pour les recettes en lecture seule. La suppression confirmée d’une catégorie retire aussi ses sous-catégories. Les fiches concernées restent consultables sous « Sans catégorie ».

Sans connexion, favoris et classement restent dans le navigateur. Avec un compte actif, ils utilisent l’espace privé DEV. Le classement est une révision indépendante dans Profil, jamais dans le dossier partagé. Les lignes libres sont identifiées par une empreinte de la rubrique, de l’auteur éventuel et du texte. Deux lignes identiques chez le même auteur ont le même classement. Une ligne renommée doit être reclassée. Le classement est limité à 14 000 caractères. Une modification concurrente impose une relecture. Le passage du mode invité au compte ne fusionne aucune donnée.

## Vérification

Depuis `developpement`, exécuter `npm test`, puis `node apercu/cuisine.mjs --accueil` et `python tests/cuisine.py` avec Playwright et Chrome ou Chromium. Le paramètre `--accueil` est activé dans la configuration Wrangler DEV uniquement.

- 33 tests Node réussis avec identités, Drive et Worker simulés, dont la séparation des classements et la détection d’une modification concurrente.
- Chrome à 320, 390 (tactile) et 1 366 px avec services simulés. Recherche, filtres, classement, rechargement, favoris, listes, partage, retrait, notes de l’étape 12, guide et déconnexion vérifiés.
- Worker DEV `a32f82d2-a92a-4987-8c5d-711758a386dd` vérifié dans Chrome sur PC et en émulation Pixel 7 sans compte. Quatre fiches au départ, deux desserts, ouverture de la recette, accès à Mesures et retour au catalogue.
- Android physique à confirmer. Dans Chrome en navigation privée, créer une sous-catégorie Essai dans Desserts, y classer le crumble et filtrer sur Essai. Vérifier qu’il apparaît seul. Renommer puis supprimer Essai et vérifier que le crumble reste accessible sous Sans catégorie.
- La synchronisation du nouveau classement entre deux appareils avec un compte réel reste à qualifier. Les essais de cette version n’ont utilisé aucun compte réel pour écrire dans Drive.

Aucune modification de la production.
