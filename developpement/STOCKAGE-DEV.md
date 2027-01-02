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

Le dossier porte le titre de la fiche. Les photos sont facultatives. Dans l’éditeur, choisir Présentation ou une étape, puis une ou plusieurs images JPEG, PNG, GIF, WebP, AVIF ou HEIC/HEIF de 25 Mo au maximum chacune. On peut remplir plusieurs galeries avant de valider la fiche. Le navigateur produit des WebP de 1 600 pixels au plus sur le grand côté et une miniature de 224 pixels à partir de la première présentation. Conserver les originaux haute définition à part.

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

Dans une fiche personnelle organisée, ouvrir **⋯ → Modifier**, puis **Ajouter des photos privées**. Choisir la présentation ou une étape et sélectionner les fichiers originaux. Une fois la conversion terminée, MesRecettes enregistre le résultat dans Drive et en vérifie les octets. Les originaux restent sur l’appareil.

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

## Galeries, impression et création assistée sur DEV

### Lire et imprimer

La présentation et chaque étape illustrée ont une galerie indépendante. Utiliser les vignettes, les flèches ou le balayage, puis toucher la photo pour l’agrandir. Les images du carnet privé sont lues à la demande. Les liens de partage existants restent textuels. Une photo ajoutée au Drive privé ne devient pas publique.

Dans **Partager → Imprimer**, le titre et la préparation sont obligatoires. La description, les ingrédients, les ustensiles, les mesures et la présentation sont cochés quand ils existent. La première photo de présentation est présélectionnée. Cocher « Images des étapes » pour choisir les vues à placer auprès de chaque étape. Les images animées sont figées sur papier. La sélection est propre à cette impression.

### Créer une recette

1. Choisir **Créer une recette → Manuellement** pour saisir la fiche, ou **Avec IA** pour partir d’un document existant.
2. En mode assisté, choisir « Fiche et photos », « Fiche seule » ou « Photos seules ». Modifier, copier ou rétablir le texte. Enregistrer explicitement les changements pour les retrouver dans le dossier Profil du Drive privé du compte. Les trois modèles personnalisés occupent ensemble au maximum 14 000 caractères de JSON.
3. Dans une IA externe capable de fournir un ZIP, joindre le document et le prompt. Seul l’utilisateur transmet les éléments qu’il décide de confier à ce service. MesRecettes ne contacte aucun modèle.
4. Importer le ZIP dans MesRecettes. Pour des photos seules, choisir la fiche à compléter. Le stockage par dossiers doit être actif pour les photos. Si nécessaire, utiliser **Tableau de bord → Stockage Google Drive**.
5. Relire le brouillon, les étapes et le classement. Retirer les photos inutiles dans les galeries. Le poids annoncé concerne les nouvelles images converties hors miniature. Corriger le titre avant enregistrement, car il est ensuite verrouillé comme dans la saisie manuelle. Enregistrer pour créer la fiche personnelle, secrète par défaut. Les catégories manquantes sont créées lors de la validation. Le contenu reste modifiable dans le carnet. Une étape illustrée ne peut pas être supprimée en laissant ses images orphelines.

### Format d’échange

Un ZIP standard sans mot de passe par recette, avec les fichiers à la racine. Recette.json en UTF-8 peut être accompagné de 0.1.jpg, 0.2.jpg pour la présentation, 1.1.jpg pour la première étape, etc. Les photos seules sont ajoutées à la suite des photos existantes. Extensions JPEG, PNG, GIF, WebP, AVIF et HEIC/HEIF. Le contenu réel détermine le décodeur.

```json
{
  "titre": "Granité de poire",
  "description": "Un dessert glacé.",
  "categorie": "Desserts",
  "sousCategorie": "Glaces",
  "ingredients": "2 poires\n1 citron",
  "ustensiles": "Mixeur",
  "mesures": "",
  "infos": {"personnes": 2, "minutes": 180, "difficulte": "Facile"},
  "etapes": [
    {"phase": "Préparation", "titre": "Mixe les fruits", "ingredients": ["2 poires", "Le jus de 1 citron"], "instruction": "Mixe les poires avec le jus du citron."},
    {"phase": "Congélation", "titre": "Forme les cristaux", "ingredients": [], "instruction": "Congèle en grattant régulièrement."}
  ]
}
```

