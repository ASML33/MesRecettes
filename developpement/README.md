# MesRecettes · Plan de travail DEV

Le lot 1 est isolé dans ce répertoire de la branche `dev`. GitHub Pages reste sur `main`. Les fichiers racine, le domaine, la configuration Google et les données de cuisine sont inchangés. Aucun déploiement automatique. Les fichiers d’origine se trouvent toujours à la racine du dépôt public.

## 1 · Tester les parcours et les règles — réalisé localement

- Ouvrir la simulation, ajouter une fiche et publier le brouillon. Passer en visiteur pour vérifier sa visibilité. Le titre et la présentation sont modifiables. La fiche de démonstration utilise la photo de l’entremets.
- En tant que Laurent, ouvrir le menu du compte puis **Droits des comptes**. Retirer le droit de Camille et sélectionner son profil. Les boutons d’administration disparaissent.
- Choisir un membre, ouvrir **Poser une question**, joindre une seule note puis prévisualiser. L’assistance **Contacter MesRecettes** reste accessible aux visiteurs, y compris en cas de problème de connexion.
- Retirer une fiche pour la remettre en brouillon. Supprimer l’envoie à la corbeille. Restaurer remet la fiche en brouillon, une nouvelle publication est nécessaire.

| Profil | Lire les recettes publiées | Question avec notes au choix | Publier, modifier, retirer, supprimer et restaurer | Gérer les droits |
| --- | --- | --- | --- | --- |
| Visiteur | Oui | Non | Non | Non |
| Membre connecté | Oui | Oui | Non | Non |
| Administrateur contributeur | Oui | Oui | Oui | Non |
| Propriétaire superadministrateur | Oui | Oui | Oui | Oui |

Le changement de profil et l’édition des droits sont des simulations en mémoire, exclusivement dans l’aperçu. Toutes les données d’essai disparaissent au rechargement. Le fichier autonome n’utilise aucun compte ni réseau. Il n’est jamais utilisé comme authentification du Worker.

### Reproduire les essais

Depuis ce dossier, avec Node 22 ou plus récent, lancer ces commandes.

```sh
npm ci --ignore-scripts
npm test
npm run apercu
```

Ouvrir ensuite `MesRecettes-DEV.html`. Le générateur lit uniquement la photo intégrée dans la recette et l’icône du dépôt. Le HTML généré est exclu de Git. Pour le test facultatif de l’interface avec Python et Playwright, installer Chromium via Playwright ou indiquer son chemin dans la variable CHROMIUM puis exécuter `python tests/interface.py`.

### Ce que fait le code

- `api/catalogue.mjs` porte les règles communes à la simulation et au serveur. Les fiches sont versionnées. Seuls les champs publics explicitement prévus sortent dans la réponse. Les modifications concurrentes sur une version dépassée sont refusées.
- `api/worker.mjs` prépare les points d’entrée de même origine dans un futur environnement DEV. Il vérifie le jeton d’identité Google, le rôle et les demandes de contact. L’identité de test est injectée uniquement par les tests. Les vérifications de signature utilisent aussi une paire de clés éphémères locale.
- Les tests du Worker emploient un stockage en mémoire et simulent les services réseau. Le Worker n’est ni provisionné ni déployé. L’aperçu et le Worker ne sont pas encore reliés. Le Worker refuse les accès au catalogue sans adaptateur.

## 2 · Identité et stockage Drive — prochain lot

