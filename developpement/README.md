# MesRecettes · Plan de travail DEV

Le développement est isolé dans ce répertoire de la branche `dev`. GitHub Pages reste sur `main`. Les fichiers racine, le domaine, la configuration Google et les données de cuisine sont inchangés. Aucun déploiement automatique. Les fichiers d’origine se trouvent toujours à la racine du dépôt public.

## État du chantier

| Lot | État en développement | Prochaine vérification |
| --- | --- | --- |
| Espaces personnels Google ou stockage local sans compte | Arborescence et export testés avec des données fictives | Vérifier les permissions Drive avec deux comptes DEV |
| Administration des recettes | Parcours et contrôles côté serveur testés | Brancher le catalogue partagé, puis valider le cycle des versions |
| Superadministration et gestion des inscriptions | Séparation validée, registre simulé et contrôles serveur testés | Isoler le registre dans Drive et raccorder l’identité Google de test |
| Alerte de première publication | Essai facultatif dans l’aperçu | Étudier une préférence privée conservée entre visites |
| Annuaire personnel | Reporté, périmètre à définir | Préciser les contacts attendus et les règles de partage |
| Édition complète et partage de recettes | À développer | Qualifier ingrédients, images, étapes et minuteurs |
| Contact et protection anti-robots | Contrôles simulés | Tester les services dédiés à DEV |
| MesCourses | Réservé pour plus tard | Conserver l’indépendance du module |

## 1 · Tester les parcours et les règles — réalisé localement

- Ouvrir la simulation, ajouter une fiche et publier le brouillon. Passer en visiteur pour vérifier sa visibilité. Le titre et la présentation sont modifiables. La fiche de démonstration utilise la photo de l’entremets.
- En tant que Laurent, ouvrir le menu du compte puis **Gestion des utilisateurs**. Rechercher Camille, lui retirer les droits et sélectionner son profil. Les boutons d’administration disparaissent.
- Essayer **Première connexion**, puis **Confirmer mon inscription**. Vérifier la nouvelle fiche depuis le compte du propriétaire. Revenir au compte de test et essayer **Mon inscription** pour le supprimer.
- Depuis le profil membre, cocher **Nouvelles recettes → Me prévenir dans MesRecettes**. Passer au compte administrateur, ajouter et publier un brouillon. Revenir au membre sans recharger le fichier, ouvrir le bouton de nouveauté et marquer la recette comme lue.
- Choisir un membre, ouvrir **Poser une question**, joindre une seule note puis prévisualiser. L’assistance **Contacter MesRecettes** reste accessible aux visiteurs, y compris en cas de problème de connexion.
- Retirer une fiche pour la remettre en brouillon. Supprimer l’envoie à la corbeille. Restaurer remet la fiche en brouillon, une nouvelle publication est nécessaire.

| Profil | Lire les recettes publiées | Question avec notes au choix | Publier, modifier, retirer, supprimer et restaurer | Gérer les droits |
| --- | --- | --- | --- | --- |
| Visiteur | Oui | Non | Non | Non |
| Membre connecté | Oui | Oui | Non | Non |
| Administrateur contributeur | Oui | Oui | Oui | Non |
| Propriétaire superadministrateur | Oui | Oui | Oui | Oui |

Le changement de profil et l’édition des droits sont des simulations en mémoire, exclusivement dans l’aperçu. Le catalogue, les alertes, les inscriptions et les rôles se réinitialisent au rechargement. Seuls le surnom et la note de test enregistrés explicitement dans le navigateur persistent par profil fictif. Le fichier autonome n’utilise aucun compte ni réseau. Il n’est jamais utilisé comme authentification du Worker.

### Reproduire les essais

Depuis ce dossier, avec Node 22 ou plus récent, lancer ces commandes.

```sh
npm ci --ignore-scripts
npm test
npm run apercu
```

Ouvrir ensuite `MesRecettes-DEV.html`. Le générateur lit uniquement la photo intégrée dans la recette et l’icône du dépôt. Le HTML généré est exclu de Git. Pour le test facultatif de l’interface avec Python et Playwright, installer Chromium via Playwright ou indiquer son chemin dans la variable CHROMIUM puis exécuter `python tests/interface.py`. Installer aussi Firefox via Playwright et lancer `python tests/stockage.py` et `python tests/parcours.py` pour contrôler les deux navigateurs.

### Ce que fait le code