Les anciens ZIP contenant des étapes en texte simple restent acceptés. Dans les deux modèles IA avec JSON, chaque étape reçoit sa propre liste de quantités. Ne pas répéter le total lorsqu’un ingrédient est réparti entre plusieurs étapes. Garder le nom seul si la quantité est inconnue. Les prompts personnalisés restent inchangés.

En création ou modification, saisir une consigne par ligne. Compléter le repère facultatif (80 caractères), le titre (140 caractères) et les quantités de chaque étape (une ligne par ingrédient, 60 lignes maximum, 240 caractères par ligne et 2 500 au total). Chaque étape conserve ses détails avec son groupe de photos. Les totaux restent saisis séparément. Le stockage conserve le tableau de consignes et ajoute le tableau facultatif `detailsEtapes` dans le même ordre. Les détails apparaissent sur la fiche, dans le guide et dans la préparation imprimée. Ils suivent les partages autorisés de la recette. Aucune quantité ne se déduit automatiquement pour les anciennes fiches.

Titre et 1 à 100 étapes requis pour une nouvelle fiche. Catégorie et sous-catégorie facultatives. Difficulté vide, Facile, Moyenne ou Technique. Les identifiants, les droits et la visibilité ne sont jamais repris du JSON. ZIP de 50 Mo maximum, 65 entrées, 80 Mo décompressés, 128 ko de JSON, 25 Mo par image et 32 Mo par lot après conversion. Contrôle du format, des doublons, des tailles et du CRC avant la conversion. Le ZIP et les originaux ne sont pas envoyés à Drive. Les WebP retenus, la miniature et les révisions des données occupent de la place dans Drive. Aucune recette personnelle ne s’ajoute à GitHub. Le décompresseur fflate est généré à partir des dépendances du projet et chargé uniquement à la sélection du ZIP.

### Qualification

