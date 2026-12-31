# Sessions et saisies du tableau DEV · 31 décembre 2026

Le [Worker de test](https://mesrecettes-dev.laurent-068.workers.dev/) utilise la version Cloudflare `5307fc35-e6ca-4287-8bf6-9bf3b146a32d`. Cette campagne concerne le tableau d’administration, sans modification de la recette publique. A est propriétaire et B est le testeur temporaire.

## Résultats sur deux comptes Google réels

Deux onglets du navigateur intégré sur le même PC. Chaque compte a été sélectionné dans la fenêtre Google et vérifié dans le tableau. Le registre et le catalogue ont été relus sur le Drive privé DEV via le Worker.

| Parcours reproductible | Résultat observé |
| --- | --- |
| Inscrire B puis lui attribuer et retirer les droits depuis A | B passe automatiquement de membre à administrateur puis à membre. Les commandes et la corbeille disparaissent sans clic sur Actualiser. La session de B reste ouverte. |
| Saisir un titre et une présentation comme B. Renouveler la session dans le même onglet avec A, puis avec B | A retrouve des champs vides. B retrouve les deux valeurs sans création automatique. Après retrait puis réattribution du rôle, la saisie revient uniquement lorsque B est autorisé. |
| Créer le brouillon, modifier les deux champs, renouveler la session et recharger la page | Après reconnexion de B, les valeurs modifiées sont dans le formulaire et le catalogue contient toujours la version 1. Après confirmation, A relit une seule fiche en version 2. |
| Laisser ouverte la confirmation d’archivage de B. Révoquer B depuis A, puis confirmer dans B | Le serveur refuse. B voit « Accès réservé aux administrateurs. Droits et catalogue actualisés. », son adresse et le rôle membre. Aucun bouton de connexion Google ni éditeur. A relit la version 2 inchangée. |
| Clôturer le test | A archive le brouillon en version 3 sans le publier. Les deux archives antérieures restent en version 6. B se désinscrit, A relit le registre vide, puis les deux sessions du tableau sont fermées. |

## Fonctionnement et limites

Le Worker vérifie l’identité Google et les droits côté serveur. Le canal entre onglets transmet seulement une invitation à relire les droits. Le contrôle périodique s’effectue toutes les 30 secondes au premier plan, en plus du retour à l’onglet. Le délai dépend du réseau et de Drive. Un refus de droit ou un conflit provoque une relecture sans répéter l’écriture.

Le formulaire conserve le titre, la présentation et, pour une modification, la référence et la version de la fiche. Une empreinte du compte vérifié et de l’origine distingue les saisies. Le tableau les conserve dans le stockage de session de l’onglet, sans jeton Google. Si ce stockage est indisponible, la mémoire de la page suffit tant qu’elle reste chargée. La saisie locale n’est pas chiffrée et ne constitue pas une sauvegarde Drive. Éviter les postes partagés et fermer la session après usage. L’enregistrement réussi efface la copie de travail. La déconnexion volontaire efface celle du compte actif.

Le renouvellement volontaire a exercé la reprise avec de vraies connexions Google. L’expiration naturelle du justificatif Google et le changement de droits entre deux appareils restent à observer. L’expiration de l’accès Drive du Worker relève du [guide d’installation](../INSTALLATION-DEV.md).

## Contrôles automatisés depuis `developpement/`

- `npm test` a réussi les 21 tests, dont la stabilité et la séparation des clés de profil avec Miniflare.
- `python tests/connexion.py` a réussi sous Chromium et Firefox. Les réponses simulées 401 en création et modification, 403 après révocation et 409 en conflit vérifient la reprise, la séparation entre comptes et l’absence de renvoi automatique. Le test vérifie aussi le retour à l’onglet et le signal entre onglets.
- `npm run verifier` a compilé le Worker à blanc avant le déploiement DEV.