- `api/catalogue.mjs` porte les règles communes à la simulation et au serveur. Les fiches sont versionnées. Seuls les champs publics explicitement prévus sortent dans la réponse. Les modifications concurrentes sur une version dépassée sont refusées.
- `api/worker.mjs` prépare les points d’entrée de même origine dans un futur environnement DEV. Il vérifie le jeton d’identité Google, le rôle et les demandes de contact. L’identité de test est injectée uniquement par les tests. Les vérifications de signature utilisent aussi une paire de clés éphémères locale.
- Les tests du Worker emploient un stockage en mémoire et simulent les services réseau. Le Worker n’est ni provisionné ni déployé. L’aperçu et le Worker ne sont pas encore reliés. En l’absence d’adaptateur, les opérations sur le registre et le catalogue concernés échouent sans divulguer les données. Le catalogue anonyme ne dépend pas du registre.

## 2 · Mon espace — organisation validée et essai local

Les droits du tableau sont validés. Chaque membre a le même espace personnel. Les deux rôles d’administration y voient aussi le dossier collectif. Le propriétaire garde la maîtrise des habilitations. Un contributeur ne voit jamais le répertoire personnel d’un autre compte.

| Sous-dossier de MesRecettes | Membre | Administrateur | Superadministrateur |
| --- | --- | --- | --- |
| Mes recettes | Privé | Privé | Privé |
| Recettes reçues | Privé | Privé | Privé |
| Favoris | Privé | Privé | Privé |
| Profil | Privé | Privé | Privé |
| Notes | Privé | Privé | Privé |
| MesCourses | Réservé | Réservé | Réservé |
| Administration | Absent | Contributeur | Propriétaire |
| Superadministration | Absent | Absent | Privé |

**Administration** regroupe **Contributions**, **Recettes publiques**, **Corbeille** et **Archives**. Le dossier source sera dans MesRecettes du propriétaire. Un raccourci vers le même espace dans MesRecettes des administrateurs évite de dupliquer le catalogue. Le partage porte sur ce seul espace, jamais sur sa racine personnelle. Un raccourci ou une copie locale ne confère aucun droit. La révocation doit retirer les accès au catalogue côté serveur et les autorisations Drive correspondantes.

### Superadministration et inscriptions

**Superadministration** est au même niveau qu’**Administration**. Seul le propriétaire doit y accéder. Ne partager ni la racine personnelle du propriétaire ni son dossier Superadministration. Le compte du propriétaire est déterminé par configuration privée et ne peut pas être modifié dans l’application. Les trois rubriques sont les suivantes.

- **Utilisateurs** contient le registre privé. L’écran de gestion propose une recherche, la nomination ou le retrait des administrateurs, la suspension, la réactivation et la suppression avec confirmation. La réactivation rétablit le rôle de membre simple.
- **Statistiques** est réservé aux futurs indicateurs agrégés. L’aperçu affiche uniquement le nombre de fiches et de suspensions.
- **Paramètres de l’application** est réservé à la configuration. Les jetons et secrets restent hors des fichiers de contenu et du dépôt.

L’inscription demande confirmation lors de la première connexion Google. Elle est indépendante du choix de stockage. Le registre associe un identifiant interne, l’identifiant Google vérifié, l’adresse électronique vérifiée, le surnom, la date d’inscription, le rôle, l’état et la version de la fiche. Le profil local sans compte reste hors registre. Aucune note, recette personnelle ou liste de courses n’y entre. La liste de gestion ne communique jamais l’identifiant Google brut.

La suppression enlève l’inscription et les droits. Les fichiers personnels et le compte Google sont conservés. Une réinscription explicite comme membre reste possible. Une suspension bloque l’inscription répétée tant que la fiche existe. Le prototype permet aussi la désinscription d’un compte suspendu. Décider du traitement d’une réinscription après suppression avant de proposer un blocage durable.

Le module `api/membres.mjs` applique les règles dans l’aperçu et le Worker. Les routes `/api/inscription` et `/api/desinscription` concernent le compte authentifié. Le propriétaire seul peut appeler `/api/membres` et `/api/gestion`. Une version obsolète est refusée. Chaque nouvelle requête protégée vérifie les droits à jour. Les personnes du sélecteur DEV sont fictives. Aucun registre réel n’est créé sur Drive et les autorisations Google ne sont pas modifiées par cet aperçu.

### Utilisation locale

