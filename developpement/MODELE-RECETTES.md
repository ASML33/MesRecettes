# Une fiche de recette adaptable

Étude de conception · Proposition à valider avant de construire l’éditeur définitif

## Recommandation

Conserver la présentation de l’entremets pour toutes les recettes. Un verre de cocktail se prépare avec la même logique qu’une pâtisserie. Le nombre de sections, les unités et les outils changent. L’auteur commence par écrire sa recette sans choisir de modèle. Il ajoute des détails au moment où il en a besoin.

Garder le menu composé à part si l’utilisateur veut réunir plusieurs fiches indépendantes. La présentation, les photos et le partage peuvent reprendre les mêmes composants.

## Choix possibles

| Approche | Intérêt | Limite | Décision proposée |
|---|---|---|---|
| Fiche fixe intégrale | Même ordre partout | Beaucoup de champs inutiles pour un cocktail | Écarter |
| Modèle par famille culinaire | Formulaire spécialisé | Une pizza sucrée, une glace en cocktail ou une sauce réutilisée rentrent mal dans une seule famille | Écarter |
| Fiche libre avec blocs à déplacer | Liberté maximale | Saisie longue, navigation et impression imprévisibles | Réserver le déplacement aux étapes et aux groupes |
| Fiche unique à rubriques facultatives | Lecture et apprentissage communs, saisie courte | Demande des réglages de calcul explicites | Retenir |
| Préréglages sur la fiche commune | Accélère la saisie répétée | Trop de choix lors de la première création | Ajouter plus tard si utile, par exemple « Reprendre la structure de cette fiche » |

Changer une catégorie personnelle ou reclasser une recette reçue ne change jamais la mise en page, les unités ou le contenu de l’auteur.

## Parcours le plus court

1. **Créer une recette** ouvre une page avec le titre, les ingrédients et la première étape. L’auteur peut coller une liste ou écrire une ligne à la fois. Un brouillon peut commencer avec un titre seul. Pour terminer, demander le titre et au moins une étape.
2. **Ajouter** propose une description, des photos ou des détails. La commande reste près du contenu concerné. Dans une étape, elle propose une photo, un minuteur ou un conseil.
3. **Aperçu** montre exactement la fiche du lecteur. **Enregistrer** conserve la fiche privée par défaut. Expliquer qui pourra la lire avant d’activer un partage. Garder les brouillons hors des partages.
4. **Après enregistrement**, retrouver la fiche dans Mes recettes. Proposer le classement à la création ou via le bouton ⋯. Le bouton du carnet et le menu du compte ouvrent le même éditeur.

La sauvegarde automatique du brouillon, l’ajout de photos et les blocs avancés restent à construire. Sur DEV, le formulaire actuel enregistre le titre, la description facultative, les personnes, la durée, la difficulté, les ingrédients, les étapes et la confidentialité.

## Présentation et navigation

- **En-tête** avec titre, description, photo principale et auteur. Garder la charte de l’entremets, les icônes de durée, difficulté et quantité et le bouton Pas à pas. Conserver une miniature unique dans la liste du carnet.
- **Sommaire** dans l’ordre Ingrédients, Ustensiles, Mesures, Préparation. N’afficher que les sections renseignées. Si seule la préparation existe, ouvrir directement celle-ci.
- **Ingrédients** à cocher avec quantité, unité et nom. Autoriser du texte libre, les quantités « au goût » et le regroupement par composant. Une liste simple ne demande aucun titre de groupe.
- **Ustensiles** pour le matériel. **Mesures** pour les pesées par composant, dimensions, capacités ou repères utiles. Ne pas répéter la liste des ingrédients.
- **Préparation** avec instructions, titres facultatifs, conseils, médias et zéro, un ou plusieurs minuteurs par étape. Grouper par phase ou jour uniquement si nécessaire.
- **Fin de fiche** facultative pour le service, la conservation et les variantes. Garder la signature de l’auteur. Conserver progression, notes privées et cases cochées séparément pour chaque lecteur.
- **Discussion** générale ou attachée à une étape. Conserver les règles de lecture et de modération actuelles. La galerie n’intègre jamais une photo privée ajoutée dans une note.

