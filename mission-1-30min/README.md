# Mission 1, candidate PC, mobile tactile et R3

Version candidate multi-fichiers de **LeFléauDuSangNoir**, runtime [`fc11a1f`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/fc11a1f387230eb6752f3e458c1537063dc73e04). Les anciens designs extérieurs R2 et les assets gelés sont conservés. **Le rendu réel, la fidélité artistique, la continuité perçue, le confort tactile et les performances ne sont pas déclarés validés.**

## Campagne unifiée courante au 30 décembre 2026

Utiliser uniquement `LeFleauDuSangNoir.html` pour lancer la campagne. L’ancien `LeFleauDuSangNoir-Mission1-30min.html` est supprimé et ne doit pas être recréé. La poursuite scriptée, `mill-hide`, la note facultative, `embrace`, les murmures et la réflexion finale sont conservés. Après le boss et le Cœur, le joueur revient à pied par l’arène, le moulin, le chemin et le village jusqu’au puits. Le rite est suivi d’un fondu au noir avant la mission 2 avec les PV et les fioles courants. Le ramassage de la clef dans la chapelle et `#exit-path` sont supprimés.

Le chandelier central de la chapelle est retiré, sans supprimer les bougies de l’autel ou les bougies murales. Le nouveau dessin et les nouvelles couleurs de la fresque sont des propositions intégrées en attente de validation artistique. Les rasters des seize surfaces marchables inspectées en M1 et des trente-deux planchers inspectés en M2 ne contiennent aucun pixel noir. Cette règle vaut aussi pour les futures missions ; sa visibilité sous éclairage et lanterne reste à tester dans un vrai navigateur.

Le reste de ce guide décrit les candidates historiques R3 à R6. Ses instructions de suppression de `mill-hide`, de remplacement d’`embrace`, de retour au menu et d’ancien chemin de sortie ne décrivent plus le build courant. Les preuves historiques ne sont pas des preuves de la campagne unifiée ; voir `tests/mission-2-unified-20261229/README.md`. L’audit courant comporte 19 contrôles. Aucun vrai navigateur, WebGL réel, écoute réelle, mesure de performance ou playtest humain n’est validé par les simulations.

## Candidate et lancement, historique R3

Ouvrir https://super-ryan-2.github.io/LeFleauDuSangNoir/LeFleauDuSangNoir-Mission1-30min.html.

- **PC :** faire **Ctrl+F5**, choisir **« Jouer la mission 1 »**, puis cliquer dans le jeu.
- **Mobile :** recharger la page sans cache et choisir **« Mobile tactile »**. La mission 1 démarre directement, sans prologue.

- [`b911919`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/b911919f08022e3c3ec0356276efe9cfa362b5ff) (30/6, 3 fichiers) : Corrige le sol du moulin et la saisie des PV.
- [`73726b5`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/73726b5f1672c003dfa2c3f599b0fd40351f269e) (38/72, 4 fichiers) : Remplace la cachette du moulin par une note et texture les vannes.
- [`1307c7d`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/1307c7decd6f85eb8e81cc86997060a84e138c19) (285/54, 4 fichiers) : Corrige l’arène, les attaques et la relique de la Mère.
- [`37511de`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/37511de4d6a9c2a6d3495613852e628c8b235b26) (62/120, 5 fichiers) : Termine le rite par un fondu au noir.
- [`cfd1345`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/cfd1345eb82fba75de8b25236061d21d127d757c) (416/17, 3 fichiers) : Ajoute un mode tactile mobile à la mission 1.
- [`fc11a1f`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/fc11a1f387230eb6752f3e458c1537063dc73e04) (9065/89, 21 fichiers) : Rend les PNJ tuables, ajoute la fuite intérieure et corrige les Rôdeurs R3.

Le présent guide appartient à un lot documentaire distinct de dix fichiers qui référence le runtime `fc11a1f`. Le HEAD de `main` fait foi ; le SHA du commit documentaire n’est pas répété dans ses documents.

## PNJ et Rôdeurs R3

Le runtime `fc11a1f` concerne seulement la candidate de la mission 1. Les cinq PNJ présents, quatre fuyards et le villageois aveugle, ont 45 PV et meurent après trois coups de 20 dégâts, avec une mort de 0,9 s. Dans les maisons accessibles, ils fuient directement à l’opposé du joueur à 2,35 m/s avec collisions et continuité aux seuils. Aucun kill ne conditionne un objectif, une clef ou une récompense. Les six frames et les cinq pages de dialogue de l’Aveugle sont inchangées.