Après la construction décrite plus haut, exécuter aussi python tests/galeries.py. Sur PC, Chrome à 320, 390 et 1 366 pixels a vérifié la navigation indépendante, le zoom, les cases et le rendu PDF avec exactement la deuxième photo de présentation et la deuxième photo de l’étape 1. Sur [la démonstration DEV](https://mesrecettes-dev.laurent-068.workers.dev/cuisine/galeries), l’utilisateur a confirmé les galeries et ces deux photos dans l’aperçu Android réel. Aucun compte n’est nécessaire pour la démonstration. La validation Android concerne les galeries et l’impression. Les essais ZIP et prompts utilisent Drive simulé sur PC.

Les 52 tests Node passent. Le parcours du carnet passe aux trois largeurs indiquées avec création manuelle, enregistrement et relecture du prompt, import mixte, correction du brouillon, exclusion d’une image, classement, lecture après validation, fiche seule, ajout de photos seules et refus d’un titre en double ou de JSON invalide sans modification du carnet simulé.

Sur un exemple de six JPEG, Chrome a mesuré 404 036 octets avant conversion, 259 266 pour les WebP et 9 418 pour la miniature. Le total de 268 684 octets exclut le texte et les révisions. Le gain varie selon les images.

### Partage depuis la fiche et impression

La fiche personnelle non secrète ouverte depuis le carnet donne accès aux mêmes commandes de partage que sa ligne. Les invitations et liens portent sur la dernière version enregistrée. Une fiche secrète reste protégée et une fiche reçue sans lien ne peut pas être rediffusée par son lecteur. Les fiches avec lien disposent de la copie, de l’e-mail, de WhatsApp, de Facebook et du partage système si disponible. La démonstration partage uniquement sa propre adresse.

L’imprimante et le contour du bouton sont rouges. La case « Description de la recette » apparaît si le texte existe. Elle est cochée à l’ouverture. Sur PC aux trois largeurs, tests avec et sans description sur l’entremets et la démonstration, contrôle des liens et du menu du propriétaire en simulation, sans envoi externe.

### Reprise Google sur navigateur mobile

Sur DEV, en cas de perte de la fenêtre d’origine, le retour utilise un canal temporaire de même origine propre à la tentative de connexion. Il conserve les contrôles du compte Drive et de la réponse Google. Un navigateur intégré dont le stockage est isolé peut nécessiter de recommencer directement dans Firefox ou Chrome. Le bouton de reprise permet de choisir le compte. Une erreur de reprise ne doit plus être effacée par la préparation automatique du panneau.

Chrome et Firefox sur PC ont réussi le retour sans fenêtre parente, une expiration simulée (401), un refus simulé (403) avec message persistant et la reconnexion. Le parcours du carnet passe aux trois largeurs. À 390 pixels, la progression est restée à l’étape 12. Vérification sur Firefox Android physique à distinguer de ces essais simulés.

### Reprise après remplacement du dossier de synchronisation DEV

Le message « Ton dossier d’origine est introuvable » signifie que l’identifiant retenu par ce navigateur est absent de la liste des dossiers actifs du compte. Cela peut arriver après la désinscription avec mise à la corbeille sur un autre appareil. Un déplacement ordinaire conserve l’identifiant.

Sur DEV, MesRecettes interroge directement l’ancien identifiant. Si le dossier est encore actif, il reste prioritaire. Après une réponse 404 ou une mise à la corbeille confirmée, la reprise exige un unique dossier DEV privé appartenant au compte, un profil et des documents de progression valides. Une seconde lecture contrôle le choix. Aucun nouveau dossier de remplacement n’est créé lors de cette récupération. La progression et le filtre Drive servent de référence. Les notes, ingrédients et progressions locales qui diffèrent sont proposés dans « Comparer les versions ». Ne pas vider les données du navigateur. Les arbitrages existants sont conservés. Une erreur de lecture ou un choix ambigu suspend la reprise.

Avec Drive simulé sur Firefox PC, les cas absent, incomplet, multiple et partagé ont été refusés. Avec un dossier valide, la note locale est restée à comparer et le contenu Drive simulé est resté inchangé avant décision. Le contrôle sur le téléphone réel de B reste distinct.

### Import ZIP réel sur Android B

La reprise du carnet a été confirmée sur Android avec le granité et ses trois photos. Après création de « DEV ZIP B - Poires », les six images étaient absentes du premier affichage. L’utilisateur a confirmé leur présence après fermeture, actualisation et réouverture sans nouvel import. Le ZIP contenait bien 0.1 à 0.3, 1.1 à 1.2 et 2.1 en JPEG.

L’événement de fermeture différé de l’éditeur pouvait arrêter le chargement des galeries de la fiche suivante dans la même boîte de dialogue. Le suivi des galeries est désormais propre à la fiche courante. Sur PC, reproduction trois fois avant correction puis contrôle des six images converties à chaque réouverture immédiate sur Chrome et Firefox isolés avec le ZIP de B et les images en mémoire. Les tests de galeries et impression passent aux trois largeurs. Ce contrôle local est distinct de la relecture depuis le PC du carnet réel et du premier affichage sur Android après correction.

## Gérer les galeries privées sur DEV

Sur une fiche utilisant le stockage par dossiers, la création manuelle, le ZIP et la modification proposent le même éditeur après la préparation. Chaque étape occupe une ligne dans la préparation. Quitter ce champ pour actualiser les groupes.

- Utiliser **+ Ajouter** dans une galerie pour sélectionner une ou plusieurs images. Les choix de prise de vue dépendent du navigateur et de l’appareil.
- Glisser la poignée sous la vignette sur la position voulue. Sur écran tactile, maintenir la poignée avant de glisser. Pour les étapes éloignées, toucher la photo, choisir la galerie puis sa position et toucher **Déplacer** ou **Copier**. Sur PC, Ctrl pendant le dépôt effectue aussi une copie.
- Toucher une vignette pour voir la photo agrandie. **Supprimer** retire la photo du brouillon. **Annuler le retrait** restaure le dernier retrait. Les retraits successifs peuvent être annulés dans l’ordre inverse.
- Si une étape avec photos est retirée, ses photos restent à part. Les réaffecter ou les retirer avant de valider. Lors de modifications simultanées du texte et de l’ordre, vérifier les groupes avant de sauvegarder, en particulier si plusieurs étapes portent le même texte.
- **Enregistrer la fiche** applique les modifications. Fermer sans enregistrer abandonne le brouillon. Aucune opération manuelle dans Drive n’est nécessaire.

### Rangement et conservation

La couverture est la première photo de présentation. Les fichiers actifs sont nommés 0.1.webp, 0.2.webp, puis X.1.webp, X.2.webp pour chaque étape X, sans trou dans la numérotation. Une photo déplacée conserve son identifiant et son contenu. Les lectures pour afficher les vignettes ne modifient pas les fichiers. Une copie reçoit un identifiant et un fichier supplémentaires, avec les mêmes octets WebP. Les animations restent animées. Le changement de couverture produit une nouvelle miniature. Sans présentation, la fiche perd sa miniature active.

Les anciennes versions restent récupérables. Après publication et relecture du catalogue, les photos retirées de la fiche sont renommées Archive.<identifiant>.webp dans son dossier privé. Les anciennes miniatures sont aussi conservées. Cela ne libère pas d’espace dans Drive. En cas d’interruption pendant les renommages, les références du catalogue utilisent les identifiants des fichiers et restent indépendantes de leur nom.

### Prompts pour l’IA externe

Les modèles « Fiche et photos » et « Photos seules » demandent une vérification visuelle de chaque image. Seul le résultat terminé est admis en présentation, avec la meilleure vue en premier. La deuxième image de l’étape 3 se nomme par exemple 3.2.png. Une galerie sans photo pertinente reste vide. Les images ambiguës sont à signaler hors du ZIP. Le modèle « Fiche seule » conserve uniquement Recette.json. Les trois modèles précisent les limites et le contrôle de l’archive. Les prompts privés déjà personnalisés restent inchangés. Pour consulter les nouvelles consignes, utiliser **Rétablir le modèle** puis ne sauvegarder que si le texte convient.

### Qualification

Exécuter npm test puis, après construction DEV, python tests/photos.py, python tests/galeries.py et python tests/cuisine.py. Avec TEST_FIREFOX=1, tests/photos.py utilise le Firefox isolé de Playwright. Les 55 tests Node passent, dont la réorganisation dans Drive simulé, la conservation des identifiants, le remplacement de couverture, la copie, l’archivage et le refus d’une photo étrangère. Chrome et Firefox sur PC ont validé l’éditeur à 320, 390 et 1 366 pixels. Chrome à 390 pixels a aussi simulé l’appui long tactile. Vérification du PDF aux trois largeurs.

Sur [la page d’essai mobile](https://mesrecettes-dev.laurent-068.workers.dev/cuisine/galeries?edition=1), sans compte, permuter les deux premières vues, déplacer une présentation vers l’étape 2, copier une photo de cette étape dans la première puis retirer la copie. Le résultat local attendu est 2 / 2 / 2. Recharger pour réinitialiser. Cette démonstration ne touche pas à Drive. Le test local sur Android physique est confirmé avec deux photos par galerie.

### Comparaison des photos sur deux appareils

Ouvrir [le contrôle DEV](https://mesrecettes-dev.laurent-068.workers.dev/cuisine/?controlePhotos=1) avec le même compte sur les deux appareils. Ouvrir la fiche personnelle d’essai depuis le carnet. Le contrôle relit le catalogue, les noms et le contenu sur Drive. Il affiche la révision, le nombre de photos par galerie et les 12 premiers caractères hexadécimaux du SHA-256 de chaque fichier. Ces repères restent dans la page. Fermer puis actualiser le carnet si la révision a changé.

Pour une fiche de test en 3 / 2 / 1, déplacer la troisième présentation à la fin de l’étape 2 sur un seul appareil. Enregistrer, actualiser et rouvrir sur les deux. Vérifier la révision commune, le passage à 2 / 2 / 2 et la conservation des six empreintes. Celle de 0.3.webp doit se retrouver sur 2.2.webp, les cinq autres restant à leur place. Le test automatisé reproduit ce scénario avec deux clients simulés et refuse une lecture périmée. Sur le compte réel B, PC et Android ont affiché les six mêmes empreintes en révision 5. Après déplacement sur PC, la relecture Drive a confirmé la révision 6, la renumérotation attendue et les six empreintes conservées. La fiche est restée secrète. Sur Android, la spatule a été reconnue au bon emplacement.

Une actualisation du carnet pouvait interrompre le bilan sur PC et Android. Les deux inventaires Drive du bilan utilisent désormais le signal de session comme les lectures des fichiers. Un test reproduit l’annulation de la liste pendant le contrôle et vérifie aussi l’arrêt à la déconnexion. Après correction, le premier affichage sur PC avec B a confirmé la révision 6 et les six empreintes sans actualisation manuelle du carnet. Après actualisation sur Android avec B, le bilan s’est affiché sans erreur. Les six noms et empreintes affichés correspondent à ceux du PC en révision 6. Les trois galeries comptent chacune deux photos. La spatule est passée de `0.3.webp` à `2.2.webp` avec la même empreinte abrégée `c7fcb78e00fc`. Les cinq autres photos ont conservé leur nom et leur empreinte. Le déplacement sur PC et la relecture sur Android après actualisation sont validés sur DEV.

### Retour Android vers PC sur le compte B

Après déplacement de la spatule sur Android et enregistrement, la fiche restée ouverte sur PC affichait encore la révision 6. À la réouverture, le bilan a demandé d’actualiser le carnet. Après un clic sur ↻, la lecture Drive sur PC a confirmé la révision 7 et la répartition 3 / 2 / 1. La spatule est visible en troisième position dans la présentation. Le fichier `2.2.webp` est redevenu `0.3.webp` avec la même empreinte abrégée `c7fcb78e00fc`. Les six noms et empreintes correspondent à la révision 5. La fiche est restée secrète dans Test → Desserts.

Ce premier essai Android vers PC nécessitait une actualisation manuelle. Les essais suivants avec sept photos ont validé l’actualisation automatique.

### Actualisation du carnet personnel et filtre des recettes secrètes

Sur DEV, le carnet au premier plan consulte les métadonnées Drive toutes les 30 secondes, au retour dans l’onglet, à la reprise du réseau et au retour du focus. Un contrôle sans changement ne télécharge ni photos ni fiches. En cas de changement du catalogue, des favoris ou du classement, le carnet relit les données personnelles. Il garde la recherche, la rubrique et la limite de pagination. Il met à jour la fiche personnelle ouverte en lecture seule. La mise à jour attend pendant l’édition, une saisie ou une autre fenêtre de dialogue. Le délai réel comprend les échanges réseau. Le bouton ↻ reste disponible. Les recettes reçues d’autres propriétaires gardent leur mécanisme de relecture distinct.

Un cadenas violet signale les fiches secrètes sur les vignettes du propriétaire. La rubrique « Recettes secrètes », placée après « Mes recettes », sélectionne ces seules fiches et se combine avec la catégorie et la recherche. Son choix utilise la même préférence Drive que les autres rubriques. Les droits et règles de diffusion restent inchangés.

**Contrôles automatisés.** Les 55 tests Node passent, y compris les deux sens de déplacement avec deux clients Drive simulés, le contrôle des six empreintes et le rejet de l’écriture depuis une version périmée. Chrome avec données simulées à 320, 390 et 1 366 pixels a vérifié le cadenas, le filtre et la mise à jour d’une fiche ouverte au retour dans l’onglet.

**Compte réel B.** Sur PC, le filtre a isolé les deux recettes secrètes du carnet DEV avec le cadenas sur chaque vignette. La fiche de test Poires a été ouverte en lecture en révision 7 (3 / 2 / 1). Le déplacement a été confirmé côté Android. Sur PC, Drive était en pause et la révision 7 restait affichée. La reconnexion a permis de relire la révision 8 (2 / 2 / 2). Cette première lecture ne valide pas à elle seule une actualisation automatique.

**Android vers PC avec sept photos.** Après ajout d’une quatrième présentation sur le PC, le contrôle Drive a établi la révision 9 (4 / 2 / 1). La fiche est restée ouverte sur le PC pendant le déplacement de la spatule sur Android. Au retour de Chrome au premier plan, le bilan est passé à la révision 10 (3 / 2 / 2), sans réouverture de la fiche ni clic sur ↻. Les sept empreintes abrégées sont conservées. La spatule est passée de `0.3.webp` à `2.2.webp` et la nouvelle image de `0.4.webp` à `0.3.webp`. Ce test valide la réception automatique au retour au premier plan, sans isoler le déclenchement par la minuterie.

**PC vers Android avec sept photos.** La fiche était ouverte sur Android sans bilan technique visible. Sur le PC, la spatule a été remise en troisième position et la fiche enregistrée en conservant le statut secret et le classement Test → Desserts. La relecture Drive sur PC a confirmé la révision 11 (4 / 2 / 1). Les sept noms et empreintes abrégées correspondent à la révision 9, y compris la spatule en `0.3.webp` et la nouvelle image en `0.4.webp`. Sur Android, l’utilisateur a confirmé que la fiche ouverte est passée automatiquement de 3 / 2 / 2 à 4 / 2 / 1 dans le bon ordre, sans réouverture ni actualisation manuelle. La vérification sur Android était visuelle. Les empreintes de cette dernière révision ont été contrôlées sur PC.

**Qualification DEV clôturée.** Avec le compte Google réel B et une session Drive active, la fiche secrète « DEV ZIP B - Poires » s’est actualisée dans les deux sens. La révision 11 rétablit l’ordre initial des sept photos, nouvelle image comprise. Aucun déploiement en production.
