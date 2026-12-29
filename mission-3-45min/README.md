# Mission 3 : Les Ruines Anciennes

Prototype Three.js autonome de travail. La page racine `LeFleauDuSangNoir-Mission3.html` charge uniquement les fichiers de `mission-3-45min/`. Aucun fichier des missions 1 et 2 n'est requis ni modifié.

## Exécution et sauvegarde

Ouvrir la page racine depuis GitHub Pages ou depuis un serveur local. Le dossier `mission-3-45min/` doit rester à côté de la page. Il n'y a ni build, ni téléchargement de ressource, ni service distant.

La sauvegarde locale utilise la clé `gallia.mission3.save.v1`. Les options utilisent un stockage séparé. Les approches sont validées à la fin de leur vision, pas au seul déclenchement de celle-ci.

## Choix de travail réversibles

Ces valeurs implémentent une base jouable. Elles ne deviennent pas du canon par leur présence dans le code et restent soumises à playtest.

### W3-01 : trois approches et trois verrous

- Ordre libre entre `galerie`, `archive` et `chaussee`.
- Les trois approches ouvrent le sanctuaire après la dernière ligne de leur vision. Aucun kill n'est requis.
- Les verrous sont des boîtes non solides de 1,2 × 1,2 × 2,4 m aux positions `(-18,14)`, `(18,14)` et `(-22,6)`. Leur état est lisible avec l'interaction `Examiner le verrou`.
- Les checkpoints d'approche sont `(-26,14)`, `(26,14)` et `(-26,-20)`.

### W3-02 : galerie inondée

- Plateformes en unités monde : `(-38,14)` hauteur 0,4 ; `(-43,14)` 0,8 ; `(-47.5,14)` 0,8 ; `(-52,14)` 1,2 ; `(-52,10)` 1,8.
- La fresque est sur une plateforme de 12 × 10 m à `(-52,3)`, hauteur 1,8.
- Course, dash et double saut sont déjà acquis. Les largeurs de 3 à 4 m et les écarts sont des valeurs de level design provisoires.

### W3-03 : chaussée extérieure

- Trois Traqueurs en `(-26,-8)`, `(-26,-16)`, `(-26,-24)` et une Veine en `(-24,-28)`.
- Le couloir de 6 m de large monte par paliers de 0,4 m : hauteurs 0,4, 0,8 puis 1,2.
- La fresque de sortie est à `(-26,-52)`. Les placements et la densité de rencontre sont réversibles.

### W3-04 : Emprise du Gardien

- Annonce actuelle : 0,8 s. Dégât initial : 15. Ligne de largeur 0,9. Attaque non contrable.
- Pendant la prise, deux entrées `attackPressed` libèrent le joueur. Une sortie automatique existe après 4 s.
- Écart connu : le canon demande deux attaques légères sur l'ancrage. Le code actuel ne vérifie encore ni la position de l'ancrage ni le type léger des coups. Cette simplification n'est pas validée et doit être corrigée ou arbitrée séparément.

### W3-05 : catacombes optionnelles

- Zone à `(-34,37)`, plancher à -3 m, sans inscription ni texte de lore inventé.
- La fiole ajoute temporairement 1 au maximum et 1 au stock courant pour cette mission.
- Au rechargement, l'objectif `catacombes-fiole` réapplique le maximum et remplit les fioles. Ce choix de restauration est réversible.

### W3-06 : tutoriel du contre

- Sentinelle isolée à `(34,-30)` derrière la barrière `tutorial-barrier` à `x=30`.
- Valeurs spécifiques : annonce 1,2 s, cooldown 1,8 s, dégât 22, aggro 7.
- Elle est invulnérable tant que le contre n'est pas réussi. Pendant le tutoriel, la vie du joueur ne descend pas sous 1 PV.
- Un `counterSuccess` ouvre la barrière et rend la Sentinelle vulnérable. Le tutoriel est requis pour lire l'inscription finale, pas pour vaincre le Gardien.

### W3-07 : visages et déplacement du Gardien

- En phase 1, le visage peut changer après une récupération avec une probabilité de 0,5. À partir de la phase 2, il alterne systématiquement.
- Ce choix aléatoire de phase 1 est une proposition de travail en attente d'arbitrage, pas une règle canonique validée.
- Déplacement hors introduction et hors étourdissement : 1,2 en phase 2 et 1,8 en phase 3, avec arrêt à 3,2 m du joueur et limitation de l'arène à x ±11 et z ±11.
- En phase 3, deux attaques sont mises en file et la récupération est de 1 s.

## Valeurs communes réversibles

- Joueur : 125 PV, marche 2,4, course 4,6, gravité 12, saut 4,4, double saut 5,8.
- Épée : 20 dégâts, intervalle 0,65 s, portée 2,2, arc 100°, impact 0,18 s, durée 0,42 s.
- Dash : 7 m en 0,22 s, i-frames 0,16 s, récupération 0,75 s.
- Gardien : 950 PV, seuils de phase à 65 % et 30 %, chaînes de 100 PV chacune, exposition de l'Œil persistante et dégâts doublés pendant 6 s.
- Audio procédural temporaire : 120 BPM, croches, boucle de 32 pas, sans voix. Le tempo et le mix ne sont pas validés par écoute.

## DA et arbitrages encore ouverts

- Les textures sont procédurales et passent par `pixelTexture()` et `px()`, en nearest-neighbor sans mipmaps. Le Sang Noir reste strictement `#000000`.
- Les groupes procéduraux M3/M4 et leurs couleurs sont une proposition de travail en attente de validation par Ryan. L'addendum DA séparé ne modifie pas le manifeste racine tant que la comparaison de palette et les couleurs nouvelles ne sont pas arbitrées.
- Les visages aléatoires du Gardien, le tempo audio, la géométrie extérieure et les valeurs de combat ne sont pas validés artistiquement ou par playtest.
- Aucun texte canonique manquant n'est inventé pour les catacombes ou les fresques.

## Validation et limites

Les tests Node couvrent la logique pure, le monde réel sans renderer, la progression, les sauvegardes, le DOM simulé, le Canvas simulé et les contrôles statiques. Les helpers de test peuvent court-circuiter la distance, le regard ou une partie du runtime.

Ces tests ne valident ni WebGL dans un vrai navigateur, ni le rendu GPU, ni le tactile physique, ni l'audio perçu, ni les performances, ni la durée cible de 45 minutes, ni le ressenti des combats. Aucun playtest humain n'a été réalisé.