## Épreuve par cas d’usage

| Exemple | Quantité de référence | Options réellement utiles |
|---|---|---|
| Salade, tartine, amuse-bouche | Personnes ou pièces | Une étape possible, sans cuisson ni matériel |
| Soupe, velouté, smoothie | Portions ou litres | Capacité du récipient, cuisson et mixage |
| Rôti, volaille | Personnes ou poids | Poids de référence, matériel, température, repos |
| Poisson, cuisson vapeur | Filets ou portions | Épaisseur, repère de cuisson, minuteur |
| Plat mijoté ou cuisson lente | Personnes | Préparation active, cuisson, maintien ou repos |
| Pâtes et accompagnement | Portions | Deux cuissons simultanées, plusieurs minuteurs |
| Pizza | Pizzas | Pâtons, diamètre, temps de pousse, garniture |
| Pain, brioche | Pains ou grammes | Pétrissage, levées, jours, poids de pâte |
| Biscuits, macarons | Pièces | Fournées, pièces par plaque et garnissage |
| Gâteau, tarte, entremets | Parts ou moule | Dimensions, insert, composants, repos et montage |
| Glace et sorbet | Litres ou portions | Capacité de turbine, refroidissement, maturation |
| Cocktail individuel | Verres | Volumes en ml ou cl, verrerie, glaçons et finition |
| Punch, citronnade | Litres ou verres | Préparation en lot, garniture par verre, service |
| Café, infusion | Tasses | Rapport eau/produit, température et infusion |
| Sauce, marinade, sirop | ml, g ou lot | Rendement, proportions, réduction et usage |
| Confiture, bocaux | Pots | Nombre et capacité des pots, rendement observé |
| Fermentation, préparation sur plusieurs jours | Lots | Jalons datés, phases de repos et observations |
| Base réutilisable, par exemple une pâte | Poids ou lot | Fiche autonome et référence depuis une autre recette |
| Variante végétale ou sans alcool | Même unité | Option courte ou duplication si le déroulé change |
| Repas complet, buffet | Convives | Composition de plusieurs fiches, planning et courses regroupées |

### Trois exemples de saisie

**Cocktail sans alcool, un verre** — Titre, 10 cl de jus, 5 cl d’eau gazeuse, quelques glaçons, une instruction et une photo facultative. Pour quatre verres, proposer 40 cl et 20 cl. Laisser « quelques glaçons » en texte. Aucune section vide.

**Pizza, deux pièces** — Pâte et garniture en deux groupes. Une phase de repos et une photo de la pâte prête à abaisser. Pour quatre pizzas du même diamètre, doubler les quantités proportionnelles. Conserver la durée par fournée.

**Entremets** — Conserver les groupes du financier, de l’insert et de la mousse, les dimensions, le montage sur deux jours et les minuteurs parallèles. Une galerie de présentation peut montrer le dessert entier, la coupe et plusieurs décors. Choisir un autre décor ne doit pas changer la progression.

## Quantités et temps

Proposer un champ « Pour » avec un nombre et une unité modifiable. Prévoir personnes, parts, pièces, verres, pots, masse, volume et unité libre. Le nombre de portions ne doit jamais être obligatoire. Permettre une quantité décimale ou une fraction et conserver l’expression d’origine.

- Par défaut, afficher les valeurs saisies. Proposer le recalcul seulement si la base est connue. Choisir une seule commande principale de recalcul pour éviter deux coefficients cumulés.
- Distinguer quantité proportionnelle, fixe et indicative. Ne pas convertir masse en volume sans équivalence fournie. Permettre à l’auteur de préciser un arrondi pour les œufs ou les pièces.
- Pour un moule de forme comparable, proposer un rapport de surfaces à hauteur constante ou de volumes si la hauteur change. Gérer séparément les inserts. Valider les résultats sur l’entremets actuel avant toute généralisation.
- Ne pas multiplier températures, durées de cuisson ou temps de repos avec les portions. Indiquer un temps total simple ou un détail facultatif avec préparation, cuisson, attente et jours. Les tâches parallèles ne s’additionnent pas automatiquement.

