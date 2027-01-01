# Carnet compact en production

[Publication 9d7297d](https://github.com/ASML33/MesRecettes/commit/9d7297df618c1ec85a2fdc640ad965a0ef7e3566) issue de la version DEV d2f3d7b validée sur Android. Worker mesrecettes-prod 11cb9841-3855-4e82-96cb-d3cacfe40a14. Les onze fichiers publics modifiés ont été comparés sur HTTPS. Le portail ne publie aucune fiche fictive. L’entremets reste réservé à A sous Test / Desserts. Son menu de partage donne uniquement accès à l’impression. CNAME et le client Google restent inchangés.

Le surnom est demandé aux comptes qui n’en ont pas. Les partages du carnet excluent les fiches secrètes. Les liens individuels sont révocables et lisibles sans compte, sans les notes. La désinscription de B conserve les deux dossiers et la progression.

Contrôles locaux avec identités simulées A et B, ouverture, impression, accès au lien et refus de la fiche privée. Les tests de production en ligne ont utilisé un navigateur anonyme à 390 et 1366 pixels. Accès direct au fichier refusé (404), lecture privée et diffusion sans identité refusées (401), lien inconnu refusé (404). Pas de nouvelle connexion réelle A ou B pendant cette publication.

# Catalogue et fiche privée

La première connexion Google réussie d’un invité crée sa fiche dans le registre privé. Une reconnexion conserve ses droits et préférences. Une session déjà ouverte ne suffit pas à recréer une inscription supprimée. Les comptes suspendus restent bloqués. Le surnom est obligatoire. L’inscription ne donne aucun accès à la fiche privée du propriétaire.

Construire depuis la branche dev avec `node production/construire.mjs` en indiquant le chemin de la copie de main. Le dossier ignoré `production/service/prive` est exclusivement destiné au Worker. Ne jamais le publier dans GitHub Pages. Conserver le routage de toutes les requêtes vers le Worker avant les fichiers statiques. Tester avec `node production/controle.mjs` et `python production/simulation.py CHEMIN_MAIN`.

Le portail ne contient ni fiche ni illustration. Seul le propriétaire Google vérifié par le Worker obtient la fiche complète. Le fil historique est réservé au même compte. Le classement privé est initialisé sous Test → Desserts lors de la première lecture connectée du carnet de A. La fiche reste indépendante du dossier partagé et des recettes fictives DEV. Une réouverture nécessite le réseau. Les copies et l’historique de la publication antérieure ne sont pas effacés.

Déployer le Worker de production avec ses variables conservées, vérifier les refus d’accès puis publier le portail. Pour un retour arrière, ne pas republier la version publique de la fiche.

# Mise en production du 1er janvier 2027

[Version publique 5fbb81c](https://github.com/ASML33/MesRecettes/commit/5fbb81c627d5b2fe85e8f54b7ce119328e5f2931) issue de la qualification DEV f54d17e. GitHub Pages a terminé le déploiement avec succès. La version antérieure est 100e651. Le domaine, le DNS, le client Web public, le marqueur Drive home et le service worker restent inchangés.

La recette reste publique. Les fonctions connectées sont réservées au propriétaire A et au compte invité B. Le Worker mesrecettes-prod vérifie l’identité Google et utilise un Durable Object distinct pour les discussions et les copies de recettes partagées. La connexion unique revient sur /retour-google.html. Un client de bureau du projet de production permet au propriétaire d’autoriser séparément le registre privé. Aucun transfert des données DEV.

## Vérifications

- Simulation Chrome des parcours de production à 320, 390, 580, 720, 761 et 1 366 pixels.
- Registre de production relu après renouvellement Google. Prérequête du site acceptée, requête sans identité refusée et origine DEV refusée.
- Dix ressources HTTPS conformes, dont la page principale, la politique de confidentialité et le retour Google.
- PC réel, A connecté puis synchronisé, discussion initialement vide. Session du site déconnectée. B a atteint le consentement Drive, annulé avant octroi. Aucune inscription de B en production pendant ce contrôle. Il reste à valider son premier accès et son inscription, puis le parcours mobile sur le domaine public.

## Maintenance

Depuis developpement, exécuter node production/construire.mjs avec le chemin absolu d’une copie de main réservée à la préparation. Vérifier le diff et exécuter python production/simulation.py avec le même chemin et CHROMIUM configuré. Le service généré utilise production/wrangler.jsonc. Les déploiements ultérieurs du Worker doivent préserver ses secrets. Ne jamais déposer d’identifiants privés dans le dépôt.

Le script installer.mjs sans argument vérifie uniquement la disponibilité de la configuration locale. Pour initialiser le registre ou renouveler son autorisation, passer les adresses A et B puis, si nécessaire, le chemin du fichier OAuth de bureau. Ne pas le relancer lors d’une simple mise à jour de la recette.

En cas de retour arrière, restaurer sur main les fichiers de la version précédente par un nouveau commit. Préserver le registre, les carnets et les discussions.
