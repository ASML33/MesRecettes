# Étude DEV · Échanger des notes pendant une recette

Proposition à tester après le partage du carnet. Aucun ancien texte n’a été publié. Les boutons et alertes ci-dessous restent à développer.

## Expérience proposée

- Dans la recette consultée, le bouton **Mes notes** ouvre deux rubriques, **Discussion** et **Privé**. Sur une recette partagée, l’action **Écrire une note** indique les destinataires et propose la discussion. L’utilisateur peut conserver un brouillon privé. L’envoi est explicite. Les anciennes notes restent privées avec une action individuelle **Partager cette note**.
- A et B peuvent écrire même si la recette reste en lecture seule. Chaque message affiche auteur, heure et étape éventuelle. Seul l’auteur peut modifier son texte. Une correction affiche « modifiée ». Le propriétaire de la recette ne peut pas réécrire le texte d’un lecteur.
- Un œil ouvert réduit le message d’un autre auteur. L’œil fermé le réaffiche. Le bandeau réduit conserve l’auteur et l’heure. Les boutons portent les libellés accessibles « Réduire la note » et « Afficher la note », avec état annoncé. Ce choix appartient au lecteur. Il ne supprime rien et ne change pas l’écran de l’auteur.
- Exemple : à l’étape 12, B écrit « Tu as attendu combien de minutes ? ». A voit « Nouvelle note de B · étape 12 » et un bouton **Voir**. La recette reste à la même étape, sans arrêt du minuteur ni déplacement du clavier. A peut répondre, réduire le message puis le rouvrir.

## Données et droits

Le carnet existant contient du texte libre et des révisions du dossier complet. La recette guidée utilise déjà des identifiants internes d’étapes et une note générale. Une discussion par recette nécessite un identifiant stable de recette distinct du titre, du numéro d’affichage, de la version et du dossier. Conserver cet identifiant entre deux versions. Garder les anciennes notes d’une étape retirée dans la vue générale avec son ancien libellé.

Séparer les messages du contenu partagé en lecture seule. Un message porte un identifiant, la recette, l’étape facultative, la version de référence, l’auteur vérifié par le serveur, des dates serveur et une révision. Contrôler l’accès à la recette à chaque lecture et écriture. Refuser toute modification dont l’auteur authentifié diffère du créateur, même si le client fournit un autre identifiant. Un numéro de révision évite l’écrasement entre deux appareils. Un identifiant de requête empêche les doubles envois. Rendre les messages comme texte brut.

Conserver séparément pour chaque lecteur les identifiants réduits et la dernière séquence consultée par recette. Conserver un brouillon hors connexion sous le compte actif, le proposer après reconnexion avec le même compte, revérifier les droits avant envoi. À la révocation, fermer le fil du lecteur et arrêter les vérifications. Définir la durée de conservation et le sort des contributions en cas de désinscription avant toute mise en service.

## Alertes et vérifications proposées

1. Au premier affichage, charger les messages existants sans alerte rétrospective. Ensuite interroger les nouveautés toutes les 30 secondes tant que la recette est visible, puis immédiatement au retour au premier plan ou à la reconnexion. Suspendre hors connexion ou quand l’onglet est masqué. Espacer les essais en cas d’erreur. Éviter les appels Drive complets à chaque contrôle.
2. Utiliser une séquence serveur par fil et un accusé de lecture par compte. Regrouper les alertes et ne signaler qu’une fois les nouvelles notes d’autrui pour cette recette. Ne pas rouvrir automatiquement un message réduit. Une alerte discrète dans l’application suffit pour le premier essai.
3. Vérifier A sur PC et B sur Android, puis inverser. Tester une réponse, un refus de modification croisée côté serveur, une reconnexion, deux appareils du même auteur, la réduction persistante, une autre recette ouverte, une alerte unique, une révocation pendant la consultation et un minuteur actif. Contrôler séparément que les notes privées ne passent jamais dans le fil.

Décision à prendre avant développement : pour trois lecteurs ou plus, discussion commune à tous les lecteurs autorisés ou échanges séparés avec le propriétaire. Une discussion commune doit afficher clairement son audience et préciser si un nouveau lecteur voit l’historique.
