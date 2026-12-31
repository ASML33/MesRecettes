# Qualification DEV du 31 décembre 2026 · Deux comptes Google

**Résultat du parcours sur un seul ordinateur, dans un même profil de navigateur : 5/5.**  
Révision exécutée : [05150f1](https://github.com/ASML33/MesRecettes/commit/05150f1a89eecc68ff85da9b787f734feed6b9a6), archive de la branche `dev`. Node.js 24.21.0, Windows, navigateur intégré. Voir le [protocole reproductible](COMPTES-DEV.md).

## Conditions

- Les 36 tests simulés avaient réussi selon le bilan antérieur. Ils n’ont pas été rejoués pendant cette séance.
- Projet `mesrecettes-dev` en mode Test, API Google Drive activée. Après un avertissement lors de l’ajout de B, la console rechargée indiquait deux testeurs et les deux connexions ont réussi.
- Sur le client Web MesRecettes DEV, ajout de `http://localhost` et `http://localhost:43822`. Origine et URI de redirection préexistantes conservées après relecture.
- Lancement de `developpement/Test-Comptes-DEV.cmd` avec le seul identifiant public DEV. Accès limité à `drive.file`. Un dossier d’essai privé distinct par compte, données fictives uniquement.

## Résultats observés

| Contrôle | Écran et relecture Drive | Verdict |
| --- | --- | --- |
| A | Étape 12, note A à l’étape 2, poire seule cochée | Conforme |
| B | Étape 4 puis étape 6, chacune relue, note B à l’étape 2, citron jaune seul coché | Conforme |
| Retour de A | Étape 12, note A et poire restaurées malgré une copie locale plus récente à 9, sans modification en attente | Conforme |
| Actualisation automatique | Session A reprise sans sélection, mêmes données après une deuxième divergence locale | Conforme |
| Retour de B | Étape 6, note B et citron jaune, puis retour au mode local vierge | Conforme |

Le programme a vérifié deux identités Drive distinctes. À chaque vérification, il a listé les fichiers de recette dans le dossier attendu puis relu directement le contenu du fichier privé avec le cache désactivé. Les cinq passages incluent **six comparaisons** puisque B passe par deux étapes. Les écritures étaient bloquées pendant les trois derniers passages. Le suivi des changements de l’interface n’a détecté aucun mélange entre A et B.

Déconnexion de la recette confirmée, serveur local arrêté, dossiers d’essai conservés. Aucun changement de production, de `main`, de CNAME ou de Cloudflare.

## Portée

Cette séance valide le changement de compte sur un seul appareil. La divergence locale injectée ne représente pas une saisie hors ligne en attente. La propagation entre deux appareils, les conflits simultanés, l’expiration longue des autorisations et l’hébergement public restent hors de ce résultat. Aucune décision de publication.
