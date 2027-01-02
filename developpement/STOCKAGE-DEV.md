# Google Drive personnel sur DEV

Sur [MesRecettes DEV](https://mesrecettes-dev.laurent-068.workers.dev/cuisine/), ouvrir **Tableau de bord → Mes recettes → Stockage Google Drive → Organiser ou vérifier mes dossiers**. Le premier passage copie les données. Les passages suivants relisent le catalogue, les fiches et les images sans créer de nouvelle version. Attendre le bilan avant de fermer la fenêtre.

## Organisation

```text
MesRecettes · Espace personnel DEV/
  Mes recettes/
    Tarte aux poires/
      Recette.json
      Miniature.webp
      0.1.webp
      0.2.webp
      2.1.webp
  Profil/
    Catalogue.json
```

Le dossier porte le titre de la fiche. Les photos sont facultatives. Dans l’éditeur, choisir Présentation ou une étape, puis une ou plusieurs images JPEG, PNG, GIF, WebP, AVIF ou HEIC/HEIF de 25 Mo au maximum chacune. Enregistrer avant de choisir un autre emplacement. Le navigateur produit des WebP de 1 600 pixels au plus sur le grand côté et une miniature de 224 pixels à partir de la première présentation. Conserver les originaux haute définition à part.

Le premier numéro désigne la présentation (0) ou le rang de l’étape. Le second commence à 1. La fiche conserve les identifiants des étapes et des photos. Un déplacement d’étape à texte inchangé conserve ses images. Éviter de réécrire et déplacer plusieurs étapes simultanément ou de permuter des textes identiques, car la saisie se fait encore ligne par ligne. Une étape illustrée dont la suppression laisserait une photo orpheline bloque l’enregistrement.

## Conservation et accès

- Les fichiers initiaux restent en place. Les titres sans contenu reçoivent une fiche minimale. Les fiches hors liste restent hors liste. Aucun dossier ni fichier initial n’est supprimé. Les versions précédentes du nouveau format sont conservées et occupent de l’espace.
- Le carnet utilise le catalogue pour la liste et lit le détail à l’ouverture. L’éditeur, la diffusion et la vérification peuvent relire toutes les fiches. Le classement personnel, les favoris, les notes et la progression gardent leurs propres fichiers et leurs clés existantes.
- La migration est volontaire sur chaque compte. Actualiser les anciens onglets avant de commencer. Après migration, la liste de titres du tableau de bord est en lecture seule. Utiliser le menu de création ou l’éditeur de la fiche. Un ancien client qui écrit encore au format précédent ne met pas à jour le catalogue.
- L’application contrôle le compte Google, la propriété, les parents et les accès directs avant la copie. Le dossier principal peut être déplacé dans un emplacement privé. Ne pas partager les dossiers directement dans Drive. Les photos restent privées et les fiches secrètes sont exclues de la diffusion.
- Chaque nouvelle fiche et image est relue avant l’écriture du catalogue. Le catalogue est ensuite relu. En cas d’interruption avant sa création, l’ancien état reste la référence. Des copies intermédiaires peuvent subsister. Relancer la vérification. Si deux catalogues concurrents ont le même numéro, conserver les deux et examiner les versions avant toute intervention. Aucune fusion automatique.
- Cette organisation ne déplace ni les recettes reçues, ni les recettes publiques de démonstration, ni les données de production. Avant une éventuelle publication distincte, prévoir l’inclusion de stockage.js dans le générateur et vérifier le cloisonnement des environnements. Le générateur reste inchangé.

## Qualification

Les 48 tests automatisés passent, dont la migration avec secrets et titres seuls, la reprise après interruption, le refus d’une écriture périmée, les photos simulées, la lecture légère, le blocage des anciens partages Drive, la détection d’une photo altérée ou d’un catalogue à la corbeille et la séparation des comptes. Les essais du carnet dans Chrome avec services simulés passent à 320, 390 et 1 366 pixels. Ces largeurs ne valent pas un test sur Android physique.

### Essais avec les deux comptes Google réels sur PC

- User A avait deux titres. Le premier passage a créé le catalogue 1 et vérifié les deux fiches. Le second a relu la même version. Les deux titres sont restés identiques. La tarte a conservé son classement Buffet DEV / Froid DEV et sa signature a changé après modification du surnom.
- User B avait un carnet vide. Le catalogue 1 a été vérifié vide, sans les fiches privées de A. La fiche secrète « DEV · Granité de citron B » reste dans son Drive pour les prochains essais. Le logo public du projet a servi d’image témoin pour la présentation puis pour l’étape 2. Le catalogue 3 relu contient une fiche, deux images et une miniature.
- Le premier affichage des images était bloqué par la politique du site. La correction utilise des WebP intégrés à la page sans changer les permissions. Après rechargement, les trois images ont été décodées, avec une largeur naturelle de 192 pixels chacune. Le placement dans l’étape 2 et les deux textes ont été vérifiés.
- L’essai réel a porté sur un PNG. Cet essai précède la prise en charge des GIF animés décrite ci-dessous. Les fichiers sources de l’utilisateur restent inchangés.

### Identité et signatures

Dans **Profil → Affichage du compte**, le surnom vient du registre. Le modifier puis choisir **Enregistrer le surnom**. Le choix de la photo, du surnom ou de « Mon Compte » pour le bouton reste indépendant. Le serveur vérifie l’unicité à l’inscription et à chaque changement, en ignorant la casse et les espaces extérieurs après normalisation Unicode NFC. La limite est de 32 caractères. Sur les comptes réels, le champ présentait bien User A puis User B. Le serveur a refusé User A pour B avec « Ce surnom est déjà pris ». Après réouverture, B conservait User B.

Le registre attribue à chaque inscription un UUID immuable dont il vérifie l’unicité. Un changement de surnom conserve cet identifiant. Une nouvelle inscription après désinscription reçoit un nouvel identifiant. Les nouvelles invitations aux membres enregistrés suivent leur UUID. Les anciennes invitations et celles envoyées avant inscription restent liées à l’adresse. Les auteurs de fiches et de notes restent associés côté serveur à leur identité Google vérifiée. Le surnom est résolu à la lecture des fiches, liens et notes, sans modification des droits ni des versions. Les lecteurs voient les signatures actualisées à la prochaine lecture ou actualisation des notes. Les copies exportées ne changent pas.

Le changement de signature d’une ancienne note, le lien existant, la reprise d’un surnom par un tiers, l’unicité à l’inscription et les changements d’adresse ont été testés en simulation. Aucun nouveau partage réel, aucune modification de production et aucun essai sur appareil Android physique pour ce lot.

## Importation automatique des images sur DEV

Dans une fiche personnelle organisée, ouvrir **Ma fiche** ou **Fiche secrète**, puis **Ajouter des photos privées**. Choisir la présentation ou une étape et sélectionner les fichiers originaux. Une fois la conversion terminée, MesRecettes enregistre le résultat dans Drive et en vérifie les octets. Les originaux restent sur l’appareil.

| Entrée | Rendu dans la fiche |
| --- | --- |
| JPEG, JPG, PNG, WebP, AVIF | WebP fixe, avec correction de l’orientation par le navigateur |
| HEIC, HEIF | Photo principale fixe pour les variantes compatibles. Décodage local de secours si nécessaire |
| GIF fixe ou animé | WebP fixe ou animé. Les durées, boucles et zones transparentes sont reprises |

Seul le GIF est prévu pour importer une animation. Les autres formats passent par une image fixe. La miniature est toujours fixe, y compris pour un GIF. Aucun agrandissement. Le grand côté est limité à 1 600 pixels dans la fiche et à 224 pixels dans le carnet. Le réglage de qualité de l’encodeur est de 0,87. Le navigateur traite chaque fichier séparément dans un worker, sans service de conversion externe.

Limites par fichier de 25 Mo à l’entrée, 50 mégapixels et 20 000 pixels par côté, moins de 8 Mo après conversion. Une sélection ne peut pas dépasser 32 Mo de médias convertis hors miniatures. Pour une animation, la limite est de 500 images, 10 mégapixels par image et 180 millions de pixels cumulés. La conversion s’arrête après 90 secondes par fichier. En cas d’échec, le formulaire reste ouvert. Réduire la taille, raccourcir l’animation ou importer en plusieurs fois. Une animation trop volumineuse est refusée au lieu de perdre son mouvement.

### Vérifications

- PC, site DEV et Drive réel de User B. Le GIF du disque a été ajouté à l’étape 1 du granité secret. Après rechargement, la fiche a affiché le WebP de 280 × 96 pixels dans les trois positions successives. La présentation, la miniature et l’étape 2 ont conservé leurs images. Cette fiche fictive reste disponible pour la qualification.
- Chrome et Firefox sur PC, avec une seconde passe au format mobile Pixel 7. Les six familles ont été converties et décodées par Pillow. Un JPEG orienté a été redressé. Le GIF de 2 400 × 1 200 a conservé deux images à 1 600 × 800. Contrôles supplémentaires sur les durées, la transparence, la restauration, l’effacement, la lecture unique et les boucles finies et infinies. Les entrées invalides et trop grosses ont été refusées.
- Les 48 tests Node et le parcours du carnet à 320, 390 et 1 366 pixels passent.
- Sur Android physique, ouvrir [Essai des images](https://mesrecettes-dev.laurent-068.workers.dev/essai-images) dans Chrome sans connexion. Vérifier « 4 sur 4 réussis », puis le disque rouge à gauche, orange au centre et vert à droite en boucle. Le sélecteur permet aussi d’essayer une image locale sans enregistrement. Pour la relecture depuis Drive, ouvrir le granité avec B et vérifier les deux étapes. Le premier essai Android a validé JPEG, PNG et WebP, puis échoué sur le GIF. Le même message a été reproduit dans Firefox sur PC. Le contrôle par createImageBitmap refusait le WebP animé alors que son affichage dans une balise image fonctionnait. La page corrigée vérifie maintenant le nombre de trames puis le chargement réel de l’image comme dans la fiche. Le contrôle des miniatures reste indépendant. Après rechargement sur le même appareil Android physique, l’utilisateur a confirmé les quatre contrôles réussis et le disque en mouvement en boucle. Le test Android était local, sans connexion ni écriture Drive. La relecture de l’animation depuis le Drive de B a été contrôlée sur PC.

### Reproduction technique

Dans developpement, exécuter npm ci puis node apercu/cuisine.mjs --accueil. Les dépendances locales omggif 1.0.10 (MIT) et libheif-js 1.23.7 (LGPL) sont copiées au moment de la construction avec les mentions de licence. Les sources sont disponibles dans [omggif](https://github.com/deanm/omggif) et [libheif-js](https://github.com/catdad-experiments/libheif-js). Le décodeur HEIF est chargé uniquement en cas de besoin. Pour les tests, installer Playwright Python, Pillow avec WebP animé et AVIF, et pillow-heif. Définir CHROMIUM sur le chemin du navigateur Chrome. Exécuter npm test, python tests/images.py et python tests/cuisine.py. Pour Firefox, installer le navigateur avec python -m playwright install firefox puis relancer tests/images.py avec TEST_FIREFOX=1. Les tests Python utilisent des données synthétiques sans accès à Google.