1. Préparer une origine de test distincte et un client Google réservé à DEV. Vérifier l’identité Google côté Worker par signature, émetteur, audience, expiration et identifiant stable `sub`. Le jeton d’accès Drive du site actuel ne remplace pas un jeton d’identité. Ne jamais le transférer au Worker de contact. Désigner le propriétaire par son identité vérifiée et garder la liste initiale des administrateurs en configuration privée. Tester la révocation immédiate. Seul le propriétaire pourra modifier les habilitations dans le futur écran connecté.
2. Préparer dans **Mon Drive** un dossier indépendant nommé **MesRecettes DEV – Catalogue**. Conserver la propriété du dossier et des fichiers de référence. Désactiver le repartage par les éditeurs et contrôler les droits hérités. Dans Mon Drive, le droit d’édition du dossier est plus large que le rôle applicatif. Dans un Drive partagé Workspace, le rôle Contributeur a d’autres limites. Ne pas partager le dossier par lien public.
3. Distinguer les **contributions** des **publications** dans le dossier. Les administrateurs peuvent contribuer dans le premier sous-dossier. Réserver les écritures du catalogue officiel au propriétaire et au service désigné. Sinon une modification directe dans Drive contournerait les contrôles de publication. Les rôles, les adresses et les secrets restent hors de l’espace des contributeurs. Les profils, notes et listes de courses restent dans les espaces personnels existants.
4. Prototyper un adaptateur Drive à droits limités sur le seul catalogue DEV. Valider la portée des permissions sur un dossier d’essai avec des comptes de test. L’interface de stockage `lire()` et `transaction(transformation)` est un contrat interne à implémenter, pas une liaison native de Cloudflare. Sérialiser les modifications, relire la version avant validation et garantir une seule écriture par version. Refuser les écritures si la protection contre les conflits ne peut être assurée. Tester une panne réseau, une révocation, deux éditions simultanées et une restauration.
5. Conserver pour chaque recette un identifiant stable. Une révision conserve le périmètre des notes personnelles. Valider les ingrédients, unités, étapes, photos et minuteurs avant d’ouvrir l’édition complète. Migrer une copie de l’entremets et comparer les quantités, l’impression et le mode hors connexion à la référence avant toute utilisation réelle. Un retrait ne peut pas effacer instantanément les copies déjà disponibles hors ligne.

**Critère de sortie** — sur deux comptes de test et un navigateur anonyme, aucun brouillon visible, aucun droit après révocation, aucun mélange de données personnelles et aucune perte en cas de conflit.

## 3 · Alias et Cloudflare — préparés, services à raccorder

- Infomaniak. Préparer l’alias validé séparément, vérifier réception et réponse depuis cet alias pour préserver l’adresse principale. En DEV utiliser une adresse fictive. Prévoir le remplacement du contact dans les pages légales lors de la mise en service. Les anciennes versions publiques restent consultables.
- Cloudflare. Préparer un Worker gratuit réservé au développement, sans route de production. Les paramètres privés sont STAGE=dev, DEV_ORIGIN, GOOGLE_CLIENT_ID, OWNER_SUB, ADMIN_SUBS (tableau JSON), TURNSTILE_SECRET et CONTACT_ALIAS. Ne jamais committer les valeurs. Ajouter la liaison de limitation LIMITE. Tester par exemple 5 demandes par minute par compte ou par IP pour l’assistance. La limitation de Cloudflare est locale et approximative. Contrôler les quotas avant toute activation.
- Intégrer le widget Turnstile sur le domaine de test. Vérifier côté serveur les actions `contact_recette` et `contact_site`, le nom d’hôte et le résultat. Prévoir un renouvellement de la preuve en cas d’échec. La route de contact reçoit uniquement le motif et la preuve. L’alias est retourné après contrôle. Il restera visible dans la messagerie et pourra être copié. Le filtrage freine la collecte automatisée sans garantir la confidentialité de l’alias.
- Le premier essai utilise un alias commun. Plus tard, une correspondance privée entre recette et contact permettra de choisir le bon destinataire avec son accord. Ne jamais publier les adresses des contributeurs dans le catalogue. Le courriel sera préparé sur l’appareil avec les seules notes cochées, puis ouvert dans la messagerie. Prévoir la copie du texte pour les messages longs. Aucun envoi automatique.

## 4 · Qualification et décision de mise en service

Comparer les parcours Firefox et Chromium sur mobile et ordinateur, avec et sans réseau. Vérifier les droits sur des comptes distincts, le refus des jetons expirés, la séparation entre le catalogue et les données privées, les restaurations et le comportement de la messagerie. Documenter les limites et le retour arrière. Une mise en production fera l’objet d’une décision distincte.

## Références techniques

- [Droits de partage dans Google Drive](https://support.google.com/drive/answer/7166529?hl=fr)
- [Validation de l’identité Google](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token)
- [Vérification Turnstile](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/)
- [Limitation de fréquence Cloudflare](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)
- [Alias de réception Infomaniak](https://www.infomaniak.com/fr/support/faq/2129/)

