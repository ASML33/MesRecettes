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

## Portée du parcours sur un seul appareil

Cette séance valide le changement de compte sur un seul appareil. La divergence locale injectée ne représente pas une saisie hors ligne en attente. La propagation entre deux appareils, les conflits simultanés, l’expiration longue des autorisations et l’hébergement public restent hors de ce résultat. Aucune décision de publication.

## Recette PC et Android — clôturée le 31 décembre 2026 · 5/5

La propagation a été vérifiée dans les deux sens avec **le même compte A**, deux stockages de navigateur indépendants et un dossier privé d’essai. Les observations sur Android ont été rapportées par le testeur. Les contrôles PC ont été effectués dans le navigateur intégré. Les versions exactes des navigateurs n’ont pas été relevées.

### Préparation

Utiliser les deux copies locales appariées issues de la révision qualifiée. Le paquet de séance reste hors du dépôt. Les copies conservent la logique de synchronisation de la recette, avec le client public DEV, un espace de stockage et un marqueur de dossier propres à la séance, le service worker désactivé et un bouton DEV pour ouvrir la synchronisation. Seul le PC peut créer le dossier. Deux lancements de Test-Comptes-DEV.cmd généreraient deux essais indépendants.

Servir chaque copie sur la boucle locale de son appareil, à `http://localhost:43822/`. Sur Android, extraire le paquet Second et servir uniquement son répertoire depuis un serveur local lié à 127.0.0.1. Utiliser Chrome en mode normal. Ne pas ouvrir index.html directement, ni utiliser une adresse réseau du PC. Vérifier le même suffixe DEV sur les deux appareils. Refuser toute demande d’accès global à Drive, tout import ou tout dossier sans le suffixe attendu.

### Manipulations et critères

Attendre « Synchronisé à … » après chaque écriture. Fermer les notes pour déclencher la synchronisation. Sur le récepteur, utiliser le bouton DEV puis « Synchroniser maintenant » avant de conclure à une anomalie. N’éditer que sur un appareil à la fois.

| Ordre | Action | Résultat requis | Verdict |
| --- | --- | --- | --- |
| 1 | PC seul, connecter A, créer le dossier d’essai, synchroniser. Ouvrir l’étape 12 et revenir à la recette. Saisir « DUO PC » à l’étape 2 et cocher uniquement la poire. | Étape 12, note et poire synchronisées | PC conforme le 31/12/2026, écran et statut de synchronisation vérifiés. |
| 2 | Android, connecter A sans rien saisir ni créer. | Même dossier, étape 12, « DUO PC », poire seule | Conforme pour les trois valeurs confirmées par le testeur sur Android. Identifiant du dossier non contrôlé séparément. |
| 3 | Android, passer à 6, remplacer la note par « DUO Android », décocher la poire et cocher le citron jaune. Vérifier sur PC. | PC à 6, « DUO Android », citron jaune seul | Conforme sans intervention sur PC. À 11 h 31 min 44 s, note et ingrédients reçus, progression encore à 12. À 11 h 32 min 48 s, les trois valeurs étaient conformes. |
| 4 | PC, revenir à 12 et remplacer la note par « DUO retour ». Garder le citron jaune. Actualiser Android. | Android à 12, nouvelle note et citron jaune seul | PC vérifié à 11 h 33 min 10 s, synchronisé à 12 avec « DUO retour » et le citron seul. Après actualisation, le testeur a confirmé sur Android l’étape 12, « DUO retour », le citron jaune coché et les poires décochées. Conforme. |
| 5 | Déconnecter Android de la recette. Vérifier le PC puis reconnecter A sur Android. | Mode local Android vierge, PC inchangé, données restaurées sur Android | Mode local vierge confirmé sur Android par le testeur. PC toujours connecté, synchronisation manuelle réussie à 11 h 44 min 05 s, étape 12, « DUO retour » et citron jaune seul inchangés. Après reconnexion de A sur Android, le testeur a confirmé les trois valeurs restaurées. Conforme. |

## Bilan de clôture

Les deux parcours réels sont conformes sur la révision qualifiée. Le premier vérifie le changement de compte et les relectures directes des fichiers Drive. Le second vérifie les valeurs affichées sur deux appareils, la propagation dans les deux sens et l’indépendance des sessions. Les changements Android ont été reçus sur PC en deux cycles automatiques. La synchronisation manuelle du dernier contrôle servait à vérifier que le PC pouvait toujours joindre Drive après la déconnexion Android.

Après la reconnexion Android, le PC affichait toujours l’étape 12, « DUO retour » et le citron jaune seul, avec une synchronisation à 11 h 45 min 06 s. La recette a ensuite été déconnectée sur PC, le retour au mode local vierge vérifié et le serveur PC arrêté. Les dossiers d’essai ont été conservés. La déconnexion finale sur Android et l’arrêt de Termux restent à la charge du testeur.

Cette clôture concerne la synchronisation en ligne en DEV. Les écritures concurrentes, le fonctionnement hors ligne entre appareils, l’expiration longue des autorisations et l’hébergement public restent hors périmètre. Aucun déploiement en production.
