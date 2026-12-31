# Notes partagées · DEV

## Utilisation

Les notes liées à une étape s’affichent directement sous ses instructions, dans la recette illustrée et en mode pas à pas. L’œil et la commande **Modifier** sont disponibles sur place selon l’auteur. La lecture dans la recette illustrée ne nécessite pas de synchroniser la préparation. Les notes générales restent dans **Discussion**. Les notes partagées sont exclues de l’impression.

Pour une seule nouveauté dont l’étape est affichée, **Voir** amène à la note sans ouvrir la discussion. Si plusieurs notes arrivent ou si l’étape est absente de la vue, **Voir** ouvre le fil sans changer la progression.

Dans [MesRecettes DEV](https://mesrecettes-dev.laurent-068.workers.dev/cuisine/), se connecter avec Google. Sous les notes d’une étape, **Répondre** ouvre le formulaire avec cette étape présélectionnée, sauf en cas de reprise d’un brouillon existant. Pour démarrer un échange, ouvrir **Discussion de la recette** dans **Synchroniser**. La synchronisation de la préparation reste facultative. Choisir la recette entière ou une étape, écrire jusqu’à 1 500 caractères et toucher **Envoyer**. Seul l’auteur peut utiliser **Modifier**. L’œil masque ou réaffiche le texte d’un autre membre pour son propre compte, en conservant l’auteur et la date.

Les anciennes notes restent privées. Copier une note dans le formulaire prépare un brouillon. Relire le texte et les destinataires avant de l’envoyer. Fermer la page ou se déconnecter efface les brouillons en mémoire.

## Audience et conservation

- La recette guidée réunit tous les membres DEV autorisés. Pour une recette personnelle partagée, le fil réunit le propriétaire et les lecteurs autorisés. Les nouveaux lecteurs voient aussi l’historique du fil. Écrire dans le fil ne donne aucun droit de modifier la recette.
- Le Worker DEV conserve les messages, les états de lecture et les préférences de réduction dans son Durable Object. Chaque accès à /api/discussion vérifie les droits. Le serveur fixe l’auteur, refuse les modifications par un tiers, contrôle les révisions et reconnaît les renvois d’une même requête.
- Une ligne de recette inchangée conserve son fil si elle est déplacée. Remplacer son texte ou recréer un partage entièrement effacé peut ouvrir un nouveau fil. La désinscription ne supprime pas les contributions. Il reste à définir la durée de conservation et la suppression des messages avant toute diffusion plus large.
- La page visible et connectée vérifie les nouveautés toutes les 30 secondes, avec reprise au premier plan et délai progressif jusqu’à deux minutes en cas d’erreur. L’alerte dans la page permet d’ouvrir le fil. Aucune notification système.

## Qualification du 31 décembre 2026

Version initiale du Worker DEV 142f9b8c-e72e-471d-8f8a-68f813d1d213. Affichage dans les étapes testé sur 7fc4f5ff-9890-427d-9ca9-35c579fdb178. Aucun déploiement en production.

- Automatisation réussie sur 32 tests Node et parcours Chrome simulés aux largeurs 320, 390 et 1 366 pixels. Les contrôles serveur incluent le refus de modification croisée. Ces simulations ne remplacent pas un téléphone réel.
- PC, deux comptes Google réels, recette guidée. A a envoyé puis corrigé une note à l’étape 12. B a reçu une alerte automatique, ouvert le texte corrigé marqué « modifiée » sans commande de modification, puis réduit et réaffiché le texte. A a continué à voir sa note.
- B a confirmé sur Android la lecture dans Discussion et signalé l’absence du texte à l’étape 12. Après correction, Chrome simulé à 320, 390 et 1 366 pixels valide le placement, l’œil, l’accès depuis l’alerte, la modification, le passage de 12 à 13 puis le retour et le retrait à la déconnexion.
- Sur Android réel, B confirme la lecture à l’étape 12 et le fonctionnement de l’œil. Après un deuxième envoi de A depuis le PC, B confirme l’alerte, l’apparition automatique du texte et la navigation directe par **Voir**.
- Le bouton Discussion en haut de page a été retiré. Chrome simulé aux trois largeurs vérifie son absence, **Répondre** à l’étape 12 et la reprise du brouillon.
- Sur le Worker DEV 4d0df095-a023-4199-8794-351ae49dce6a, le bandeau invitant à activer la synchronisation disparaît une fois le carnet disponible. Les messages d’erreur et de comparaison Drive restent gérés séparément. Le lien **Mesures**, entre **Ustensiles** et **Préparation**, mène à **À mesurer en cuisine**. Jusqu’à 760 pixels, l’impression conserve son icône et son nom accessible.
- Après reconnexion de A et B sur PC, les deux comptes retrouvent les deux notes. B voit **Note du propriétaire** à l’étape 12. Le serveur identifie le propriétaire indépendamment du surnom. Le bandeau est absent et la cible du lien Mesures est visible sous le menu pour A et B. Les 32 tests Node et les parcours Chrome simulés à 320, 390 et 1 366 pixels passent.
- Android réel, compte B. L’utilisateur confirme les trois ajustements, l’envoi puis la modification de sa réponse à l’étape 12.
- Retour Android vers PC. A reçoit automatiquement l’alerte à l’étape 12. **Voir** place le focus sur la réponse de B. Les deux comptes affichent le même texte final marqué « modifiée », sans doublon. Seul B dispose de **Modifier** sur cette réponse. A peut la réduire puis la réafficher sans la masquer chez B.
- Fin de l’essai sur la recette guidée. Après retrait de l’inscription temporaire de B, les notes disparaissent chez B sur PC et la réouverture de son espace demande une inscription. A conserve la contribution de B. Les deux sessions MesRecettes DEV du PC sont déconnectées. Aucune mise en production.
