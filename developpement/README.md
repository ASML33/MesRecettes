# MesRecettes · Plan de travail DEV

## Première recette sur DEV

Les cinq rubriques du carnet ont chacune un écran vide explicatif. Une recherche infructueuse indique comment effacer les filtres. Les catégories culinaires sans recette restent disponibles pour le classement et absentes du filtre, comme précédemment.

Dans « Mes recettes », vide ou non, le bouton « Créer une recette » ouvre le même formulaire que la première entrée du menu du compte. Sans session, la connexion Google précède l’ouverture du formulaire. Annuler laisse le carnet intact. Un titre unique et une étape suffisent. Le nombre de personnes, la durée en minutes, la difficulté et les ingrédients sont facultatifs. Chaque ligne de préparation devient une étape. La fiche est secrète par défaut. Décocher cette case permet aux lecteurs du carnet de recevoir la fiche. L’enregistrement passe par le Drive personnel et une relecture. Le classement reste accessible via « ⋯ » après création.

Contrôles avec Drive simulé après `node apercu/cuisine.mjs --accueil` avec `python tests/vides.py` puis `python tests/cuisine.py`. Vérifier sur Android réel la création dans un carnet vide, la réouverture sur PC et l’absence de la fiche secrète dans un autre compte avant publication.

### Proposition pour le prochain éditeur

1. **Présentation** — titre, photo de couverture facultative, catégorie et sous-catégorie, nombre de personnes, durée et difficulté.
2. **Ingrédients et matériel** — une quantité, une unité et un nom par ingrédient, avec des groupes facultatifs. Ajouter ustensiles et mesures uniquement si utiles.
3. **Préparation** — étapes réordonnables avec photo et minuteur facultatifs. Conserver un identifiant par étape pour rattacher progression et notes au bon texte.
4. **Aperçu et enregistrement** — conserver automatiquement un brouillon privé, afficher le résultat sur mobile et montrer les destinataires avant de rendre la fiche visible. Prévoir une reprise du brouillon après une interruption réseau.

## Lecture des fiches sur DEV

Les fiches du carnet reprennent la présentation de « Champagne, poire & vanille ». Sur ordinateur, le titre et la description figurent à gauche de la galerie. Sur mobile, la galerie passe au-dessus du titre. Le sommaire affiche uniquement les rubriques renseignées. Le carnet affiche une case par ligne d’ingrédients, la copie de la liste, les ustensiles et les mesures, puis les étapes numérotées avec leurs galeries. Les cases sont identifiées par la recette, le rang et le texte de la ligne. Modifier une ligne ou la déplacer peut donc réinitialiser sa case.

« Pas à pas » ouvre le lecteur de l’entremets à l’étape mémorisée. « Pas à pas dès cette étape » ouvre directement l’étape choisie. Le sélecteur, les gestes, les flèches, le plein écran et la veille utilisent les commandes communes. « Recette » ramène à l’étape consultée. Le carnet conserve une progression distincte par fiche. Les fiches sans étapes gardent leur compteur libre.

Les fiches importées ont un texte par étape. Elles ne reprennent ni les valeurs de l’entremets, ni ses notes privées, ses calculs de moules ou ses minuteurs prédéfinis. Une étape sans photo reste lisible et une étape avec plusieurs images permet de choisir la photo dans le lecteur.

Vérification initiale de la couverture en lecture seule sur PC avec le compte B et la fiche secrète « DEV ZIP B - Poires » dans Test / Desserts. Les quatre vignettes de présentation et les accès aux ingrédients, aux ustensiles et à la préparation sont visibles. Les tests automatisés du lecteur couvrent les largeurs de 320, 390 et 1 366 pixels avec des comptes simulés, le changement d’étape, le retour à la fiche et les progressions indépendantes. La vérification de cette présentation sur Android réel reste à faire.

## Carnet compact sur DEV