- Cliquer sur le compte, puis **Mon espace**. L’onglet **Google Drive** montre une simulation de la structure. **Sur cet appareil** permet d’essayer la conservation du profil et d’une note sans Drive. Le choix du stockage est indépendant du domaine de l’adresse électronique. Une adresse Google peut être extérieure à Gmail. Le mode local sans compte reste disponible dans la conception retenue, sans fournisseur d’identité supplémentaire. Dans cet aperçu, le test des exports se fait depuis un profil fictif.
- **Enregistrer dans ce navigateur** conserve les deux valeurs de test pour ce profil fictif. L’effacement des données du site peut les supprimer. Un fichier HTML local déplacé ou ouvert dans un autre navigateur peut aussi utiliser un espace différent. Tous les profils simulés sont accessibles dans l’aperçu. Utiliser uniquement des données fictives.
- **Télécharger le dossier ZIP** exporte les six dossiers personnels, avec le surnom dans Profil et la note de l’étape 2 dans Notes. Les autres dossiers sont vides à ce stade. Le fichier est lisible en clair et exclut le catalogue, les identifiants Google, les rôles et les données administratives.
- **Créer un dossier sur l’appareil** apparaît si le navigateur offre le sélecteur d’écriture. Choisir le dossier parent. L’export refuse un dossier MesRecettes existant. En cas d’interruption, contrôler la copie partielle et utiliser un autre emplacement. Firefox utilise la solution ZIP.
- Pour transférer l’essai sur un autre appareil, décompresser l’archive, ouvrir **Relire une sauvegarde décompressée**, sélectionner les deux fichiers JSON, contrôler les données puis les enregistrer. Il n’y a pas de synchronisation automatique entre deux appareils en mode local.
- Les tests `python tests/stockage.py` utilisent Playwright avec Firefox et Chromium. Le test du sélecteur d’écriture dans `npm test` simule les handles de fichiers et les refus d’accès. Les exports sont effectués sur demande. Aucune écriture automatique dans le dossier utilisateur.

## 3 · Identité et stockage Drive — prochain lot

1. Préparer une origine de test distincte et un client Google réservé à DEV. Vérifier l’identité Google côté Worker par signature, émetteur, audience, expiration et identifiant stable `sub`. Le jeton d’accès Drive du site actuel ne remplace pas un jeton d’identité. Ne jamais le transférer au Worker de contact. Désigner le propriétaire par son identité vérifiée et vérifier l’adresse via le jeton Google signé lors de l’inscription. Remplacer les comptes de démonstration par des comptes de test distincts. Aucune inscription rétroactive des utilisateurs de production.
2. Dans un environnement Google de test distinct, préparer le dossier privé MesRecettes de chaque compte et l’unique dossier Administration du propriétaire. Poser les raccourcis autorisés. Contrôler les droits hérités, désactiver le repartage par les éditeurs et ne jamais activer le partage public du dossier. Conserver les identifiants des dossiers pour les retrouver après déplacement. Respecter les dossiers personnels existants et ne déplacer aucune donnée réelle pendant les essais.
3. Préparer l’adaptateur privé `REGISTRE` dans **Superadministration / Utilisateurs**. Isoler les droits et les identifiants de fichiers du catalogue. Sérialiser chaque transaction, vérifier la version en écriture et tester deux modifications simultanées. Vérifier le refus en cas de panne ou de partage imprévu. Réconcilier aussi les droits Drive lors d’une nomination, d’un retrait, d’une suspension, d’une suppression et d’une désinscription. Vérifier les accès directs par URL avec et sans raccourci. Les tests actuels simulent le stockage en mémoire.
4. Distinguer les **contributions** des **publications** dans le dossier. Les administrateurs peuvent contribuer dans le premier sous-dossier. Réserver les écritures du catalogue officiel au propriétaire et au service désigné. Sinon une modification directe dans Drive contournerait les contrôles de publication. Les rôles, les adresses et les secrets restent hors de l’espace des contributeurs. Les profils, notes et listes de courses restent dans les espaces personnels existants.
5. Prototyper un adaptateur Drive à droits limités sur le seul catalogue DEV. Valider la portée des permissions sur un dossier d’essai avec des comptes de test. L’interface de stockage `lire()` et `transaction(transformation)` est un contrat interne à implémenter, pas une liaison native de Cloudflare. Sérialiser les modifications, relire la version avant validation et garantir une seule écriture par version. Refuser les écritures si la protection contre les conflits ne peut être assurée. Tester une panne réseau, une révocation, deux éditions simultanées et une restauration.
6. Conserver pour chaque recette un identifiant stable. Une révision conserve le périmètre des notes personnelles. Valider les ingrédients, unités, étapes, photos et minuteurs avant d’ouvrir l’édition complète. Migrer une copie de l’entremets et comparer les quantités, l’impression et le mode hors connexion à la référence avant toute utilisation réelle. Un retrait ne peut pas effacer instantanément les copies déjà disponibles hors ligne.

