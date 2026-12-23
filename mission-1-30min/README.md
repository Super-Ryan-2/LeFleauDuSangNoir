# Mission 1 : Les Cendres de Valmire

Version candidate multi-fichiers de **LeFléauDuSangNoir**, publiée sur GitHub Pages. Cette révision corrige le village et le chemin extérieur **jusqu’au refuge**, avant tout nouveau test des étapes suivantes.

## Jouer

1. Ouvrir https://super-ryan-2.github.io/LeFleauDuSangNoir/LeFleauDuSangNoir-Mission1-30min.html puis recharger avec **Ctrl+F5** pour vider l’ancienne version du cache.
2. Choisir **« Jouer la mission 1 »**, puis cliquer dans le jeu pour prendre le contrôle.
3. Suivre le marqueur **« PRENDRE LE CHEMIN DU MOULIN »** et appuyer sur **E** devant l’enseigne du chemin. Les maisons, le puits, l’Aveugle et les autres lectures du village sont facultatifs.
4. Dans le chemin des cendres, suivre la route centrale de terre. **Seule la sortie vers le moulin est obligatoire.** Les éclats, le chariot, le corps, la maison effondrée, le refuge et l’enseigne sont facultatifs.
5. Pour cette passe de test, s’arrêter au **refuge** et signaler les défauts visuels, les collisions, la console et le rythme. Ne pas évaluer le boss, le rite ou la sortie avant d’avoir validé ces corrections.

**Aucun kill n’est requis pour progresser.** L’ancien fichier `LeFléauDuSangNoir.html` est une version partielle conservée séparément ; ne pas l’utiliser pour tester cette candidate.

## Corrections de cette révision

- Les anciennes images flottantes des interactions sont remplacées par des modèles procéduraux 3D ancrés, sans oscillation ni orientation vers la caméra.
- Les portes possèdent un dormant, un linteau et un vantail alignés sur leur interaction.
- Le village est élargi, la cloche et l’Aveugle sont écartés des murs, et les trajectoires des villageois évitent les obstacles.
- Les maisons et la chapelle contiennent des meubles 3D alignés sur leurs collisions.
- Les dialogues se lisent avec **E** sans quitter la capture du pointeur ni afficher un clic de reprise. **Échap** reste la pause volontaire.
- Le chemin du moulin est un extérieur avec sol, route de terre, barrières, arbres, rochers et herbes. Il ne contient plus de murs latéraux de grande maison ni de lectures obligatoires tous les quelques mètres.

## Commandes

- **WASD** : se déplacer.
- **Souris** : regarder.
- **Clic** : épée pendant le contrôle.
- **E** : interagir et faire avancer les dialogues sans perdre le contrôle.
- **F** : lanterne.
- **R** : soin.
- **Espace** : saut.
- **Maj** : Pas de cendre après le rite.
- **M** : son.
- **Échap** : pause.

## Modifier et publier

1. Modifier les sources directement dans `mission-1-30min/js/`, `mission-1-30min/css/` ou la page racine `LeFleauDuSangNoir-Mission1-30min.html`.
2. Conserver les 12 scripts classiques et leur ordre dans la page racine. Ne pas les transformer en modules.
3. Exécuter les tests disponibles dans l’environnement de développement avant de déclarer une modification validée. Les scripts de test ne sont pas encore publiés dans ce dossier Pages.
4. **Faire un commit sur `main` après chaque modification logique.** Ne pas accumuler plusieurs modifications non poussées.
5. Vérifier le commit et les blobs distants, attendre GitHub Pages, puis recharger avec **Ctrl+F5**.
6. Vérifier la console et jouer la modification dans un vrai navigateur. Joindre les résultats et les limites de validation au rapport de mission.

Ne pas recompresser, régénérer ou reformater les assets gelés dans `prologue-frames.js` et `standalone-helpers.js`. Ne pas modifier les 33 frames validées, le Sang Noir `#000000`, les cinq Rôdeurs de 45 PV, les deux invocations uniques ou le boss de 450 PV sans demande explicite. Ne pas réécrire le dialogue de l’Aveugle à la place de Ryan.

## Structure

- `../LeFleauDuSangNoir-Mission1-30min.html` : coquille HTML, CSP et ordre des 12 scripts.
- `css/pixel-font.css` : police pixel intégrée.
- `css/menu-prologue-style.css` : menus et HUD.
- `js/three.r128.min.js` : Three.js r128 et sa licence dans `../THREE-LICENSE.txt`.
- `js/standalone-helpers.js` : helpers et assets R2 préservés.
- `js/prologue-frames.js` : frames gelées.
- `js/standalone-app-prefix.js` : fonctions de base, modèles 3D et vue première personne.
- `js/audio-system.js` : synthèse sonore procédurale.
- `js/rodeur-system.js` : Rôdeurs.
- `js/arrival-system.js` : arrivée et trajectoires des villageois.
- `js/village-interactions.js` : interactions du village.
- `js/prologue-draw.js` : dessin du prologue.
- `js/mission-1-content.js` : zones, cibles, meubles et dialogues de la mission.
- `js/mission-1-system.js` : progression, modèles de zone, énigmes, combat et rite.
- `js/menu-prologue-init.js` : initialisation et boucle principale.

## Validation et limites

Sur cette révision :

- **757 contrôles système PASS**, dont les deux trajets directs sans interaction forcée, les modèles 3D, les meubles, les PNJ et les collisions du chemin.
- **61 contrôles runtime Pages simulé PASS**, avec **79 rendus factices**, dont les dialogues sans perte de capture et la sortie du chemin sans refuge ni enseigne.
- **183 contrôles statiques Pages PASS**, dont la syntaxe des 12 scripts, la CSP, les références locales et les invariants de la candidate.
- **17 fichiers sur 17** réconciliés avec GitHub par taille, SHA-256 et blob Git, avec 20 contrôles de déploiement PASS.

Ces tests utilisent des DOM, renderer et Web Audio simulés. Ils ne prouvent ni le rendu WebGL réel, ni les performances, ni l’écoute, ni le plaisir de jeu. Aucun navigateur réel ni playtest humain n’a été validé.

Les anciennes estimations de durée décrivaient une version avec des lectures obligatoires et **ne s’appliquent plus à cette révision**. La durée n’a pas été recalculée. Ne pas ajouter de remplissage obligatoire pour atteindre 30 minutes ; le canon de durée reste à arbitrer après un vrai playtest.
