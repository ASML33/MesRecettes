# Mon espace dans la recette principale DEV

## Parcours

1. Dans la [recette DEV](https://mesrecettes-dev.laurent-068.workers.dev/cuisine/), choisir **Connexion**, puis son compte Google. Ouvrir **Mes recettes et partages** directement ou depuis **Mon compte**. Inutile de créer un dossier pour la progression.
2. Le carnet s’ouvre avec la session de la recette. La première inscription est volontaire. Le surnom du registre est distinct du surnom privé du carnet. La case de recherche par surnom autorise les membres à connaître l’adresse correspondante. Le propriétaire a déjà accès au registre. Aucun annuaire public.
3. **Mes recettes** retrouve le texte du carnet et ses versions. Le profil, les notes, les favoris et les recettes conservées sont dans **Mon carnet privé**. Enregistrer avant de partager. La progression et les notes par étape restent gérées par la synchronisation de la préparation.
4. Dans **Partager**, saisir le surnom exact ou une adresse Google individuelle et vérifier l’adresse avant de confirmer. En cas d’homonymie, de surnom invisible ou absent, utiliser l’adresse. Le dossier « Mes recettes » entier est partagé, y compris les versions passées et futures et les éventuels fichiers ajoutés manuellement. Aucun courriel automatique. Le lecteur peut copier les recettes. Ne placer que des données fictives dans les dossiers d’essai.
5. Le lecteur connecté, autorisé et inscrit ouvre **Reçues**. Chaque personne apparaît une seule fois avec sa liste actuelle en lecture seule. La source est le dernier carnet complet. Les anciennes sauvegardes ne sont pas cumulées, ce qui évite de réintroduire des recettes supprimées. Chaque ligne non vide du carnet texte constitue une entrée. Les recettes sur plusieurs lignes ne sont pas encore des fiches structurées. **Actualiser les recettes reçues** recharge la liste.
6. **Partager → Retirer** coupe l’accès. Les copies déjà effectuées et les textes déjà affichés peuvent subsister chez le lecteur. **Actualiser les accès** resynchronise le relais, notamment après un changement externe. Retirer les lecteurs avant de se désinscrire. Une déconnexion laisse les partages en place.

## Connexion unique · Worker DEV `d1f30259-0f3d-4aa4-bbdb-3c8fbb3840c4`

Le parcours [OpenID Connect Google](https://developers.google.com/identity/openid-connect/openid-connect) fournit en une fenêtre l’identité et le droit Drive. Le retour HTTPS dédié efface le fragment. La fenêtre principale contrôle l’origine, la fenêtre et la correspondance de la demande. Le Worker vérifie la signature, le client, le compte et le nonce. Le navigateur vérifie la liaison avec le droit Drive et la concordance des comptes. Seule la preuve d’identité est envoyée au Worker. Les deux autorisations sont conservées ensemble dans le stockage chiffré existant, sauf en session éphémère. Le renouvellement reste nécessaire si Google expire ou révoque l’accès ou lors de la migration d’une ancienne session.

Sur PC, A et B ont accédé à leurs carnets respectifs avec une seule sélection Google. A a rechargé la recette et B a fermé puis rouvert son carnet sans deuxième identification. Le retrait précédent a été vérifié dans Reçues. Les 28 tests Node passent, y compris les refus de nonce et de compte incorrects. La simulation Chromium contrôle une seule demande aux trois largeurs.

Sur Android physique, le testeur a confirmé la connexion unique de B et la réouverture de **Mes recettes et partages** sans nouvelle identification. Un premier essai avait échoué avec `400 redirect_uri_mismatch`. L’adresse de retour enregistrée correspondait à celle du Worker. Le nouvel essai a réussi sans modification supplémentaire. La cause initiale reste indéterminée.

À la clôture, le PC a confirmé que A n’avait aucun lecteur, que la copie du relais avait été supprimée et que la liste de B était vide. Après retrait de l’inscription temporaire de B, la réouverture du carnet proposait à nouveau l’inscription. Les deux sessions PC ont été déconnectées. Les dossiers privés d’essai ont été conservés.

## Liste par personne · PC et Android

Sur l’ancienne présentation, B a confirmé sur Android son carnet et les deux sauvegardes reçues. Après retrait depuis le PC, B a confirmé le refus de lecture puis la liste vide après actualisation.

Sur le Worker DEV `87515247-3313-4284-b9f0-c0f4ac67b1bd`, le partage par surnom de A vers B affiche directement sur le PC de B un seul auteur et deux entrées, la tarte aux poires et le crumble. Le carnet de B conserve sa tarte aux pommes et son clafoutis. Deux auteurs, des révisions dans le désordre, une ancienne recette supprimée et une source en double ont été testés en simulation à 320, 390 et 1 366 px. Le testeur a confirmé la liste unique sur Android réel. Le partage a ensuite été retiré et la liste vide vérifiée sur PC.

## Qualification initiale du 31 décembre 2026

Deux comptes Google réels sur PC, dans l’interface principale du Worker DEV. Le second onglet utilise `/cuisine/?session=onglet` pour ne pas reprendre ni écraser la session mémorisée du premier. Cette première version demandait deux sélections Google. Voir les nouvelles vérifications ci-dessus.

| Vérification | Résultat observé |
| --- | --- |
| Espaces distincts | A retrouve poires et crumble, B pommes et clafoutis. Chaque note conserve son propre repère Android. |
| Partage par surnom | Le compte propriétaire retrouve le membre temporaire, obtient la confirmation de lecture seule puis retire l’accès. Deux recherches directes de B restent vides malgré le droit Google. |
| Reprise de session | Le chargement du bouton Google après reprise a été corrigé et vérifié sur A. |
| Partage par adresse avec relais | B ouvre la version 1 (tarte) puis la version 2 (tarte et crumble) dans Reçues, sans commande d’édition ni accès aux notes de A. |
| Retrait | L’ancien bouton de version refuse la lecture. Actualiser donne une liste vide chez B. A retrouve zéro lecteur et aucune copie active du relais. Inscription de B supprimée, comptes déconnectés. Originaux conservés. |

Version finale du Worker testée sur PC `8b2667a2-69db-401a-9038-5153efa61ea3`. Aucun changement de production.

## Fonctionnement et limites

- La construction Wrangler DEV de [l’accueil et du classement](ACCUEIL-DEV.md) exécute `node apercu/cuisine.mjs --accueil` depuis `developpement`. Elle extrait le script de la recette principale dans un fichier externe et ajoute la fenêtre DEV. Les ressources générées sont ignorées par Git. Aucun client de production copié. La commande de configuration DEV fournit uniquement les paramètres publics. Le cache hors ligne de la recette publique est désactivé sur ce parcours DEV.
- L’accès personnel [drive.file](https://developers.google.com/workspace/drive/api/guides/api-specific-auth) reste dans le navigateur. Google assure le droit lecteur nominatif. Le Worker vérifie l’identité Google de la session et les droits du registre. Le relais dans le Durable Object reçoit uniquement les versions de recettes et les identifiants du partage. La liste renvoie les métadonnées. Chaque lecture vérifie à nouveau le destinataire et le rôle actif des deux comptes. Un identifiant de partage seul ne suffit pas.
- La copie est remplacée après modification des recettes partagées ou actualisation explicite. Le retrait efface le relais de l’auteur, vérifie son absence, révoque le droit Drive puis recrée si nécessaire la vue des lecteurs restants. Un retrait directement dans Google Drive ne prévient pas le relais. Utiliser **Actualiser les accès** côté auteur. Les modifications depuis l’ancien tableau nécessitent aussi cette actualisation.
- Limites DEV à traiter avant tout élargissement : 100 000 octets par demande au relais, 100 lecteurs, carnet en texte libre et groupe Google de test restreint. Si le transfert échoue après création du droit Drive, retirer le lecteur ou réessayer l’actualisation. Prévoir une révocation automatique en cas de changement externe et une gestion de l’historique par lots avant production.
- Vérification locale avec `npm test`, `npm run verifier`, puis `python tests/cuisine.py` dans un environnement Playwright avec Chromium. Le test d’interface simule les services à 320, 390 et 1 366 px, dont la reprise après rechargement. Les tests de stockage et du Worker simulent les identités et les fichiers.