## Galerie commune pour la présentation, le menu et chaque étape

| Photos présentes | Lecture | Impression proposée |
|---|---|---|
| Aucune | Aucun emplacement vide sur la fiche | Aucune case photo |
| Une | Photo agrandissable, sans flèche ni compteur | Photo unique |
| Plusieurs | Photo principale, compteur 1/3, balayage et flèches accessibles au clavier, plein écran | Photo principale seulement par défaut |

L’auteur peut ajouter plusieurs photos, choisir la principale, réordonner, légender, décrire pour l’accessibilité et retirer une image. L’ordre de lecture est stable. Une miniature suffit dans le carnet. Charger les autres images à la demande. Sur téléphone, limiter le balayage à la zone photo pour ne pas faire avancer la recette. La fermeture revient à la même étape.

La galerie de la fiche présente le résultat. Celle de chaque étape montre le geste ou l’évolution. Une galerie de menu peut illustrer l’ensemble du repas. Une image de couverture est imprimée par défaut si elle existe. Les images des étapes restent décochées. Si plusieurs photos sont présentes, proposer « Toutes les photos » seulement après activation de la rubrique correspondante. Un compteur et les flèches ne figurent jamais sur papier.

## Menu ou plat composé

Un plat composé se lit comme une recette avec des groupes et un montage final. Un menu réunit des recettes autonomes que l’on peut ouvrir et cuisiner séparément. Prévoir plus tard une fiche de menu avec titre, description, galerie et liste ordonnée de liens. Ne pas dupliquer automatiquement les recettes ni donner accès à un élément privé via le menu. Vérifier les droits de chaque lecteur à l’ouverture. Fusionner seulement les ingrédients compatibles et éviter de compter deux fois une base déjà incluse.

## Impression disponible sur DEV

La liste affiche uniquement les éléments présents dans cet ordre. Titre obligatoire, description générale, image de présentation, ingrédients, ustensiles, mesures, préparation obligatoire lorsqu’elle existe, images des étapes. Toutes les cases proposées sont cochées à l’ouverture sauf les images des étapes. La description est indépendante de la photo. Les anciennes fiches sans description gardent leur fonctionnement.

## Contraintes techniques avant le modèle définitif

Le fichier actuel regroupe les fiches du carnet. Il est limité à 48 000 caractères et à moins de 65 000 octets après sérialisation. Le relais limite les requêtes de diffusion à 100 000 octets. Les photos intégrées au texte dépasseraient rapidement ces limites. Voir `webdev/drive-personnel.js` et `liaison/cloudflare.mjs`.

1. Attribuer des identifiants stables aux fiches, étapes, groupes et photos. Ne plus dépendre du titre pour suivre une recette renommée, ni du numéro d’étape pour rattacher une note après réorganisation.
2. Séparer l’index léger du carnet, le contenu de chaque fiche et les fichiers image privés. Conserver une miniature et une version adaptée à l’écran. Ne pas diffuser les métadonnées de localisation.
3. Conserver les anciennes fiches lisibles. Vérifier la migration par relecture avant de basculer. Préserver les notes, les partages, les favoris, le classement et la progression.
4. Tester les droits des médias comme ceux de la fiche, notamment pour un lien révoqué, une fiche secrète et un menu comportant une recette inaccessible. Aucun jeton Drive personnel ne doit transiter par le relais.
5. Maquetter sur PC et Android les trois exemples ci-dessus avant de figer l’éditeur. Vérifier l’impression, la reprise après interruption, les photos en connexion lente et les changements de taille de portions.