Les yeux R3 sont recalés à la demande de Ryan. Le saignement utilise 45 variantes noires ajoutées aux 15 frames de base, soit 60 rasters RLE partagés, sans changer les PV ni les dégâts. Les 33 frames gelées, les 100 couleurs, le Sang Noir `#000000`, les 12 scripts, les cinq Rôdeurs de 45 PV, les deux invocations et le boss de 450 PV sont préservés. Le design global des Rôdeurs, les aplats très massifs du stage 3 et le rendu navigateur restent en attente de validation.

## Révision du village, de la témoin et du chemin du moulin

- **Distribution arbitrée par Ryan :** `village`, `house1`, `house2` et `house3` ne contiennent plus aucun Rôdeur. Trois rencontres de 45 PV sont placées dans `millPath` : `rodeur-path-1` à `(38, 64)`, `rodeur-path-2` à `(38, -2)` et `rodeur-path-3` à `(38, -120)`. Les deux Rôdeurs de `millExterior` sont conservés, soit cinq rencontres principales et deux invocations. Aucun kill ne devient requis.
- **Progression :** l’ancien prérequis `house1Hit` est supprimé. La lanterne et la cachette de `house1` restent utilisables sans combattre. Le premier aggro d’un Rôdeur de `millPath` affiche une fois par partie le tutoriel facultatif de l’épée, adapté au clic PC ou au bouton tactile. Le message ne se répète pas lors d’un nouvel aggro dans la même partie.
- **Scène de la témoin :** la façade existante de la maison d’indice `10`, variante `2`, porte une vraie porte animée. La porte mesurée est à `(-15.829, -7.5)` et son accès à `(-13.704, -7.5)`. L’ouverture dure `0,75 s`, l’observation `1,35 s`, le murmure `2,6 s`, la fermeture `0,18 s` et la révélation du corps `0,5 s`. Les textes immersifs reprennent exactement la scène arbitrée, sans voix et sans afficher la phrase analytique sur le « il ». Le claquement réutilise `playDoorSlam(1)`.
- **Corps et dialogues préservés :** le corps utilise le cadavre existant de variante `1`, dont les pixels de Sang Noir restent `#000000`. Il n’ajoute ni cible, ni prompt, ni examen obligatoire. `door-shadow` reste à `(-3, -11)` avec son texte intact. Les sous-titres de la témoin sont non modaux et prévus pour PC, tactile, petits écrans et grandes subtilités.
- **Animations procédurales :** la frame de marche des villageois extérieurs et intérieurs suit la distance réellement parcourue, avec un cycle de `1,6 m`, au lieu du seul temps écoulé. Le bobbing suit le même cycle. La respiration au repos est limitée à `0,008 m`. Une frame à `step = 0` fige position, frame, bobbing et distance, et l’option d’animation est appliquée à ces marches et à la respiration. Aucune frame native n’est redessinée.

### Preuves logicielles de cette révision

La suite ciblée passe **45/45** et ses **9/9 mutants** sont détectés par le contrôle attendu. La syntaxe passe **12/12**, le sound design **97/97** et l’entrée des fuyards **28/28**. La comparaison à la baseline préserve **36/36 assets communs**, les noyaux de frames et d’audio, les quatre blocs souris/dialogue, l’ordre des 12 scripts et **445 couleurs uniques avant comme après**. Sur les **52 blocs de cibles**, **49** sont strictement identiques et seuls `house1-lamp`, `house1-hide` et `house1-exit` changent, comme autorisé par le déplacement du tutoriel. Ces compteurs mesurent des périmètres distincts et ne sont pas additionnés.

Les commandes et les rapports sont dans [le guide de test](../tests/village-moulin-20261228/README.md). Il s’agit de simulations Node et de comparaisons de fichiers, pas d’un vrai navigateur, de WebGL, d’une inspection visuelle réelle, de performances ou d’un playtest humain. Les anciens harnais R3/R4/R5 et `tests/test-mere-assets.js` ne sont pas réécrits ni présentés comme rejoués.

## Commandes tactiles

- Joystick à gauche : se déplacer.
- Glissement dans la zone caméra : regarder.
- Boutons **Épée, E, Saut, Dash, Soin, Lampe et Pause** : réutiliser les actions existantes.
- Les Pointer Events multi-touch avec capture permettent de combiner déplacement, caméra et action. Le pointer lock et l’overlay souris ne sont pas utilisés en mode mobile.
- Les commandes sont masquées pendant les dialogues, pauses et blackouts. La reprise et le respawn sont immédiatement contrôlables.
- **Recommencer le prologue** est masqué dans la pause mobile et reste visible dans la pause PC.

## Point tactile mobile à tester après levée du blocage outillage

