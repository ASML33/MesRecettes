# Mon espace personnel · Qualification du 31 décembre 2026

**Résultat** — deux comptes Google réels, deux racines privées distinctes, cinq rubriques enregistrées et relues par compte. Les deux choix de compte inversés ont été refusés. Les essais ont utilisé deux onglets du navigateur intégré sur un PC, sur le [Worker MesRecettes DEV](https://mesrecettes-dev.laurent-068.workers.dev/), version Cloudflare `c6f969db-6e98-4b7d-a09e-ff05ce4fdc51`. Aucun transfert de données de production.

## Utiliser le carnet

1. Se connecter au tableau avec un compte de test. L’espace est disponible au propriétaire, aux membres actifs et aux administrateurs. Si nécessaire, confirmer l’inscription volontaire. Un visiteur ou un compte suspendu n’a pas accès au formulaire.
2. Sélectionner **Ouvrir mon Drive personnel** et choisir le même compte. Le navigateur demande l’identité et le périmètre `drive.file`. L’ouverture crée ou retrouve **MesRecettes · Espace personnel DEV** à la racine du Drive. La racine reste privée. Seul [Mes recettes peut être partagé en lecture seule](PARTAGE-ANDROID-DEV.md). Utiliser uniquement des données fictives.
3. Renseigner les rubriques souhaitées. **Enregistrer dans mon Drive** écrit les rubriques modifiées et les relit. Attendre la confirmation. **Relire mon Drive** demande confirmation avant de remplacer une saisie locale en attente.
4. En cas d’expiration, rester dans l’onglet et renouveler l’accès avec le même compte. En cas de conflit, copier la variante locale avant de relire la version distante. **Fermer mon espace** masque le formulaire et abandonne l’accès en mémoire. Se déconnecter du tableau avant de quitter un appareil partagé.

| Dossier | Fonction disponible |
| --- | --- |
| Profil | Surnom privé, indépendant du registre, 32 caractères |
| Notes | Carnet personnel, 1 500 caractères |
| Mes recettes | Texte libre, 8 000 caractères |
| Recettes reçues | Texte libre, 8 000 caractères, sans envoi ou réception automatique |
| Favoris | Liste de titres, 4 000 caractères |
| MesCourses | Dossier réservé, sans éditeur |

## Essais réels reproductibles

| Étape | Observation |
| --- | --- |
| A propriétaire et B visiteur puis membre | B accède au formulaire après inscription. Les deux comptes vérifient chacun six dossiers et cinq champs initialement vides. Les liens privés pointent vers des racines distinctes. |
| Choisir le Drive de A depuis B, puis celui de B depuis A | Dans les deux sens, le tableau signale la différence de compte et n’ouvre aucun fichier. |
| Enregistrer des jeux fictifs différents | A utilise des poires et B des pommes. Après relecture, les dix valeurs correspondent aux champs attendus. |
| Modifier seulement la note de A | A retrouve 14 minutes. B relit ses cinq valeurs inchangées. Fermer puis rouvrir les deux espaces retrouve les mêmes racines et contenus. |
| Remplacer A par B dans le même onglet | Le formulaire et le lien de A disparaissent. Après autorisation, le dossier et les cinq valeurs sont ceux de B. |
| Modifier la note de B dans deux onglets | Le premier enregistre 8 minutes. Le second refuse la mise à jour périmée et conserve son texte. Après confirmation, il relit les 8 minutes. Le retour à A retrouve ses cinq valeurs, dont les 14 minutes. |
| Terminer | B se désinscrit. Son formulaire disparaît. A vérifie que le registre est vide. Les deux sessions du tableau sont déconnectées. Les dossiers et versions fictives restent dans chaque Drive pour les prochains essais. Une nouvelle inscription de B est nécessaire pour les retrouver dans le tableau. |

## Séparation et limites

Le navigateur compare l’identité Google du Drive à l’empreinte du profil vérifié par le Worker avant de rechercher des fichiers. Les requêtes personnelles partent directement vers Google. Le jeton d’accès personnel reste en mémoire. Le code du Worker continue d’utiliser l’autorisation administrative existante de A pour le registre et le catalogue. Le projet OAuth est commun aux essais DEV. Les marqueurs applicatifs ne constituent pas une séparation des clients OAuth.

Les éléments sont repérés par les propriétés privées de l’application, jamais par leur seul nom. Le navigateur contrôle propriétaire, partage, corbeille, type, emplacement et identifiant de profil. Les anciennes versions sont conservées sous forme de fichiers JSON en clair. Aucune suppression automatique. Les écritures de plusieurs rubriques ne forment pas une transaction unique. Après une interruption, relire Drive avant de recommencer. Deux versions simultanées de même numéro bloquent la lecture plutôt que de choisir silencieusement une copie. Leur rapprochement manuel reste à développer.

Le carnet reste distinct des notes, ingrédients et étapes de la recette publique. Il n’importe aucune donnée existante. Les modifications non envoyées restent en mémoire dans la page, avec reprise pour le même profil et le même dossier. Un rechargement ou la fermeture de l’onglet peut les perdre. La synchronisation hors ligne, l’expiration naturelle et les essais sur deux appareils restent à qualifier pour ce carnet.

## Vérification locale

Depuis `developpement/`, `npm test` réussit les 25 tests dont quatre scénarios dans `tests/personnel.test.mjs` avec Drive simulé. Ils couvrent notamment l’identité, les deux arborescences, les conflits, les versions précédentes et les refus sur données déplacées, partagées ou incohérentes. `python tests/connexion.py` vérifie le tableau existant dans Chromium et Firefox. `npm run verifier` compile le Worker à blanc. Après déploiement, les empreintes des cinq ressources web servies correspondent aux fichiers locaux.
