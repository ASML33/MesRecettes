# MesRecettes DEV · Installer Google Drive et Cloudflare

Cette installation est réservée au propriétaire. Elle prépare un tableau de test distinct de la recette publique. Ne pas importer de notes, de listes de courses ou de recettes personnelles. Le dépôt GitHub est public. Ne jamais y déposer le fichier OAuth, une clé ou un jeton. Garder les captures d’écran exemptes de données privées.

## 1. Trouver l’adresse Cloudflare

1. Dans le [tableau de bord Cloudflare](https://dash.cloudflare.com/), sélectionner le compte de test, puis **Compute → Workers & Pages**. On peut aussi rechercher « Workers & Pages ».
2. Repérer **Your subdomain** dans les informations du compte. Conserver le sous-domaine existant. Si Cloudflare demande d’en choisir un, choisir un nom libre pour le compte. Ne pas changer un nom déjà attribué à d’autres applications.
3. Le sous-domaine vérifié pour ce compte est `laurent-068.workers.dev`. L’origine attendue par le programme est donc `https://mesrecettes-dev.laurent-068.workers.dev`. Vérifier que le nom de Worker **mesrecettes-dev** est libre ou déjà exclusivement réservé à cet essai.
4. Le programme créera le Worker. Aucun domaine à ajouter, DNS à modifier, dépôt GitHub à connecter ou abonnement à souscrire. Si l’écran propose seulement de créer une application sans afficher le sous-domaine, relever cet écran avant de poursuivre.

## 2. Régler le projet Google de test

Vérifier **mesrecettes-dev** dans le sélecteur de projet à chaque étape. Conserver le mode Test et l’offre gratuite. Le projet de production est exclu par l’installateur.

1. [Bibliothèque Google Drive API](https://console.cloud.google.com/apis/library/drive.googleapis.com?project=mesrecettes-dev) → **Activer**. Si **Gérer** apparaît, passer à la suite.
2. [Google Auth Platform](https://console.cloud.google.com/auth/overview?project=mesrecettes-dev) → **Premiers pas** si nécessaire. Donner le nom **MesRecettes DEV**, renseigner l’adresse d’assistance et l’adresse de contact du développeur. Choisir **Externe**, lire les conditions et terminer la configuration. Laisser le logo vide.
3. [Audience](https://console.cloud.google.com/auth/audience?project=mesrecettes-dev) → conserver **Test** → **Utilisateurs tests** → **Add users**. Ajouter le compte propriétaire. Pour un essai à deux, ajouter aussi l’autre compte de test avec son accord.
4. [Accès aux données](https://console.cloud.google.com/auth/scopes?project=mesrecettes-dev) → **Ajouter ou supprimer des niveaux d’accès**. Ajouter les autorisations ci-dessous si elles sont absentes. Mettre à jour et enregistrer.

| Autorisation | Utilité |
| --- | --- |
| `openid` | Reconnaître le compte Google |
| `https://www.googleapis.com/auth/userinfo.email` | Vérifier l’adresse du compte |
| `https://www.googleapis.com/auth/drive.file` | Manipuler les éléments créés par l’application de test ou explicitement ouverts avec elle |

Aucun accès général au Drive, aucune API Gmail ni clé API ne sont nécessaires. Le second testeur se connecte avec son identité Google, il ne confie pas son Drive au Worker.

## 3. Créer le client Google OAuth

[Clients](https://console.cloud.google.com/auth/clients?project=mesrecettes-dev) → **Créer un client**. Saisir les deux adresses avant d’enregistrer.

| Champ | Valeur |
| --- | --- |
| Type | Application Web |
| Nom | MesRecettes DEV |
| Utiliser ce client pour un agent basé sur l’IA | Laisser décoché |
| Origines JavaScript autorisées | `https://mesrecettes-dev.laurent-068.workers.dev` |
| URI de redirection autorisés | `http://127.0.0.1:43821/retour` et `https://mesrecettes-dev.laurent-068.workers.dev/retour-google` |

La redirection locale sert à l’installation sur PC. La redirection HTTPS sert à la connexion unique de la recette DEV. Conserver les origines locales déjà utilisées pour les essais. Cliquer sur **Créer** puis **Télécharger le fichier JSON**. Ce fichier contient un secret. Le conserver dans un dossier privé du PC hors de GitHub et des dossiers partagés. Ne jamais le joindre à une conversation.

## 4. Installer sur le PC Windows

1. Installer [Node.js 24 LTS](https://nodejs.org/fr/download) avec npm si nécessaire. Fermer puis rouvrir le terminal après installation.
2. [Télécharger la branche dev](https://github.com/ASML33/MesRecettes/archive/refs/heads/dev.zip), puis **Extraire tout** dans un dossier local. Ouvrir **MesRecettes-dev → developpement**. Le dossier contient le programme **Installer-DEV.cmd**. Le fichier HTML de simulation ne lance aucune installation.
3. Ouvrir **Installer-DEV.cmd**. Il installe les versions verrouillées des dépendances, lance les tests et s’arrête en cas d’échec. Ne pas désactiver les protections Windows. Si le lancement est bloqué, relever le message.
4. À la demande du programme, glisser le fichier JSON dans la fenêtre ou y coller son chemin, puis valider. Vérifier l’origine affichée. Pour débuter seul, appuyer sur **Entrée** au champ du deuxième testeur. Lors d’une réinstallation, redonner son adresse pour lui conserver l’accès.
5. Le programme vérifie la compilation puis ouvre la connexion officielle Cloudflare. Autoriser Wrangler uniquement sur le compte prévu. Comparer le compte indiqué et le sous-domaine. En cas de doute, interrompre avec **Ctrl+C**. Si tout correspond, taper **DEV**.
6. Dans le navigateur du même PC, choisir le compte Google propriétaire autorisé en test. Vérifier **MesRecettes DEV** et les droits demandés. Accepter uniquement si tout correspond. L’onglet local confirme le retour au programme.
7. Contrôler l’adresse du propriétaire et la destination. Taper une seconde fois **DEV** pour créer ou retrouver les dossiers de test dans son Drive et déployer le Worker. Wrangler peut aussi demander de confirmer le déploiement. Refuser toute destination inattendue. L’adresse de test s’ouvre ensuite.

Le client OAuth et le jeton de renouvellement sont transmis à Cloudflare comme secrets du Worker pour que le serveur puisse accéder aux fichiers de test du propriétaire pendant son absence. Le programme utilise un fichier temporaire privé qu’il retire à la fin de la commande de déploiement. Le JSON original reste sur le PC. En cas d’arrêt brutal, vérifier le dossier temporaire Windows pour les dossiers `mesrecettes-dev-*` de cette installation. La connexion Wrangler est locale au PC. Utiliser un ordinateur personnel de confiance.

## 5. Contrôler la liaison

1. Dans l’espace DEV, se connecter et vérifier **Propriétaire** puis **Dossier de test**. Dans **MesRecettes DEV**, repérer les deux fichiers privés.

| Chemin depuis MesRecettes DEV | Contenu |
| --- | --- |
| Administration / Recettes publiques / catalogue-dev.json | Fiches de test et versions |
| Superadministration / Utilisateurs / registre-dev.json | Comptes inscrits et droits |

2. Créer un brouillon fictif, le publier et recharger la page. Se reconnecter si nécessaire. La fiche doit rester visible. Cette publication reste dans le test. Le site de production ne reçoit aucune modification.
3. Avec le deuxième compte autorisé, vérifier que les brouillons et le registre sont invisibles. Confirmer l’inscription. Depuis le compte propriétaire, actualiser la liste, nommer ce membre administrateur puis lui retirer les droits. Actualiser le second écran à chaque changement. Tester une modification sur la même version dans deux onglets. La seconde doit être refusée.
4. Le dossier administratif du propriétaire reste privé. Ne pas partager, déplacer ni modifier les fichiers du test manuellement. Le Worker sérialise les écritures du registre et du catalogue. Les raccourcis partagés et la messagerie restent hors de ce raccordement.
5. Pour les [espaces personnels](tests/ESPACES-DRIVE-DEV.md), sélectionner **Ouvrir mon Drive personnel** sous le rôle actif. Chaque membre autorise séparément son propre Drive avec le client Web DEV existant. Ne pas fournir son autorisation personnelle à l’installateur ou au Worker. La politique de sécurité de `webdev/_headers` autorise les appels directs à `https://www.googleapis.com`. Le nouveau formulaire demande les deux modules JavaScript de `webdev/` en plus de `app.js`.

## 6. Tester Turnstile séparément

Dans Cloudflare, ouvrir **Turnstile**, créer un widget géré **MesRecettes DEV** avec le seul nom d’hôte `mesrecettes-dev.laurent-068.workers.dev`, sans protocole ni chemin. Dans **Workers & Pages → mesrecettes-dev → Settings → Variables and Secrets**, ajouter la clé de site sous `TURNSTILE_SITE` et le secret sous `TURNSTILE_SECRET` en type **Secret**. Enregistrer et déployer sur ce Worker uniquement. Garder les clés dans Cloudflare.

Recharger l’espace de test et se connecter. Le message **Turnstile validé côté serveur** confirme le diagnostic. Ce contrôle ne déclenche aucun courriel et ne révèle aucun alias. Vérifier les deux paramètres après une réinstallation.

## Dépannage et arrêt

- **Droits modifiés** — vérifier l’adresse affichée sous le rôle. Le tableau relit les droits à la réception d’un signal de gestion entre onglets, au retour au premier plan et toutes les 30 secondes si la page est visible. Un refus administratif déclenche une nouvelle lecture. Si celle-ci échoue, utiliser « Revérifier mes droits ».
- **Session du tableau expirée** — garder l’onglet ouvert et sélectionner le même compte Google. Vérifier la saisie récupérée et l’état du catalogue avant d’enregistrer. « Renouveler la session » permet de répéter ce parcours. « Déconnexion » efface la saisie locale du compte actif. Voir les [contrôles et limites](tests/SESSIONS-DEV.md).

- **Fichier refusé** — vérifier le projet, le type Web et l’unique valeur de chaque adresse dans le JSON téléchargé. Ne jamais retoucher les identifiants à la main.
- **origin_mismatch ou redirect_uri_mismatch** — comparer schéma, hôte, port et chemin avec l’étape 3. Attendre la prise en compte des réglages Google.
- **Accès refusé** — vérifier le compte du navigateur, la liste Google des testeurs et le compte facultatif déclaré au programme.
- **Autorisation Drive expirée** — en mode Test externe, Google prévoit sept jours pour le jeton de renouvellement avec Drive. Relancer le programme avec le même client et le même propriétaire. Les dossiers marqués par le projet sont réutilisés. Ne pas créer un deuxième projet.
- **Erreur réseau ou conflit** — actualiser avant de réessayer afin de vérifier si l’action a abouti. Si les fichiers ont été partagés, mis à la corbeille ou déplacés, arrêter les essais et contrôler leurs permissions.
- **Arrêt** — désactiver l’accès workers.dev de ce seul Worker dans ses paramètres et révoquer l’autorisation **MesRecettes DEV** dans les [connexions du compte Google](https://myaccount.google.com/connections). Les fichiers DEV restent dans Drive. Ne pas supprimer le dossier MesRecettes de production.

Le Durable Object Cloudflare coordonne les écritures. Le [relais privé DEV](tests/CUISINE-DEV.md) y conserve les versions partagées et les identifiants nécessaires à leur lecture. Les originaux restent dans Drive. Retirer les lecteurs dans la recette avant de terminer un essai. Les limites de requêtes et de capacité s’appliquent.

[Adresses workers.dev](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/) · [Droits Drive](https://developers.google.com/workspace/drive/api/guides/api-specific-auth) · [Expiration OAuth](https://developers.google.com/identity/protocols/oauth2#expiration) · [Turnstile](https://developers.cloudflare.com/turnstile/get-started/widget-management/dashboard/)