Vérifier le bouton **Mobile tactile**, le démarrage direct, le joystick, la caméra, les sept boutons, une interaction **E**, un dialogue, la pause, la reprise et un respawn. Contrôler aussi les safe-areas, l’absence de zoom ou de scroll parasite et la possibilité de combiner déplacement et action. Ne pas déduire ces ressentis des simulations.

## Six points PC à tester, sans étendre le périmètre

1. **Sol du moulin** : approcher `#mill-door` et vérifier qu’aucun clignotement ou chevauchement n’apparaît devant la porte. Contrôle logiciel : trois segments, union 105,48 m², recouvrement 0, précision 0,001 m.
2. **Note et vannes** : lire `#mill-puzzle-note`, qui donne œil, main, cœur et la réinitialisation. Vérifier les matières et symboles des trois vannes. `#mill-hide` est retiré, `#house1-hide` est conservé. Une erreur réinitialise l’énigme sans poursuite ni dégât.
3. **Mère vivante** : vérifier que sa tête ne touche plus le plafond et observer les deux mains qui frappent le sol. L’arène passe à 7 m, le boss reste à 4 × 5 m. `groundSlam` possède deux télégraphes, inflige 25 dégâts même pendant un saut, avec pose de 0,22 s et rayon de 0,88 m.
4. **Mort et relique** : vérifier que le cadavre reste au sol, sans halo thoracique, et que `#heart-relic` est colorée et distincte du cadavre. La relique `digitizedRelic` fait 17 × 27 pixels, avec 222 pixels opaques et sept couleurs existantes.
5. **Mode développement F3** : saisir une valeur de PV, quitter le champ puis cliquer **Appliquer**. Vérifier aussi Entrée, une valeur vide ou invalide sans effet, le bornage à `mission.getMaxHp()` et la mort à 0 PV. Le HTML conserve `max="125"`.
6. **Fin du rite** : après la récompense, vérifier le fondu de 2,4 s, le maintien noir de 0,8 s et le retour au menu. La zone `exit` et les zones `exit-path`/`exit-finish` restent supprimées dans cette candidate. Ne pas tester une sortie du village ; le tutoriel facultatif du chemin est décrit plus haut.

**Aucun kill n’est requis pour les objectifs, clefs ou récompenses.** Les cinq PNJ de cette candidate peuvent néanmoins être tués, sans généraliser ce mécanisme aux autres missions. L’ancien fichier `LeFléauDuSangNoir.html` est une version partielle conservée séparément ; ne pas l’utiliser pour tester cette candidate.

## Corrections et causes

- **Mobile :** le menu et les entrées étaient conçus pour clavier, souris et pointer lock. Le bouton `mobile-game` et les Pointer Events multi-touch ajoutent une interface tactile sans réécrire le noyau, les dialogues ou les assets.
- **Pause mobile :** la relecture a détecté que « Recommencer le prologue » pouvait faire quitter le mode tactile. `restartPrologueButton.classList.toggle("hidden", mobileMode)` masque ce bouton seulement en mobile ; deux contrôles couvrent ce garde-fou et sa visibilité PC.
- **Sol :** les deux anciens plans se chevauchaient sur 6,12 m² à `y=-0,02`. Le second segment mesure maintenant 22,2 m et une bande de jointure couvre `x=[6 ; 6,2]`.
- **Moulin :** `#mill-puzzle-note` remplace seulement `#mill-hide` et reste facultative. Les vannes réutilisent les matières et palettes existantes.
- **Mère, historique :** l’ancienne hauteur de 4,2 m plaçait la tête dans le plafond. `groundSlam` remplaçait `embrace` dans cette candidate R6. La campagne courante conserve les deux attaques. Les 450 PV et les deux invocations sont préservés.
- **Mort :** l’ancien billboard vertical centré à `height/2` disparaissait après 2,5 s et conservait temporairement le halo. La frame `dead` est maintenant horizontale et persistante à `y=0.08`, avec `deadOpaqueBounds [2,38,61,77]`. L’ordre Euler `YXZ` est explicite dans `mereMesh.rotation.set(-Math.PI / 2, mereYaw, 0, "YXZ")` : le yaw ne peut plus incliner le plan selon l’ancien ordre `XYZ`. Le test world-space vérifie la normale verticale, les quatre coins à `y=0.08` et l’alignement du centre opaque sur huit yaw.
- **Quatrième fuyard :** `#door-man` est le repère F3 d’une interaction, pas le nom du sprite visible. Le sprite `arrival-villager-3` restait devant la façade parce que son `interiorZone` était `null` et que l’ancienne branche d’arrivée le laissait visible indéfiniment. Sa traversée continue dure maintenant **0,65 s**, de `(3.678, -6.2)` à `(5.158, -6.2)`. La porte réelle mesurée est à `x=4.673` et la façade à `x=4.708` : le centre du sprite franchit donc la façade et termine **0,45 m derrière elle** avant d’être masqué. La porte se referme une seule fois, sans intérieur jouable ajouté. Pause, reset, mort pendant l’entrée, hors écran et changement de zone sont couverts ; une mort après franchissement replace le corps hors du collider par résolution de collision. Les trois relais intérieurs existants sont préservés.
- **Relique :** cible séparée `digitizedRelic`, RLE/`daRawFill` sans `px()`, ancrage absolu `[34,31]`, ancrage crop `[8,10]`, SHA pixels `d9433702e52704a2431fd8e9ae4d083b6fb46e5b9fb69e8b2284ff1f3d6826af`.
- **F3 :** l’ancien rafraîchissement réécrivait le champ depuis `playerHealth` dès la perte de focus. `devHealthDraft` conserve désormais la saisie jusqu’à Appliquer ou Entrée.
- **Rite :** neuf objectifs requis au lieu de onze ; dash et 125 PV conservés. Le retour au menu est un choix d’implémentation, pas une validation narrative.

