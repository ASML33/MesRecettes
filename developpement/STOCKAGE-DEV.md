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

Les 46 tests automatisés passent, dont la migration avec secrets et titres seuls, la reprise après interruption, le refus d’une écriture périmée, les photos simulées, la lecture légère, le blocage des anciens partages Drive, la détection d’une photo altérée ou d’un catalogue à la corbeille et la séparation des comptes. Les essais du carnet dans Chrome avec services simulés passent à 320, 390 et 1 366 pixels. Ces largeurs ne valent pas un test sur Android physique.
