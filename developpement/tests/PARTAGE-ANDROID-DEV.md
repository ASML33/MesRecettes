# Mes recettes · Lecture seule et parcours PC–Android

## Utilisation

1. Sur le [tableau DEV](https://mesrecettes-dev.laurent-068.workers.dev/), se connecter avec son compte actif et ouvrir son Drive personnel avec ce même compte.
2. Déplier **Partager « Mes recettes » en lecture seule**. Vérifier le contenu avec **Ouvrir le dossier Mes recettes**. Tout le dossier est concerné, y compris les anciennes versions, les futurs fichiers et les documents ajoutés manuellement dans ce dossier.
3. Saisir l’adresse Google individuelle, cliquer sur **Ajouter un lecteur** et vérifier le destinataire avant de confirmer. L’application n’envoie pas d’e-mail. Le destinataire peut ouvrir le dossier dans **Partagés avec moi** sur Google Drive. Le propriétaire peut aussi copier le lien du dossier et le transmettre séparément.
4. Utiliser **Actualiser les lecteurs** pour relire les droits. **Retirer l’accès** révoque le droit du compte choisi sur ce dossier. Une copie déjà téléchargée reste chez le destinataire.

La racine, le profil, les notes, les favoris, les recettes reçues et MesCourses restent privés. Les rôles du tableau et les autorisations Google Drive sont indépendants. Se désinscrire ou se déconnecter ne retire pas les partages précédemment accordés. Retirer les lecteurs avant de quitter le service si nécessaire.

Les fichiers actuels sont des versions JSON du carnet. Le destinataire les consulte dans Drive. Il n’y a pas d’import automatique dans « Recettes reçues ». Le tableau demande uniquement un [droit individuel de lecteur](https://developers.google.com/workspace/drive/api/reference/rest/v3/permissions/create) et contrôle les [droits hérités](https://developers.google.com/workspace/drive/api/guides/manage-sharing). Il refuse les accès publics, groupes, éditeurs ou lecteurs supplémentaires sur un fichier géré. En cas d’écart persistant, vérifier les autorisations dans Google Drive. Le périmètre `drive.file` ne permet pas de dresser un inventaire de tous les documents éventuellement ajoutés à la main.

## Vérifications sur PC du 31 décembre 2026

Deux comptes réels dans le navigateur intégré. A est propriétaire et B membre temporaire. Aucun identifiant de dossier, adresse ou jeton dans le rapport.

- Les deux carnets retrouvent leurs valeurs distinctes. Avant partage, le dossier de A contient une version de recette.
- A autorise B comme lecteur. B retrouve dans **Partagés avec moi** le même identifiant de dossier. Il voit les versions 1 et 2 après ajout d’une recette fictive par A. Les commandes de création d’un dossier, de renommage et de mise à la corbeille sont désactivées. Le carnet personnel de B reste indépendant.
- A retire le lecteur. Après rechargement, Google Drive demande une autorisation à B. A retrouve la mention « Accès privé » après actualisation. Aucun nouvel accès n’a été demandé.
- La première relecture juste après retrait a observé un délai de propagation entre le dossier et ses fichiers. La version DEV `9b7c7f3f-f74a-44f4-b8cb-fbc8f56f039d` ajoute des relectures bornées, sans répéter la mutation. Le délai a été reproduit en simulation. Les 27 tests Node ont réussi. Le tableau a également été testé en simulation dans Chromium et Firefox.

## Parcours sur les deux appareils

Utiliser Chrome sur Android. Si la page était déjà ouverte avant la mise à jour, sauvegarder les modifications puis recharger le tableau. Pour chaque compte, choisir le même profil lors des deux sélections Google. Vérifier la rubrique **Mes recettes** dans l’espace personnel, distincte du catalogue de test.

| Compte | Surnom et note de départ | Repère ajouté depuis le PC | Ligne à ajouter dans Notes sur Android |
| --- | --- | --- | --- |
| A | Atelier A, poires fermes, 14 min | PC A · Crumble de test | ANDROID A |
| B | Atelier B, pommes fondantes, 8 min | PC B · Clafoutis de test | ANDROID B |

Conserver le texte existant, enregistrer puis attendre la confirmation de relecture. Se déconnecter du tableau avant de changer de compte. Sur le PC, utiliser **Relire mon Drive** dans chaque espace et vérifier que seul le bon marqueur est présent, avec les autres champs inchangés.

**État** — écritures PC relues sur les deux Drive. Confirmation de lecture et écritures Android en attente. L’ancien essai PC–Android de la recette publique concerne une autre interface.
