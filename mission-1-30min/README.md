# Mission 1 : Les Cendres de Valmire

Version candidate multi-fichiers de **LeFléauDuSangNoir**, publiée sur GitHub Pages. Les anciens designs extérieurs R2 sont conservés. La dernière passe retire les images de porte flottantes et révise les matières des intérieurs, sans valider leur rendu à la place de Ryan. Le périmètre de test reste le village et le chemin **jusqu’au refuge**.

## Jouer

1. Ouvrir https://super-ryan-2.github.io/LeFleauDuSangNoir/LeFleauDuSangNoir-Mission1-30min.html puis recharger avec **Ctrl+F5** pour vider l’ancienne version du cache.
2. Choisir **« Jouer la mission 1 »**, puis cliquer dans le jeu pour prendre le contrôle.
3. Approcher la première maison : aucune image de porte ne doit flotter devant la façade. Appuyer sur **E** devant le seuil pour entrer. Il s’agit d’une transition d’interaction, pas d’un passage physique continu à travers la façade.
4. Dans la première maison, examiner le foyer froid avec **E** et juger les couleurs réelles du bois, de la pierre, du métal et des bûches sous la lanterne. Vérifier aussi que le mobilier ne bloque pas le déplacement.
5. Suivre le marqueur **« PRENDRE LE CHEMIN DU MOULIN »**. Les maisons, le puits, l’Aveugle et les autres lectures du village sont facultatifs. Dans le chemin, seule la sortie vers le moulin est obligatoire.
6. Pour cette passe, s’arrêter au **refuge** et signaler les défauts visuels, les collisions, la console et le rythme. Ne pas évaluer le boss, le rite ou la sortie avant d’avoir validé ces corrections.

**Aucun kill n’est requis pour progresser.** L’ancien fichier `LeFléauDuSangNoir.html` est une version partielle conservée séparément ; ne pas l’utiliser pour tester cette candidate.

## Révisions publiées

- **Extérieur R2 :** le commit `e318f0cbc149aebabae200325e5be30a5a383710` restaure les anciens blocs R2 et retire les décorations ainsi que les barrières 3D ajoutées sans demande. Ne plus ajouter de modèles, barrières ou décorations 3D extérieurs sans accord explicite de Ryan.
- **Portes flottantes :** le commit `6d0001dae54ea6f18f32f5d8c7cbcf2a4f4abf51` supprime la cible `gate`, le drapeau `gateOpen` et les images de porte devant les façades. Le commit `68974e69b0c6b28ce5d6765c2f9727ca08f928a0` répare la publication complète du système. Sept cibles conservent leur interaction **E** avec `hideIcon: true` : les seuils de `house1`, `house2`, `house3`, `chapel` et trois portes de PNJ. Les vraies portes R2 des villageois restent visibles.
- **Matières intérieures :** le commit `8639703783e382a4a2d67844afc0cbcc996c1266` corrige la conversion sRGB uniquement dans `house1`, `house2`, `house3` et `chapel`. Cinq textures natives 16 × 16 mutualisées ajoutent du détail au bois, à la pierre, au métal, au tissu et au bois carbonisé. Ce sont des multiplicateurs en `THREE.LinearEncoding`, pas de nouveaux albedos sRGB. Les planches, pieds, pierres, bûches, cendres, anses et pieds du chaudron sont détaillés sans nouvelle couleur hors des palettes existantes.
- **Périmètre préservé :** correctif de souris, mobilier procédural, alignement des seuils, trajectoires des PNJ hors des murs, village élargi, exploration facultative et vrai chemin extérieur. Les intérieurs restent une proposition à juger dans le jeu, pas un design validé.
- **Souris :** le correctif des dialogues avec **E** est conservé. Ryan a confirmé la disparition du bug précédent ; **Échap** reste la pause volontaire.

## Commandes

- **WASD** : se déplacer.
- **Souris** : regarder.
- **Clic** : épée pendant le contrôle.
- **E** : interagir, entrer dans les maisons par leur seuil et faire avancer les dialogues sans perdre le contrôle.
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

Sur les sources publiées dans `8639703783e382a4a2d67844afc0cbcc996c1266` :

- **845 contrôles système PASS**, dont les trajets directs, les collisions, les PNJ, les interactions **E** sans icône flottante et le périmètre extérieur R2.
- **66 contrôles runtime Pages simulé PASS**, avec **80 rendus factices**, dont l’entrée par **E** et les matériaux du chaudron après une transition simulée.
- **203 contrôles statiques Pages PASS** et syntaxe des **12 scripts** vérifiée avec `node --check`.
- **33 contrôles PASS** sur l’export des géométries, matériaux et textures utilisés pour la planche logicielle. L’inspection de cette planche distingue mieux les matières, mais ce n’est pas une capture WebGL.
- Aucun avertissement Three.js dans les tests système et runtime. Les avertissements Node `UNDICI-EHPA` sont environnementaux et sans rapport avec le jeu.

Ces tests utilisent des DOM, renderer et Web Audio simulés. Ils ne prouvent ni le rendu WebGL réel, ni les couleurs sous la lanterne, ni les performances, ni l’écoute, ni le plaisir de jeu. Aucun navigateur réel ni playtest humain complet n’a été validé. Ryan a confirmé la disparition du bug de souris, mais son dernier retour refuse les portes flottantes et demande une nette amélioration des objets et de leurs couleurs.

Les anciennes estimations de durée décrivaient une version avec des lectures obligatoires et **ne s’appliquent plus à cette révision**. La durée n’a pas été recalculée. Ne pas ajouter de remplissage obligatoire pour atteindre 30 minutes ; le canon de durée reste à arbitrer après un vrai playtest.