## Mode développement F3

- **Vitesse :** multiplicateur de **0,25 à 4**.
- **Lanterne :** puissance de **0 à 8**, portée de **1 à 30**.
- **Vie :** saisie exacte, Appliquer, Entrée et boutons **−25, −5, +5, +25**. Le brouillon survit à la perte de focus et au rafraîchissement.
- **Repères :** collisions, interactions avec `#id`, attaques et télégraphes, épée, PNJ et cercle d’arène. Ce sont des outils de développement, pas des icônes de jeu.

## Modifier et publier

1. Modifier seulement les sources Pages autorisées et conserver les **12 scripts classiques et leur ordre**.
2. Exécuter les tests et contre-tests sur les fichiers du commit exact. Injecter les régressions dans des copies temporaires, jamais dans le candidat.
3. **Faire un commit sur `main` après chaque modification logique**, revérifier le HEAD avant chaque push, puis le diff, les blobs et les contenus.
4. Attendre GitHub Pages, recharger sans cache, vérifier la console et tester sur PC et sur un appareil mobile réel. Les blobs prouvent le dépôt, pas les fichiers rechargés.
5. Pour les anciennes candidates, cette étape mentionnait 18 contrôles. La règle courante est de recharger le skill `amelioration-lefleau` et d’exécuter ses 19 contrôles avant tout playtest humain. Ne pas modifier sa checklist validée sans accord.

Le correctif ciblé du cadavre, ses commandes, ses contre-tests et ses limites sont documentés dans [le guide de test](../tests/boss-carcasse-20261227/README.md). Celui du quatrième fuyard est documenté dans [son guide de test](../tests/pnj-fuyard-20261227/README.md) : **28/28** contrôles ciblés, **341/341** contrôles runtime pour chacun des harnais R3, R4 et R5, **90/90** contrôles feedback avec baseline, **12/12** syntaxe et **7/7** mutations détectées, avec témoin candidate PASS et baseline détectée. Ces compteurs sont distincts et non additifs. La contradiction entre le renvoi historique à 18 contrôles et la checklist actuelle de 19 contrôles est signalée dans l’audit, sans correction silencieuse.

Ne pas recompresser les assets gelés. Ne pas modifier les **33 frames**, les **15 frames de base R3 et leurs 45 variantes provisoires**, le Sang Noir `#000000`, les dialogues non concernés, les **cinq Rôdeurs de 45 PV**, les **deux invocations** ou le **boss de 450 PV**. Aucun kill requis pour les objectifs ou récompenses, FPS, arme à feu ou voix. Ne pas ajouter de décor 3D extérieur sans arbitrage.


## Animation R6 de la Mère des Cendres

Ryan a validé la planche puis demandé son intégration. Le boss utilise maintenant `idle`, `walk`, `ashRain`, `groundSlam` et `dead` en **64 × 80**, avec **bras intégrés** aux sprites et palette de 43 couleurs. `walk` est choisi uniquement après un déplacement réel mesuré ; une collision qui bloque le boss laisse `idle`. Les attaques `rain`, `sweep` et `fireline` utilisent `ashRain`, tandis que `groundSlam` conserve sa pose de windup et d’impact. Les mains 3D restent disponibles pour la logique mais sont masquées, et le cœur suit une ancre propre à chaque frame.

