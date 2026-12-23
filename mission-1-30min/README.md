# Mission 1 : Les Cendres de Valmire

Version candidate multi-fichiers de **LeFléauDuSangNoir**, publiée sur GitHub Pages. Cette révision restaure les anciens designs extérieurs R2 après le refus explicite de Ryan, tout en conservant les corrections fonctionnelles et le mobilier intérieur. Le périmètre de test reste le village et le chemin **jusqu’au refuge**.

## Jouer

1. Ouvrir https://super-ryan-2.github.io/LeFleauDuSangNoir/LeFleauDuSangNoir-Mission1-30min.html puis recharger avec **Ctrl+F5** pour vider l’ancienne version du cache.
2. Choisir **« Jouer la mission 1 »**, puis cliquer dans le jeu pour prendre le contrôle.
3. Retester la même zone que sur la capture refusée. Suivre le marqueur **« PRENDRE LE CHEMIN DU MOULIN »** et appuyer sur **E** devant l’enseigne du chemin. Les maisons, le puits, l’Aveugle et les autres lectures du village sont facultatifs.
4. Dans le chemin des cendres, suivre la route vers le moulin. **Seule la sortie vers le moulin est obligatoire.** Les éclats, le chariot, le corps, la maison effondrée, le refuge et l’enseigne sont facultatifs.
5. Pour cette passe de test, s’arrêter au **refuge** et signaler les défauts visuels, les collisions, la console et le rythme. Ne pas évaluer le boss, le rite ou la sortie avant d’avoir validé ces corrections.

**Aucun kill n’est requis pour progresser.** L’ancien fichier `LeFléauDuSangNoir.html` est une version partielle conservée séparément ; ne pas l’utiliser pour tester cette candidate.

## Révision après le retour de Ryan

Le revert sélectif du code est publié dans le commit `e318f0cbc149aebabae200325e5be30a5a383710`. Il ne revient pas globalement à l’ancienne version, afin de ne pas supprimer les corrections fonctionnelles.

- **Design extérieur :** les anciens blocs R2 des arbres, props, feux, portes des villageois et icônes sont restaurés à l’identique depuis `27f3b48bbf442b6f3d01c4f15673f1a6b53bf9a8`. Les cibles extérieures redeviennent des icônes pixel avec leur orientation et leur oscillation R2.
- **Ajouts refusés retirés :** les 19 arbres et rochers ajoutés au chemin, le constructeur de décorations 3D et les nouvelles barrières 3D sont supprimés. Les palissades canoniques de Valmire sont conservées sous leur forme R2 en sprites.
- **Intérieurs :** les modèles procéduraux et le mobilier des zones `house1`, `house2`, `house3` et `chapel` sont conservés. Ryan indique qu’ils semblent meilleurs, mais leur rendu réel reste à retester.
- **Corrections conservées :** portes alignées, trajectoires des PNJ hors des murs, village élargi, exploration facultative et vrai chemin extérieur. Ces points ne sont pas encore validés par un playtest complet.
- **Souris :** le correctif des dialogues avec **E** est conservé. Ryan confirme que le bug de souris a disparu dans sa capture ; **Échap** reste la pause volontaire.
- **Direction artistique :** ne plus ajouter de modèles, barrières ou décorations 3D extérieurs sans demande explicite de Ryan. Le cap reste le pixel art sombre 16 bits et les anciens designs R2 pour l’extérieur.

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
- `js/standalone-app-prefix.js` : sprites R2 extérieurs, intérieurs procéduraux et vue première personne.
- `js/audio-system.js` : synthèse sonore procédurale.
- `js/rodeur-system.js` : Rôdeurs.
- `js/arrival-system.js` : arrivée, portes R2 et trajectoires des villageois.
- `js/village-interactions.js` : interactions du village.
- `js/prologue-draw.js` : dessin du prologue.
- `js/mission-1-content.js` : zones, cibles, meubles et dialogues de la mission.
- `js/mission-1-system.js` : progression, icônes R2 extérieures, intérieurs, énigmes, combat et rite.
- `js/menu-prologue-init.js` : initialisation et boucle principale.

## Validation et limites

Sur le revert `e318f0c` :

- **660 contrôles système PASS**, dont les deux trajets directs sans interaction forcée, les sprites R2 extérieurs, le mobilier intérieur, les PNJ et les collisions du chemin.
- **61 contrôles runtime Pages simulé PASS**, avec **79 rendus factices**, dont les dialogues sans perte de capture et la sortie du chemin sans refuge ni enseigne.
- **186 contrôles statiques Pages PASS**, dont la syntaxe des 12 scripts, la CSP, les références locales, la restauration exacte des blocs R2 et les invariants de la candidate.
- Les 33 frames, les cinq pages de l’Aveugle, `menu-prologue-init.js`, `standalone-helpers.js`, `prologue-frames.js` et la coquille HTML sont inchangés.

Ces tests utilisent des DOM, renderer et Web Audio simulés. Ils ne prouvent ni le rendu WebGL réel, ni les performances, ni l’écoute, ni le plaisir de jeu. Aucun navigateur réel ni playtest humain complet n’a été validé. Ryan a seulement confirmé la disparition du bug de souris et trouvé les intérieurs meilleurs sur sa capture.

Les anciennes estimations de durée décrivaient une version avec des lectures obligatoires et **ne s’appliquent plus à cette révision**. La durée n’a pas été recalculée. Ne pas ajouter de remplissage obligatoire pour atteindre 30 minutes ; le canon de durée reste à arbitrer après un vrai playtest.
