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

Le dossier porte le titre de la fiche. Les photos sont facultatives. Dans l’éditeur, choisir Présentation ou une étape, puis une ou plusieurs images JPEG, PNG ou WebP de 25 Mo au maximum chacune. Enregistrer avant de choisir un autre emplacement. Le navigateur produit des WebP de 1 600 pixels au plus sur le grand côté et une miniature de 224 pixels à partir de la première présentation. Conserver les originaux haute définition à part.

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
- L’essai réel a porté sur un PNG. Les formats acceptés sont JPEG, PNG et WebP. Les GIF ne sont pas acceptés. La conversion par canevas produit des images fixes. Les fichiers sources de l’utilisateur restent inchangés.

### Identité et signatures

Dans **Profil → Affichage du compte**, le surnom vient du registre. Le modifier puis choisir **Enregistrer le surnom**. Le choix de la photo, du surnom ou de « Mon Compte » pour le bouton reste indépendant. Le serveur vérifie l’unicité à l’inscription et à chaque changement, en ignorant la casse et les espaces extérieurs après normalisation Unicode NFC. La limite est de 32 caractères. Sur les comptes réels, le champ présentait bien User A puis User B. Le serveur a refusé User A pour B avec « Ce surnom est déjà pris ». Après réouverture, B conservait User B.

Le registre attribue à chaque inscription un UUID immuable dont il vérifie l’unicité. Un changement de surnom conserve cet identifiant. Une nouvelle inscription après désinscription reçoit un nouvel identifiant. Les nouvelles invitations aux membres enregistrés suivent leur UUID. Les anciennes invitations et celles envoyées avant inscription restent liées à l’adresse. Les auteurs de fiches et de notes restent associés côté serveur à leur identité Google vérifiée. Le surnom est résolu à la lecture des fiches, liens et notes, sans modification des droits ni des versions. Les lecteurs voient les signatures actualisées à la prochaine lecture ou actualisation des notes. Les copies exportées ne changent pas.

Le changement de signature d’une ancienne note, le lien existant, la reprise d’un surnom par un tiers, l’unicité à l’inscription et les changements d’adresse ont été testés en simulation. Aucun nouveau partage réel, aucune modification de production et aucun essai sur appareil Android physique pour ce lot.
