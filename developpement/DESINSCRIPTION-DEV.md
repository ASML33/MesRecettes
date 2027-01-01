# Désinscription du carnet DEV

Dans le menu du compte, « Me désinscrire de MesRecettes » présente l’adresse et les dossiers avant toute mutation. Annuler laisse la session et les données intactes. Le propriétaire du registre est protégé.

Les deux dossiers DEV peuvent être déplacés dans un emplacement privé de Mon Drive. La recherche utilise les marqueurs de l’application et les identifiants. Conserver les sous-dossiers internes ensemble. Un accès partagé hérité sur la racine est refusé pour protéger les données.

La confirmation contrôle à nouveau le compte, les dossiers et les lecteurs. Elle retire les lecteurs du dossier de recettes personnel, met les racines à la corbeille avec leur contenu, relit leur état, retire l’inscription et les partages du relais, puis révoque l’autorisation Google du projet DEV et déconnecte le navigateur. Les discussions déjà publiées restent conservées. Les permissions Drive accordées par des tiers sur leurs propres dossiers restent sous leur contrôle. Une nouvelle connexion explicite recrée une inscription.

En cas d’erreur avant confirmation du registre, le navigateur tente de restaurer les dossiers déjà mis à la corbeille. Les accès retirés ne sont pas automatiquement rétablis. Vérifier la corbeille et le compte Google en cas d’interruption. Le projet OAuth et les marqueurs de ce parcours sont réservés à DEV.

## Qualification

- 40 tests Node réussis, avec refus du propriétaire, panne simulée du second déplacement à la corbeille, restauration, contrôle des droits et refus de lecture du relais après réinscription.
- Parcours simulés sous Chrome aux largeurs 320, 390 et 1366 pixels.
- Compte réel B sur PC, Worker DEV 6352ca79-8a3e-4e26-a169-792633794d17. Annulation puis synchronisation vérifiées. Déplacement depuis Drive de l’espace personnel dans Cuisine DEV, rechargement sans réglage et progressions conservées à 2/3 et 1/3. Retour à l’emplacement initial avant la désinscription.
- Après confirmation, les deux dossiers sont visibles séparément dans la corbeille Drive. Le registre relu indique un visiteur sans inscription. Google a accepté la révocation et refusé l’ancien accès (401). Session fermée après rechargement. B laissé désinscrit sur DEV.
- Aucun test sur appareil Android physique pour ce lot. Aucun déploiement de production.
