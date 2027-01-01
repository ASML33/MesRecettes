# Sonnerie des minuteurs sur DEV

Ouvrir **Profil → Sonnerie des minuteurs** ou **Minuteurs → Régler la sonnerie**. Choisir Alternée (quatre signaux soutenus), Cloche (deux coups) ou Classique (trois bips). La sonnerie par défaut est Alternée à 80 %. Le curseur va de 5 % à 100 %. Utiliser « Tester la sonnerie » pour entendre une séquence. À échéance, la même séquence se répète toutes les 2,8 secondes jusqu’à arrêt ou prolongation.

Ces préférences sont communes aux comptes de ce navigateur sur cet appareil, enregistrées localement sans écriture sur Drive. Le réglage ne change pas le volume multimédia du système. Garder la page visible et vérifier le rendu sur la tablette. Le navigateur peut suspendre le son en arrière-plan.

Après construction de l’aperçu, `python tests/sonnerie.py` vérifie les trois signaux dans un contexte audio hors ligne, le niveau, la persistance, le déclenchement et l’arrêt. Cette mesure numérique ne teste pas le haut-parleur.
