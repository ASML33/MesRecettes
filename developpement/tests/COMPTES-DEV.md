# Essai DEV de MesRecettes avec deux comptes Google

Ce parcours utilise la recette de la révision `e760844` sur ton ordinateur. Il ne lance ni installation Cloudflare, ni service distant MesRecettes. Il utilise réellement Google Drive. Pour des tests sans aucun accès Google, utiliser le simulateur `comptes.py`.

## 1. Préparer Google une seule fois

1. Dans [Audience du projet mesrecettes-dev](https://console.cloud.google.com/auth/audience?project=mesrecettes-dev), vérifie le projet, conserve le statut **Test** et ajoute au besoin les deux comptes dans **Utilisateurs tests**. Utilise deux comptes distincts dont tu contrôles les connexions.
2. Sur la [fiche Google Drive API](https://console.cloud.google.com/apis/library/drive.googleapis.com?project=mesrecettes-dev), active l’API si nécessaire. Si le bouton **Gérer** apparaît, elle est déjà active.
3. Dans [Clients du projet DEV](https://console.cloud.google.com/auth/clients?project=mesrecettes-dev), ouvre le client Web MesRecettes DEV. Ajoute séparément les deux origines JavaScript ci-dessous sans modifier les origines existantes ni les URI de redirection.

   - `http://localhost`
   - `http://localhost:43822`

4. Enregistre et copie uniquement son **ID client** public qui se termine par `.apps.googleusercontent.com`. Le projet de production connu est refusé. Le lanceur ne peut pas vérifier l’appartenance d’un autre identifiant à ton projet DEV. Vérifie le nom du projet toi-même. Aucun secret, fichier OAuth, jeton ou mot de passe à transmettre.
5. Le parcours demande uniquement [drive.file](https://developers.google.com/workspace/drive/api/guides/api-specific-auth). N’accorde pas un accès global à Drive. [Consignes de Google pour les origines locales](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid).

## 2. Lancer la recette d’essai sous Windows

1. Décompresse la nouvelle archive GitHub de DEV dans un dossier distinct. Conserve son arborescence. Node.js 24 suffit. Aucun paquet à installer.
2. Dans `developpement`, double-clique sur **Test-Comptes-DEV.cmd**. Laisse de côté Installer-DEV.cmd et index.html.
3. Colle l’ID client DEV dans la fenêtre de commande et appuie sur Entrée. Laisse-la ouverte. Si nécessaire, ouvre toi-même **http://localhost:43822/**. Utilise un seul onglet dans le même profil, avec les fenêtres Google autorisées.
4. Assure-toi que **MesRecettes · TEST DEV** s’affiche. Clique sur chaque bouton proposé, sélectionne **A, B, A puis B** dans Google et approuve les accès DEV. Si un autre projet est présenté, annule. N’actualise pas la page toi-même.
5. Le parcours s’occupe de la recette, de la synchronisation, de la déconnexion et d’un rechargement. Communique uniquement le bilan ou la ligne d’erreur, sans adresse ni capture de Google. Ferme l’onglet et le lanceur à la fin.

## 3. Ce que signifient les cinq contrôles

| Passage | Résultat requis |
| --- | --- |
| A | Départ vierge, étape 12, note A en étape 2, poire cochée |
| B | Départ vierge, étape 4 relue dans Drive, puis étape 6, note B en étape 2, citron coché |
| Retour de A | Retour à 12 avec la note A et la poire, malgré une copie locale d’essai plus récente à 9 |
| Actualisation automatique | Même compte A et mêmes données, sans nouveau choix Google après une deuxième divergence locale |
| Retour de B | Étape 6 et données de B, puis mode local vierge |

Le lanceur sert la recette en mémoire sur la boucle locale IPv4. Il isole le stockage, désactive le service worker pour cet essai et remplace la configuration Google servie au navigateur. Les requêtes Google partent du navigateur. Les deux identifiants Drive doivent être distincts. Un marqueur aléatoire réserve un nouveau dossier privé **MesRecettes DEV - Essai …** dans chaque Drive à chaque lancement. Seules les données fictives de cet essai sont utilisées. Chaque résultat compare l’interface et une relecture du fichier sans le cache applicatif. Pendant les trois derniers passages, les écritures Drive sont bloquées. Le contrôle observe aussi les changements du contenu de la recette sous le panneau. Il ne constitue pas un enregistrement image par image.

Aucun dossier n’est supprimé. Après vérification, tu peux conserver les deux dossiers d’essai ou les placer dans la corbeille en vérifiant le suffixe affiché. N’interviens pas sur le dossier MesRecettes habituel. Les copies d’essai restent isolées dans le profil local. La déconnexion de la recette ne déconnecte pas les comptes de Google. Ce test ne couvre ni l’expiration longue des autorisations, ni la fermeture complète du navigateur, ni les conditions d’hébergement du site public.

## Si un contrôle bloque

- **origin_mismatch** ou **invalid_client** — vérifie le projet et les deux origines, puis laisse Google appliquer les changements. Utilise bien localhost et le port indiqué.
- **Accès refusé** — vérifie l’adresse du compte test, le projet, l’API Drive et le consentement au niveau drive.file.
- **Compte inattendu** — reprends avec le bon compte via le bouton proposé. Si la fenêtre Google est bloquée, autorise-la uniquement sur l’origine locale de cet essai.
- **Session non mémorisée** — vérifie que le profil accepte le stockage local et IndexedDB. Utilise un profil normal.
- **Délai dépassé ou incohérence** — conserve le message, ferme le lanceur puis l’onglet. Chaque nouveau lancement crée un nouvel essai. Ne vide pas les données du site public.
