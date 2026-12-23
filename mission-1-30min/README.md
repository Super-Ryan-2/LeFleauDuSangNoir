# Mission 1 : Les Cendres de Valmire

Version candidate multi-fichiers de **LeFléauDuSangNoir**, prévue pour GitHub Pages.

## Jouer

Ouvrir l’adresse Pages :

https://super-ryan-2.github.io/LeFleauDuSangNoir/LeFleauDuSangNoir-Mission1-30min.html

Utiliser cette adresse plutôt qu’un double-clic local. L’ancien fichier `LeFléauDuSangNoir.html` est conservé séparément et n’est pas remplacé par cette publication.

Cette candidate ajoute le chemin des cendres, les énigmes, le boss et le rite. **Aucun kill n’est requis pour progresser.** Sur l’ancienne version partielle, tuer les monstres ne débloquait pas la suite.

## Commandes

- WASD : se déplacer.
- Souris : regarder.
- Clic : épée.
- E : interagir et faire avancer les dialogues.
- F : lanterne.
- R : soin.
- Espace : saut.
- Maj : Pas de cendre après le rite.
- M : son.
- Échap : pause.

## Modifier et publier

1. Modifier les sources directement dans `mission-1-30min/js/`, `mission-1-30min/css/` ou la page racine `LeFleauDuSangNoir-Mission1-30min.html`.
2. Conserver les scripts classiques et leur ordre dans la page racine. Ne pas les transformer en modules.
3. Exécuter les tests de scénario, de runtime et de durée avant de déclarer une modification validée.
4. **Faire un commit sur `main` après chaque modification logique.** Ne pas accumuler plusieurs modifications non poussées.
5. Attendre le déploiement GitHub Pages, puis recharger avec Ctrl+F5. Vérifier la console du navigateur et jouer la modification.
6. Joindre le résultat des tests et les limites de validation au commit ou au rapport de mission.

Ne pas recompresser, régénérer ou reformater les assets gelés dans `prologue-frames.js` et `standalone-helpers.js`. Ne pas modifier les 33 frames validées, le Sang Noir `#000000`, les cinq Rôdeurs de 45 PV, les deux invocations uniques ou le boss de 450 PV sans demande explicite.

## Structure

- `../LeFleauDuSangNoir-Mission1-30min.html` : coquille HTML, CSP et ordre des 12 scripts.
- `css/pixel-font.css` : police pixel intégrée.
- `css/menu-prologue-style.css` : menus et HUD.
- `js/three.r128.min.js` : Three.js r128 et sa licence dans `../THREE-LICENSE.txt`.
- `js/standalone-helpers.js` : helpers et assets R2 préservés.
- `js/prologue-frames.js` : frames gelées.
- `js/standalone-app-prefix.js` : fonctions de base et vue première personne.
- `js/audio-system.js` : synthèse sonore procédurale.
- `js/rodeur-system.js` : Rôdeurs.
- `js/arrival-system.js` : arrivée.
- `js/village-interactions.js` : interactions du village.
- `js/prologue-draw.js` : dessin du prologue.
- `js/mission-1-content.js` : zones, cibles et dialogues de la mission.
- `js/mission-1-system.js` : progression, énigmes, combat et rite.
- `js/menu-prologue-init.js` : initialisation et boucle principale.

## Validation et limites

Au moment de cette publication :

- 543 contrôles système PASS.
- 53 contrôles runtime PASS sur le build autonome et 53 PASS sur les scripts Pages chargés séparément, avec 80 rendus factices dans chaque runtime simulé.
- 34 contrôles du build autonome PASS.
- 165 contrôles statiques de la version multi-fichiers PASS.
- Les 15 fichiers runtime distants ont été comparés aux sources locales par taille et blob Git, sans divergence.

Les durées sont des **estimations**, pas des playtests. Le profil attentif hypothétique atteint 34,38 min au boss, 35,00 min au rite et 36,71 min pour la mission complète. Le speedrun de stress reste à 9,22 min au boss : le minimum de 30 min n’est donc pas garanti pour tous les joueurs.

La consultation HTTP et les runtimes simulés ne remplacent ni un rendu WebGL dans un vrai navigateur ni un playtest humain. Le test joueur reste nécessaire après chaque modification.