**Synchronisation des photos validée sur DEV avec le compte réel B.** La fiche ouverte s’est actualisée sans intervention dans les deux sens entre PC et Android. Les sept photos ont retrouvé leur ordre initial après l’aller-retour. Voir les [contrôles des révisions 9 à 11](STOCKAGE-DEV.md#actualisation-du-carnet-personnel-et-filtre-des-recettes-secrètes).

Chaque ligne ouvre la recette avec un clic, un toucher ou la touche Entrée. La miniature est suivie du classement personnel, du titre puis de la durée, de la difficulté et du nombre de personnes ou de parts. Un pictogramme remplace la photo absente. Un tiret indique une valeur inconnue. Les lignes visibles ont toutes la même hauteur, ajustée au titre le plus long. Sur mobile, deux lignes de titre sont réservées au minimum. Les actions dépliées restent indépendantes. L’horloge, les barres de difficulté et la cloche restent visibles.

Dans « ⋯ », choisir « Modifier » pour une recette personnelle, secrète ou non. Le cadenas violet signale une recette secrète. Le filtre « Recettes secrètes » regroupe ces fiches. Le partage reste disponible dans le carnet et en lecture. La progression et les boutons de navigation entre étapes sont dans la recette.

La lecture et la modification occupent une page sous le bandeau du site. « Retour au carnet » et le retour du navigateur permettent de quitter la page. Pour modifier le classement d’une fiche personnelle, compléter les champs Catégorie et Sous-catégorie en tête de formulaire, puis enregistrer. Vider les deux champs pour revenir à « Sans catégorie ». Le classement local des fiches reçues ou publiques reste dans « ⋯ ». Les trois informations facultatives sont enregistrées avec la fiche dans Drive et accompagnent les recettes transmises au carnet des destinataires. Les anciennes fiches restent lisibles.

Les tests Chromium de `tests/cuisine.py` contrôlent la hauteur des lignes, la lecture, les filtres, les changements de catégorie, la progression et les lots de dix avec Drive simulé.

## Compte, fiches et partage sur DEV

**Impression** — Dans le menu de partage d’une recette, choisir « Imprimer ». Seules les rubriques présentes sont proposées. Le titre et la préparation sont obligatoires lorsqu’ils existent. Les images des étapes sont désactivées par défaut. Imprimer ne crée aucun lien et ne publie aucune fiche. Les notes ne sont pas imprimées. Le contrôle `python tests/impression.py` produit des PDF en mémoire dans Chromium sans solliciter d’imprimante physique.

Cette section et [la règle de désinscription](DESINSCRIPTION-DEV.md) remplacent les consignes antérieures sur ces points. Version réservée à l’interface /cuisine/ du Worker DEV.

- Connexion Google puis, à la première inscription ou en l’absence de surnom, choix obligatoire d’un surnom unique. Le surnom signe les fiches et permet les invitations sans afficher l’adresse du destinataire. Un rappel rouge indique la case Drive si Google la propose.
- Tableau de bord pour les titres, le carnet privé et les fiches reçues. « Modifier » sur la ligne personnelle permet de compléter les ingrédients et la préparation, une ligne par étape. Les fiches sont identifiées par leur titre dans le carnet actuel. Changer un titre dans le tableau de bord crée une autre entrée. Les titres doivent être distincts.
- « Nouvelle fiche secrète » crée une fiche exclue de la diffusion dès le départ. Passer une fiche partagée en secret coupe ses liens et sa diffusion. Retirer d’abord les anciens accès Drive directs. Les détails sont conservés dans le dossier privé Profil. Le stockage actuel limite ces détails à 48 000 caractères au total et 100 étapes par fiche.
- Partage → Accès accordés ou Donner accès. Un accès au carnet couvre les recettes actuelles et futures hors secrets. Les nouveaux accès passent par le relais DEV qui diffuse les versions courantes filtrées. Les anciens partages Drive restent listés séparément. La croix retire l’accès indiqué. En cas d’échec de synchronisation, utiliser « Actualiser les partages ».
- Le symbole sur une carte personnelle propose une invitation nominative ou un lien révocable. Un visiteur ayant ce lien peut lire une fiche et le surnom, sans accès aux notes. Le menu natif de l’appareil propose les applications disponibles. Les boutons externes ouvrent une rédaction, sans envoi automatique.
- Seuls les membres autorisés à lire la recette peuvent participer à la discussion générale ou par étape. Tous ces membres, y compris les futurs lecteurs, peuvent lire les contributions. Seul l’auteur peut modifier sa note. L’auteur ou le propriétaire de la fiche peut la supprimer pour tous après confirmation. Si la note a changé, il faut la relire avant de confirmer à nouveau. Le masquage par l’œil reste individuel.
- Qualification locale avec Worker simulé et Chrome aux largeurs 320, 390 et 1366 pixels. À vérifier sur appareils réels avec deux comptes avant toute adaptation en production. La production nécessite ses propres routes, ressources et contrôles d’accès. Ne pas promouvoir le générateur DEV tel quel.


## Interface principale sur DEV

[Ouvrir la recette DEV](https://mesrecettes-dev.laurent-068.workers.dev/cuisine/) · **Mon compte → Mes recettes et partages**. Voir le [parcours et les résultats des deux comptes](tests/CUISINE-DEV.md) et l’[étude des notes partagées](tests/NOTES-PARTAGEES.md). Le tableau de test reste à la racine du Worker.

## Version en production

[Le carnet compact et les contrôles de publication](production/README.md) correspondent à la version publique 9d7297d. Le reste de cette section retrace les publications précédentes.

## Version en production au 31 décembre 2026

La dernière publication [100e651](https://github.com/ASML33/MesRecettes/commit/100e6510439ff6193be18702158c19f0cc4cc7f6) ajoute la comparaison des versions en attente dans Synchroniser. Les espaces et partages restent sur DEV.

[MesRecettes](https://mesrecettes.rondolat.com/) est publié par GitHub Pages depuis `main`. La version [d78afe7](https://github.com/ASML33/MesRecettes/commit/d78afe78ab154170fba1dce280a68c38528ab560), issue de [0a30c45](https://github.com/ASML33/MesRecettes/commit/0a30c45d72e65bb5bcd7be09bf19152b8fb35a23) sur `dev`, conserve la recette ouverte lorsque Google demande de renouveler l’accès à Drive. La synchronisation reprend avec le même compte après confirmation. Le tableau d’administration, le Worker et les outils d’essai restent dans `developpement/` sur `dev`.

[Historique, contrôles et limites de la mise en production](tests/QUALIFICATION-2026-12-31.md#mise-en-production-du-31-décembre-2026) · [déploiement GitHub Pages](https://github.com/ASML33/MesRecettes/actions/runs/52963155564)

## Prochaines étapes proposées sur DEV

1. **Compléter la qualification des sessions.** Le [tableau DEV](https://mesrecettes-dev.laurent-068.workers.dev/) a été installé et testé avec deux comptes Google réels. La révocation, le traitement du refus et la reprise de saisie par le bon compte sont [documentés ici](tests/SESSIONS-DEV.md). Il reste à observer une expiration naturelle et la propagation des droits sur deux appareils distincts.
2. **Tester la récupération après incident.** Sur des copies privées de test, modifier la même note hors ligne sur PC et Android, puis reconnecter les deux appareils. Vérifier la comparaison et la conservation des deux textes. Tester aussi le renouvellement après une expiration naturelle et la restauration d’une révision du catalogue.
3. **Construire l’éditeur autour d’une deuxième recette.** Stabiliser les identifiants de recette et d’étape, puis couvrir ingrédients, unités, photos, étapes et minuteurs. Comparer les quantités, l’impression et le mode hors connexion à l’entremets de référence. Une révision doit conserver les notes privées de chaque compte.

Le contact et Turnstile peuvent être qualifiés séparément. L’annuaire personnel et MesCourses restent reportés.

## Recette et comptes sur navigateur partagé

La recette attend la vérification du propriétaire Google et la lecture du dossier privé. La déconnexion ferme aussi les éditeurs des autres onglets. Le stockage de recette v2 sépare le mode sans compte et les comptes par identifiant Drive. Les minuteurs sont locaux. Sur un appareil partagé, se déconnecter avant de le céder. Une session valide peut reprendre automatiquement. La séparation dans l’interface ne protège pas contre la lecture directe du stockage d’un profil partagé.

L’ancien stockage est conservé. Une réplique liée à un compte n’est proposée qu’à son propriétaire, pour le même dossier. Les différences sont soumises à confirmation. L’espace anonyme reste indépendant et son import passe par le menu de synchronisation. Les choix en attente sont conservés dans le navigateur et exclus du fichier Drive. Ne pas effacer le stockage pendant une migration ou une synchronisation en attente.

La progression de référence provient des répliques Drive. En cas de modification hors ligne, chaque champ est comparé aux versions observées avant la modification. Si Drive a changé aussi, l’application suspend la publication de la recette et propose une comparaison. Les notes peuvent être conservées ensemble.

### Qualification du 31 décembre 2026

[Résultats et protocole PC ↔ Android](tests/QUALIFICATION-2026-12-31.md) · Après les 36 tests simulés, les cinq contrôles de la recette avec deux comptes Google réels ont réussi sur un ordinateur. Les cinq étapes PC ↔ Android avec un même compte ont également réussi, y compris la déconnexion indépendante et la restauration à la reconnexion. Ces essais ont précédé les mises en production consignées dans le rapport. [Rejouer le parcours Google](tests/COMPTES-DEV.md).

### Continuité de la recette après expiration Google

La session locale créée lors d’une nouvelle connexion reste disponible jusqu’à la déconnexion explicite ou la perte du stockage du navigateur. Le jeton Google conserve sa propre échéance. Une ancienne session déjà expirée avant la mise à jour nécessite une reconnexion initiale. En mode « Drive en pause », la progression, les notes et la liste de courses restent modifiables dans l’espace du compte. Relancer Drive exige le même propriétaire et la vérification du dossier. Les conflits restent soumis au choix de l’utilisateur. Sur un appareil partagé, fermer la session avant de le céder.

Voir le [protocole de reprise et les résultats DEV](tests/COMPTES-DEV.md#reprise-après-expiration-google).

### Rejouer les tests des comptes

Depuis la racine du dépôt avec Python et Playwright installés, exécuter `python -m playwright install firefox chromium` puis `python developpement/tests/comptes.py`. Un nom de navigateur en argument limite l’exécution à ce moteur. Pour un Chromium local, définir `CHROMIUM_PATH`. Le script utilise des profils temporaires, des comptes fictifs, des réponses Drive simulées et un serveur sur la boucle locale pour le cache hors connexion. Aucun secret Google requis.

Les 15 parcours de l’audit sont rejoués dans chaque navigateur. Trois contrôles complémentaires par moteur couvrent la migration, l’import volontaire et le changement de compte après saisie hors ligne. Cinq autres vérifient l’expiration et la reprise, soit 23 parcours par moteur. La configuration Google à la racine reste inchangée. Ne pas utiliser un compte de production pour qualifier DEV.

## Installer la liaison Drive et Cloudflare

[Guide du propriétaire pour le projet mesrecettes-dev](INSTALLATION-DEV.md). Le tableau de test connecté est distinct de la simulation autonome. Seuls le propriétaire et, sur invitation explicite dans la configuration, un deuxième compte peuvent tester le service. Le déploiement demande une autorisation du propriétaire sur son PC. Aucun transfert vers la production.

## État du chantier

| Lot | État en développement | Prochaine vérification |
| --- | --- | --- |
| Recette publique et synchronisation Drive | En production, reprise locale après expiration | Tester une expiration naturelle et un conflit hors ligne entre appareils sur DEV |
| Espaces personnels Google ou stockage local sans compte | [Deux Drive réels](tests/ESPACES-DRIVE-DEV.md) et [partage du dossier en lecture seule](tests/PARTAGE-ANDROID-DEV.md) testés sur DEV | Terminer les essais PC et Android et traiter les conflits simultanés |
| Administration des recettes | Catalogue Drive et accès par rôle implémentés | Tester les révisions sur le Worker distant |
| Superadministration et gestion des inscriptions | [Droits vérifiés sur le Worker avec deux comptes réels](tests/SESSIONS-DEV.md) | Observer une expiration naturelle |
| Alerte de première publication | Essai facultatif dans l’aperçu | Étudier une préférence privée conservée entre visites |
| Annuaire personnel | Reporté, périmètre à définir | Préciser les contacts attendus et les règles de partage |
| Édition complète et partage de recettes | À développer | Qualifier ingrédients, images, étapes et minuteurs |
| Contact et protection anti-robots | Diagnostic Turnstile prêt, contact désactivé | Tester le widget sur le Worker DEV |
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
- Les tests du Worker utilisent le moteur local Cloudflare, deux identités signées pour l’essai et des réponses réseau simulées. Lancer aussi `python tests/connexion.py` pour contrôler le tableau de test sur Firefox et Chromium sans accès réel à Google.
- `liaison/` contient le code de déploiement, le connecteur Drive et le Worker. Seul `webdev/` fournit les fichiers statiques de ce Worker. L’aperçu autonome et les fichiers de la recette restent à part.

## 2 · Mon espace — Drive privé sur DEV et aperçu local

Sur le [tableau DEV](https://mesrecettes-dev.laurent-068.workers.dev/), choisir **Ouvrir mon Drive personnel** avec le compte connecté. Chaque membre actif dispose de sa propre racine privée et des mêmes six sous-dossiers. Le surnom privé est distinct du surnom d’inscription. Les deux espaces administratifs sont présentés séparément dans le tableau et ne font pas partie du dossier personnel. Voir le [guide et les essais réels](tests/ESPACES-DRIVE-DEV.md).

| Sous-dossier de MesRecettes | Membre | Administrateur | Superadministrateur |
| --- | --- | --- | --- |
| Mes recettes | Privé ou partagé en lecture seule | Privé ou partagé en lecture seule | Privé ou partagé en lecture seule |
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

## 3 · Identité et stockage Drive — qualification à distance

1. Installer le Worker isolé et le client Google du projet DEV selon le guide. Vérifier la connexion Google du propriétaire et l’inscription facultative du second compte. Aucun utilisateur de production ne doit être importé.
2. Contrôler les dossiers Administration et Superadministration. Le Worker gère le registre et le catalogue du propriétaire. Chaque membre accède directement à ses fichiers personnels dans son navigateur. Les raccourcis partagés restent à développer.
3. Vérifier une publication, une révocation, une suspension et une désinscription. Confirmer que seul le propriétaire voit le registre. Tester la reprise après expiration de l’autorisation Drive.
4. Si les contributions directes dans Drive sont ouvertes ultérieurement, isoler les contributions des publications et réconcilier aussi les permissions Drive lors des changements de rôle. Ne jamais donner de droit direct sur le catalogue officiel ou le registre.
5. Contrôler les conflits de versions depuis deux onglets puis les pannes réseau et les restaurations. Les tests locaux vérifient déjà les éditions concurrentes et le refus des fichiers partagés.
6. Conserver pour chaque recette un identifiant stable. Une révision conserve le périmètre des notes personnelles. Valider les ingrédients, unités, étapes, photos et minuteurs avant d’ouvrir l’édition complète. Migrer une copie de l’entremets et comparer les quantités, l’impression et le mode hors connexion à la référence avant toute utilisation réelle. Un retrait ne peut pas effacer instantanément les copies déjà disponibles hors ligne.

**Critère de sortie** — sur deux comptes de test et un navigateur anonyme, aucun brouillon visible, aucun droit après révocation, aucun mélange de données personnelles et aucune perte en cas de conflit.

## 4 · Contact et Cloudflare — indépendants du stockage

Les données personnelles dépendent uniquement de Drive ou du stockage local choisi. Aucun service de courrier n’est nécessaire pour ces fonctionnalités. L’alias validé concerne uniquement la réception des courriels si ce mode de contact est retenu. Sa configuration reste en attente. L’aperçu n’envoie rien.

- Le Worker de développement inclut la limitation LIMITE et un diagnostic Turnstile. L’alias reste à définir séparément. Ne jamais committer les secrets. Tester par exemple 5 demandes par minute par compte ou par IP pour l’assistance. La limitation de Cloudflare est locale et approximative. Contrôler les quotas avant toute activation.
- Après validation du diagnostic, intégrer Turnstile à la messagerie. Vérifier côté serveur les actions `contact_recette` et `contact_site`, le nom d’hôte et le résultat. Prévoir un renouvellement de la preuve en cas d’échec. La route de contact reçoit uniquement le motif et la preuve. L’alias est retourné après contrôle. Il restera visible dans la messagerie et pourra être copié. Le filtrage freine la collecte automatisée sans garantir la confidentialité de l’alias.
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