**Critère de sortie** — sur deux comptes de test et un navigateur anonyme, aucun brouillon visible, aucun droit après révocation, aucun mélange de données personnelles et aucune perte en cas de conflit.

## 4 · Contact et Cloudflare — indépendants du stockage

Les données personnelles dépendent uniquement de Drive ou du stockage local choisi. Aucun service de courrier n’est nécessaire pour ces fonctionnalités. L’alias validé concerne uniquement la réception des courriels si ce mode de contact est retenu. Sa configuration reste en attente. L’aperçu n’envoie rien.

- Cloudflare. Préparer un Worker gratuit réservé au développement, sans route de production. Les paramètres privés sont STAGE=dev, DEV_ORIGIN, GOOGLE_CLIENT_ID, OWNER_SUB, TURNSTILE_SECRET et CONTACT_ALIAS. Ne jamais committer les valeurs. Ajouter la liaison de limitation LIMITE. Tester par exemple 5 demandes par minute par compte ou par IP pour l’assistance. La limitation de Cloudflare est locale et approximative. Contrôler les quotas avant toute activation.
- Intégrer le widget Turnstile sur le domaine de test. Vérifier côté serveur les actions `contact_recette` et `contact_site`, le nom d’hôte et le résultat. Prévoir un renouvellement de la preuve en cas d’échec. La route de contact reçoit uniquement le motif et la preuve. L’alias est retourné après contrôle. Il restera visible dans la messagerie et pourra être copié. Le filtrage freine la collecte automatisée sans garantir la confidentialité de l’alias.
- Le premier essai utilise un alias commun. Plus tard, une correspondance privée entre recette et contact permettra de choisir le bon destinataire avec son accord. Ne jamais publier les adresses des contributeurs dans le catalogue. Le courriel sera préparé sur l’appareil avec les seules notes cochées, puis ouvert dans la messagerie. Prévoir la copie du texte pour les messages longs. Aucun envoi automatique.

## 5 · Annuaire personnel et nouvelles recettes

**Annuaire personnel — plus tard.** Son contenu et son mode d’alimentation restent à préciser. Envisager des contacts choisis pour l’échange de recettes. Conserver ce carnet dans l’espace privé de chaque utilisateur. Ne jamais le remplir à partir du registre du propriétaire. Aucune fiche de contact créée dans ce lot.

**Nouvelles recettes — option à essayer.** Dans l’aperçu, libre activation par profil, désactivée initialement. Une première publication par un autre auteur produit un avis visible dans le catalogue. Le membre peut le lire et le retirer. Les modifications et les republications ne génèrent pas de nouvel avis. Les fiches retirées ne sont plus affichées. Aucun courriel, aucune notification système et aucune collecte d’adresses pour les alertes.

Pour un essai persistant, enregistrer une date ou séquence de première publication dans le catalogue. Conserver les préférences et la progression de lecture dans le profil personnel. Étudier séparément la réception hors de l’application et les options de désabonnement. Aucune activation automatique.

## 6 · Qualification et décision de mise en service

Comparer les parcours Firefox et Chromium sur mobile et ordinateur, avec et sans réseau. Vérifier les droits sur des comptes distincts, le refus des jetons expirés, la séparation entre le catalogue et les données privées, les restaurations et le comportement de la messagerie. Avant tout enregistrement réel, préparer l’information de confidentialité, les modalités d’accès, de rectification et d’effacement, les durées de conservation et le traitement des copies. Documenter les limites et le retour arrière. Une mise en production fera l’objet d’une décision distincte.

## Références techniques

- [Droits de partage dans Google Drive](https://support.google.com/drive/answer/7166529?hl=fr)
- [Validation de l’identité Google](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token)
- [Vérification Turnstile](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/)
- [Limitation de fréquence Cloudflare](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)
- [Compte Google avec une adresse existante](https://support.google.com/accounts/answer/27441?hl=fr)
- [Sélecteur de dossier du navigateur](https://developer.mozilla.org/en-US/docs/Web/API/Window/showDirectoryPicker)