Les 450 PV, dégâts, timings, cibles logiques, télégraphes, cadavre horizontal, relique, dialogues et assets gelés ne changent pas. Les limites sources sont conservées : doigts d’`ashRain` au bord haut, griffes du pied gauche de `groundSlam` au bord gauche et trois petites composantes isolées dans `ashRain`. Les preuves et contre-tests logiciels sont dans [le guide R6](../tests/mere-animation-20261227/README.md). Aucun rendu navigateur ou WebGL n’est déclaré validé, et aucun playtest n’est demandé tant que le harnais historique n’est pas arbitré.

## Validation et limites

Preuves R3 historiques, non toutes rejouées dans ce chantier : syntaxe **12/12**, assets/RLE/préservation/manifestes **431/431** en `PASS_LOGICIEL_SEULEMENT`, runtime Node simulé **338/338** en `PASS_SOFTWARE_ONLY` et contre-tests jetables **9/9**. Le runtime R3 a été rejoué séparément sur la candidate corrigée : **341/341**. La planche native historique contient 60 frames. Ces compteurs sont distincts des compteurs mobiles précédents et non additifs.

Compteurs mobiles historiques `cfd1345`, non rejoués sur R3 : syntaxe **12/12**, contrôle statique mobile **18/18**, tactile simulé **41/41** avec 90 rendus factices, runtime feedback **26/26**, menu/F3/rite PC **24/24** avec 107 rendus factices et supplément final **91/91** avec 44 rendus factices, ces trois derniers avec `finalMode: "playing"`. Préservation **17/17**, continuité **123/123**, chemins **7/7 avec 4/4**, interactions moulin **72/72**, chemins moulin **38/38 avec 21/21 et trois transitions automatiques**, scène **23/23** en `PASS_PARTIAL_SOFTWARE_ONLY`. Contre-tests finaux **10/10 + 5/5**, moulin **16/16 + 3/3**, détections boss **20/20**. Le rejeu boss est **2/3** uniquement parce que le harnais d’assets historique échoue, avec `baseUnchanged: true` et `knownAssetHarnessFailureOnly: true`.

**Erratum assets :** `tests/test-mere-assets.js:172:66` lit encore `mission1Candidate.newAssets.find(...)`, alors que le manifeste courant utilise `embeddedManifestSync.newEmbeddedAssets`. Le test sort en échec après **34 contrôles réussis** sur `TypeError: Cannot read properties of undefined (reading 'find')`. L’ancien résultat **43/43 est retiré comme preuve courante**. Aucun défaut du jeu n’est confirmé par cette erreur, mais le harnais n’a pas été corrigé sans l’accord de Ryan. L’ancien invariant documentaire **95** lisait d’anciens rapports `stage4` ; il n’est pas rejoué ni revendiqué comme preuve fraîche. Tous les compteurs sont distincts et non additifs.

Pour la passe mobile `cfd1345`, la vérification des couleurs comparait les ensembles de littéraux hexadécimaux des 16 fichiers runtime : **445 avant et 445 après**. Pour R3, le contrôle porte sur 15 fichiers runtime : **444 avant et 444 après**, aucune couleur unique ajoutée ou supprimée, et la palette de personnages reste à **100 couleurs**. Les occurrences peuvent être déplacées ou réutilisées ; ce contrôle ne mesure pas le rendu sous la lanterne.

`resetRiteFade()` utilise `blackout.style.opacity = ""`. La régression qui rendait aussi transparents les noirs de mort et de prologue est détectée par le contre-test `normal-blackout-transparent`, puis le candidat corrigé passe les 24 contrôles menu.

Pages à `fc11a1f` reste **PASS_PARTIAL** : le nouveau `tests/r3/reports/native-sheet.json` est servi et comparé exactement, **14 624 octets**, SHA-256 `c05cd46bfc8b37e50bd41144be4f66d106dc7d727bf454ea6efd1cf3205aba51`. Le SVG R3 est reconnu mais son contenu n’est pas lisible comme texte par l’outil. HTML seulement extrait, HTML brut et libellés non comparés, zéro JavaScript servi comparé et `runtimeDeploymentProven: false`. Ne pas rouvrir les URL JavaScript précédemment refusées.

Ces tests utilisent des DOM, Pointer Events, renderer et Web Audio simulés ainsi que des rendus logiciels. Ils ne prouvent ni le rendu WebGL, la lumière, l’occlusion, la caméra, les performances, la console réelle, le multi-touch physique ou le ressenti. **Aucun navigateur réel automatisé, appareil mobile, playtest humain ou validation artistique de Ryan n’a été réalisé sur cette révision R3.** Aucun playtest n’est demandé tant que l’échec du harnais local n’est pas traité ou explicitement arbitré.