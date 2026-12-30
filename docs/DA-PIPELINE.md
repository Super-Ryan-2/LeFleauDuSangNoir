# Pipeline DA commun : LeFléauDuSangNoir

**Statut :** règle obligatoire pour les assets actuels et futurs du jeu en développement. Le manifeste lisible par les builds et les tests est `da-manifest.json`.

## Chaîne de production

1. Conserver la source originale et son SHA-256.
2. Détourer ou recadrer sans écraser la source.
3. Réduire à la résolution native de la famille : personnages 48 × 80 ou 64 × 80, prologue 384 × 216 dans un canvas de mêmes dimensions, décors selon leur raster déclaré.
4. Appliquer le contraste, la luminosité et la désaturation de la famille.
5. Quantifier vers une palette fixe du manifeste, avec dithering ordonné Bayer 4×4. Ne pas ajouter de couleurs au cas par cas dans le code.
6. Encoder en RLE hors ligne pour les planches numérisées, puis décoder les indices déjà quantifiés avec `daRawFill`, sans `px()` ni requantification dans le runtime. Pour les textures procédurales, passer exclusivement par `pixelTexture()` puis `px()` ; le post-traitement commun y applique la famille active.
7. Afficher en nearest-neighbor : `imageSmoothingEnabled = false`, `NearestFilter`, pas de mipmaps et `image-rendering: pixelated`.
8. Exporter les textures et les géométries effectivement instanciées par le build, produire une planche native et l’inspecter, puis lancer les tests de palette, de RLE, de collisions et de préservation avant commit sur `main`. Une planche régénérée séparément ne constitue pas une preuve du contenu du build.

Pour la candidate Pages, les scripts sont les fichiers de `mission-1-30min/js/` et les styles ceux de `mission-1-30min/css/`. Extraire les preuves de ces fichiers externes, sans recompresser les assets gelés. **Faire un commit sur `main` après chaque modification logique**, puis attendre Pages, recharger avec Ctrl+F5 et tester dans un vrai navigateur. Ne pas utiliser le dossier Desktop historique comme source de publication.

## Campagne unifiée et corrections M1, révision courante du 30 décembre 2026

Le point d’entrée unique `LeFleauDuSangNoir.html` charge les 12 scripts classiques dans leur ordre relatif, puis les 8 scripts de mission 2 avant le menu. L’ancien alias `LeFleauDuSangNoir-Mission1-30min.html` est supprimé. La poursuite, la cachette, `mill-hide`, `embrace`, le tutoriel du dash, les murmures et la réflexion finale sont conservés. Après le boss et le Cœur, le joueur revient à pied par l’arène, le moulin, le chemin et le village. Un fondu au noir suit le rite avant l’entrée directe dans le monastère avec les PV et les fioles courants.

Sept corrections du retour M1 sont intégrées : retour à pied, fondu après le rite, suppression du ramassage de la clef de chapelle et de `#exit-path`, nouveau dessin, couleurs de fresque reprises, chandelier central retiré et suppression du noir dans les rasters de surfaces marchables. Le nouveau dessin et la fresque sont des propositions en attente de validation artistique. Les seize surfaces M1 et les trente-deux planchers M2 inspectés ne contiennent aucun pixel `#000000`. Cette règle vaut pour les futures missions ; elle ne prouve pas l’absence de sol noir à l’écran sous éclairage, lanterne ou brouillard.

Le runtime Three.js, les assets et l’audio de mission 2 restent des choix provisoires réversibles. Ils ne valident ni le canon, ni la direction artistique, ni le mix, ni l’équilibrage. Les textes intégraux absents de la page du couronnement et de la lettre de la galerie est ne sont pas inventés ; ces props restent non interactifs.

Le manifeste passe en version 1.7.0, révision visuelle `2026-12-30-M1-FEEDBACK`, et reste synchronisé avec le bloc `DA_MANIFEST` de `standalone-helpers.js`. Six assets du retour sont déclarés : `mission1-chapel-drawing-v11`, `mission1-chapel-fresco-a`, `ground-mud`, `road-cobbles`, `m2-stone-floor` et `m2-wood-floor`. Aucune nouvelle couleur ni approbation artistique n’est présumée. Les cinq déclarations M2 provisoires restent autorisées. Les déclarations `mission-2-actors` et `mission-2-choeur-ecorche` restent bloquées pendant l’arbitrage explicite de Ryan sur les deux rouges déjà présents dans la baseline.

Les sept sources PNG de ce lot sont conservées dans des wrappers SVG texte avec `xlink:href="data:image/png;base64,..."`. Ce format évite la corruption des fichiers binaires par le connecteur GitHub disponible et conserve une image consultable. Les champs `sourceSha256` et `nativeSha256` portent sur les octets PNG décodés, pas sur le wrapper SVG. Les tests décodent chaque data URI et vérifient la signature PNG, les dimensions et le SHA-256. `SHA256SUMS.txt` couvre séparément les fichiers SVG texte. Aucun pixel ni aucune fonction du runtime n’est changé par cette conversion.

Le contrôle `tests/mission-2-unified-20261229/test_color_scope.js` compare les littéraux normalisés à la baseline HEAD et à la liste explicite du candidat. Les retraits, ajouts et lignes de couleur autorisés sont énumérés dans `color-feedback-scope.json`, pas déduits du diff lui-même. Les retraits globaux autorisés sont `#010208`, `#0a0d12`, `#0c1016`, `#10151c`, `#11151c`, `#121820`, `#151a22`, `#1b2128`, `#20241f`, `#242b34`, `#292a2d`, `#454952` et `#777d8c`. Les ajouts limités à `mission-2-assets.js` sont `#303741`, `#44382e`, `#454c52`, `#886a58` et `#ffffff`. Le blanc neutre `#ffffff` n’est contrôlé que sur les trois lignes explicitement listées, deux dans `standalone-app-prefix.js` et une dans `mission-2-assets.js`.

`prologue-frames.js`, `rodeur-system.js` et `three.r128.min.js` sont comparés par SHA-256. Dans `standalone-helpers.js`, seuls `DA_MANIFEST`, `getGroundTexture`, `getRoadTexture` et le bloc borné `MISSION1 CHAPEL FEEDBACK DIGITIZED` peuvent différer. Le Sang Noir reste `#000000` et les 33 frames, palettes et assets gelés restent préservés.

Les rapports DA et couleurs sont des preuves logicielles. Ils ne mesurent pas les couleurs calculées dynamiquement, le rendu sous lanterne, le WebGL réel, l’écoute, les performances ou le playtest humain. Le déploiement Pages doit être vérifié séparément sur le commit exact.

## Campagne unifiée et mission 2, historique du 29 décembre 2026

La révision précédente restaurait la poursuite et la cachette, `mill-hide`, `embrace`, la sortie, le tutoriel du dash, les murmures et la réflexion finale, avec un manifeste 1.6.0. Les mentions de cette section décrivant l’ancien chemin de sortie ou l’ancien tutoriel de sortie sont historiques et ne décrivent plus le build courant.

## Révisions historiques du village, des portes et des intérieurs du 23 décembre 2026

- Ryan a refusé la proposition 3D extérieure et les barrières ajoutées sans demande. Le commit `e318f0cbc149aebabae200325e5be30a5a383710` restaure les anciens blocs R2 des arbres, props, feux et portes des villageois, ainsi que l’atlas d’icônes, depuis `27f3b48bbf442b6f3d01c4f15673f1a6b53bf9a8`. Les 19 arbres et rochers ajoutés au chemin, `buildMillPathDetails` et les nouvelles barrières 3D restent supprimés.
- Ryan refuse ensuite les images de porte flottantes et demande le retrait de la porte de Valmire. Les commits `6d0001dae54ea6f18f32f5d8c7cbcf2a4f4abf51` et `68974e69b0c6b28ce5d6765c2f9727ca08f928a0` suppriment la cible `gate`, le drapeau `gateOpen` et les représentations flottantes. Sept seuils conservent **E** avec `hideIcon: true`. Les vraies portes R2 des villageois sont préservées et aucune entrée physique continue n’est ajoutée.
- Le retour de Ryan sur la capture précédente refuse aussi la qualité des objets procéduraux et le manque de couleurs. L’approche procédurale est conservée, mais n’est plus déclarée meilleure. Le commit `8639703783e382a4a2d67844afc0cbcc996c1266` limite la correction sRGB à `house1`, `house2`, `house3` et `chapel`, sans changer la branche extérieure ni les matériaux du chemin. Cette révision attend son jugement dans le jeu.
- Cinq textures natives **16 × 16** mutualisées, `wood`, `stone`, `metal`, `fabric` et `charred`, sont dessinées avec `pixelTexture()` et `px()`. Elles utilisent `NearestFilter`, sans mipmaps, et sont des multiplicateurs de détail en `THREE.LinearEncoding`, pas des albedos sRGB. Les planches, pieds, pierres, bûches, cendres, anses et pieds du chaudron sont détaillés sans nouveau littéral de couleur par rapport aux sources précédentes et aux palettes `surface` et `fire`. Les anciens littéraux hors palettes sont conservés, pas étendus.
- Le village élargi, l’exploration facultative et le chemin extérieur restent en place. Le chemin compte dix cibles espacées et seule sa sortie est obligatoire. Aucune lecture ou attente obligatoire n’est ajoutée pour remplir la durée.

Les compteurs de la candidate `cfd1345` sont consignés dans `mission-1-30min-audit.md` et `mission-1-30min-validation.json`.

Syntaxe **12/12**, contrôle statique mobile **18/18**, tactile simulé **41/41** avec 90 rendus factices, runtime feedback **26/26**, menu/F3/rite PC **24/24** avec 107 rendus factices et supplément final **91/91** avec 44 rendus factices, ces trois derniers avec `finalMode: "playing"`. Préservation **17/17**, continuité **123/123**, chemins **7/7 avec 4/4**, interactions moulin **72/72**, chemins moulin **38/38 avec 21/21 et trois transitions automatiques**, scène **23/23** en `PASS_PARTIAL_SOFTWARE_ONLY`. Contre-tests finaux **10/10 + 5/5**, moulin **16/16 + 3/3**, détections boss **20/20**. Le rejeu boss est **2/3** uniquement parce que le harnais d’assets historique échoue, avec `baseUnchanged: true` et `knownAssetHarnessFailureOnly: true`.

**Erratum assets :** `tests/test-mere-assets.js:172:66` lit encore `mission1Candidate.newAssets.find(...)`, alors que le manifeste courant utilise `embeddedManifestSync.newEmbeddedAssets`. Le test sort en échec après **34 contrôles réussis** sur `TypeError: Cannot read properties of undefined (reading 'find')`. L’ancien résultat **43/43 est retiré comme preuve courante**. Aucun défaut du jeu n’est confirmé par cette erreur, mais le harnais n’a pas été corrigé sans l’accord de Ryan. L’ancien invariant documentaire **95** lisait d’anciens rapports `stage4` ; il n’est pas rejoué ni revendiqué comme preuve fraîche. Tous les compteurs sont distincts et non additifs.

Les planches et inspections logicielles ne constituent ni captures WebGL, ni validation des couleurs sous la lanterne, ni validation artistique. Les blobs prouvent le dépôt, pas tous les fichiers servis par Pages. Aucun test humain n’est demandé tant que l’échec du harnais local n’est pas traité ou explicitement arbitré.

## Candidate Pages historique : socle interactions et moulin

- Les commits `9a93ee0` et `4268e1e` restent le socle. Les **18 portes physiques** conservent leur rayon divisé par deux et la sélection **E** par proximité et regard, sans visée d’arme. `#path-refuge` conserve son volume doublé.
- Seules `#mill-door` et `#mill-path-exit` restent automatiques avec verrou dans la candidate courante. Les anciens `exit-path` et `exit-finish` ne sont plus créés après le rite dans la candidate courante.
- `millExterior` demeure une zone ouverte en L de **36 × 40 m** avec les éléments R2 existants, sans nouveau décor 3D non arbitré. Les barricades et leur collider mobile sont préservés. Les icônes `legacyIcon` ne sont pas réintroduites et F3 reste un outil de développement.
- Le sol devant `#mill-door` utilise trois segments, union **105,48 m²**, recouvrement **0** et précision **0,001 m**. Les deux anciens plans se chevauchaient sur **6,12 m² à `y=-0,02`**. Le second segment mesure 22,2 m et une bande de jointure couvre `x=[6 ; 6,2]`.
- `#mill-puzzle-note` remplace seulement `#mill-hide` et reste facultative. Elle donne **œil, main, cœur** et la réinitialisation ; une erreur réinitialise sans poursuite ni dégât. `#house1-hide` reste. Les trois vannes ont des matières texturées et symboles colorés avec les palettes existantes.

## Candidate Pages historique : Sang Noir, F3 et continuité

- `first-person-sword-blood` reste limité à `#000000`, avec 21 paliers et nearest-neighbor. Le tremblement sous 25 % respecte le réglage de confort. Aucune jauge de vie n’est réintroduite.
- Le mode F3 et ses repères restent des outils de développement. `devHealthDraft` conserve la saisie pendant le focus et le rafraîchissement. Appliquer et Entrée appellent `setDevHealth`, borné à `mission.getMaxHp()` ; valeur vide ou invalide sans effet, 0 PV déclenche la mort. Le HTML conserve `max="125"`.
- Le relais des villageois réutilise les frames préservées. Les états `idle/entering/inside`, la zone active et `worldTime` restent couverts par les tests de continuité simulée.
- Le bloc hors `mission1Candidate` du manifeste documenté reproduit exactement le `DA_MANIFEST` embarqué dans `standalone-helpers.js`, qui contient déjà la Mère, la relique et la texture de main.

## Candidate Pages historique : Mère des Cendres, mort et relique

- Historique R6, remplacé par la campagne unifiée : l’arène utilise `interiorHeight: 7`, contre 4,2 m pour les autres intérieurs. Le billboard vivant reste à **4 × 5 m**. `groundSlam` remplaçait `embrace` dans cette ancienne candidate : deux mains, deux télégraphes au sol, **25 dégâts même pendant un saut**, pose de **0,22 s** et rayon de **0,88 m**. Les 450 PV, les deux invocations et les autres phases sont préservés.
- La mort utilise une frame `dead` horizontale persistante à `y=0.08`, sans double rotation. L’ordre Euler `YXZ` est explicite dans `mereMesh.rotation.set(-Math.PI / 2, mereYaw, 0, "YXZ")`, afin que `deathYaw` ne réincline pas le plan avec l’ordre `XYZ` par défaut. `deadOpaqueBounds [2,38,61,77]` borne les pixels opaques et le halo thoracique est masqué. Le test `tests/boss-carcasse-20261227/test_dead_rotation.js` exécute le vrai système avec THREE r128 et vérifie sur huit yaw la normale verticale, les quatre coins world-space à `y=0.08`, le centre opaque aligné, la persistance et le retour à l’état vivant. L’ancien billboard vertical centré à `height/2`, sa disparition après 2,5 s et son halo temporaire ne décrivent plus la candidate. Ce correctif ne change aucun asset, aucune palette et aucune mécanique.
- `#heart-relic` est une cible séparée `digitizedRelic`, raster **17 × 27**, **222 pixels opaques**, **sept couleurs existantes**, RLE/`daRawFill` sans `px()`. Ancrage absolu `[34,31]`, ancrage crop `[8,10]`, SHA pixels `d9433702e52704a2431fd8e9ae4d083b6fb46e5b9fb69e8b2284ff1f3d6826af`. Le cadavre et la relique ne partagent plus le halo central.

## Candidate Pages historique : rite et vérification des couleurs

Historique de l’ancienne candidate : après le rite, elle enchaînait récompense, fondu de **2,4 s**, maintien noir de **0,8 s** et retour au menu. Zone `exit`, `exit-path`/`exit-finish` et ancien tutoriel étaient alors supprimés. La révision du 29 décembre avait restauré la sortie et le tutoriel ; le build courant du 30 décembre supprime de nouveau le ramassage de la clef et `#exit-path`, puis applique un fondu après le rite avant la mission 2. `resetRiteFade()` utilise toujours `blackout.style.opacity = ""` et le contre-test `normal-blackout-transparent` couvre la régression de blackout.

Les ensembles de littéraux hexadécimaux des 16 fichiers runtime comptent **445 couleurs uniques avant et après**, sans couleur unique ajoutée ou supprimée. Les occurrences peuvent être déplacées ou réutilisées. Ce contrôle statique ne valide pas les matières sous la lanterne ni l’acceptation artistique.

## Candidate Pages historique : mode tactile navigateur

Le bouton `mobile-game` « Mobile tactile » lance directement la mission 1 sans prologue. Le joystick, le glissement caméra et les boutons Épée, E, Saut, Dash, Soin, Lampe et Pause réutilisent les systèmes existants via Pointer Events multi-touch avec capture. Le viewport utilise `viewport-fit=cover` et les safe-areas, sans nouvelle couleur unique ni dépendance externe.

Le mode PC et le pointer lock sont préservés. En mobile, pas de pointer lock ni d’overlay souris ; les commandes sont masquées pendant dialogues, pauses et blackouts. La reprise et le respawn restent contrôlables. `restartPrologueButton.classList.toggle("hidden", mobileMode)` évite un retour involontaire au prologue PC depuis la pause mobile, sans masquer ce bouton sur PC.

Ce changement d’interface ne modifie ni les familles DA, ni les assets gelés, ni le canon. Les 41 contrôles sont une simulation DOM/Pointer Events, pas une validation tactile physique.

## Candidate Pages historique : PNJ tuables, fuite intérieure et Rôdeurs R3

- Périmètre limité à la candidate de la **mission 1**. Les cinq PNJ présents, les quatre fuyards et l’Aveugle, ont 45 PV et peuvent être tués par trois coups d’épée de 20 dégâts. Leur mort dure 0,9 s. Aucun kill ne conditionne un objectif, une clef ou une récompense. Les cinq autres missions, Lucian, Rovan et la fin ne sont pas modifiés.
- Les six frames et les cinq pages de dialogue de l’Aveugle sont inchangées. Son interaction est désactivée après sa mort. Cette possibilité de kill vient de la consigne récente de Ryan, pas d’une réécriture de son statut de témoin facultatif.
- Dans une maison accessible, le PNJ fuit directement à l’opposé du joueur à **2,35 m/s**, avec un rayon de **0,24 m**, des substeps et les collisions de la zone. La pause fige le déplacement. Les sorties, réentrées et relais intérieur/extérieur conservent la position et l’état, sans doublon. **État historique R3 :** le quatrième fuyard restait alors devant sa façade et n’était jamais téléporté. Son comportement courant est documenté dans la section « Franchissement du seuil par le quatrième fuyard » plus bas.
- La correction ciblée des yeux R3 demandée par Ryan utilise les pixels d’iris front `[23,10]` et `[26,10]`, orbites `[23,9]` et `[26,9]`, puis iris side `[29,9]` et orbite `[29,8]`. Aucun œil de dos ni highlight clair. Cinquante pixels changent par rapport à R2. Cette correction ne valide pas le design global des Rôdeurs ni leur rendu navigateur.
- Le saignement noir progressif ajoute **45 variantes** aux **15 frames de base**, soit **60 rasters RLE** partagés par les sept acteurs. Le Sang Noir reste strictement `#000000`. Pour les Rôdeurs principaux, les séquences sont `45/25/5/0 PV` et stages `0/1/2/3` ; pour les invocations, `25/5/0 PV` et stages `0/2/3`. Les PV, les 20 dégâts et les trois coups létaux restent inchangés. Les aplats noirs du stage 3 sont un choix provisoire très massif, pas une validation artistique.
- Le manifeste passe en **1.2.0**, révision **2026-12-24-R3**. Il déclare les sources, les 60 empreintes RGBA, les deux empreintes d’ensembles de pixels et l’absence de nouvelle couleur. Le bloc hors `mission1Candidate` reste exactement synchronisé avec `DA_MANIFEST`.
- La [planche native R3](../assets/images/Jeu/planche-rodeurs-r3.svg) est régénérée par `tests/r3/render_rodeur_r3.py` depuis `GENERATED_CHARACTER_FRAMES` du build. Elle incorpore les quatre PNG dans un SVG textuel. C’est une preuve logicielle inspectée, pas une capture WebGL.
- Publication : runtime `fc11a1f`, parent `26105a3`, 21 blobs de `main` comparés exactement. Pages à `fc11a1f` reste **PASS_PARTIAL** : le nouveau `tests/r3/reports/native-sheet.json` est servi et comparé exactement, **14 624 octets**, SHA-256 `c05cd46bfc8b37e50bd41144be4f66d106dc7d727bf454ea6efd1cf3205aba51`. Le SVG R3 est reconnu mais son contenu n’est pas lisible comme texte par l’outil. HTML seulement extrait, HTML brut et libellés non comparés, zéro JavaScript servi comparé et `runtimeDeploymentProven: false`. Ne pas rouvrir les URL JavaScript précédemment refusées.

## Candidate Pages historique : peau, yeux et feedback des coups R4

- La demande de Ryan refuse la peau verdâtre, signale des yeux mal cadrés et l'absence de juice aux coups. Le correctif visuel R4 est limité à la peau et aux yeux dans la candidate de la mission 1. Le feedback des coups a été traité dans une modification logique séparée, sans changer les positions logiques, les collisions ou les dégâts.
- Le feedback confirmé ajoute un flash de 0,16 s, un recul visuel et cinq éclats. Les Rôdeurs et le boss utilisent le Sang Noir `#000000` ; les PNJ utilisent l'éclat neutre `#d2d0d0` déjà présent. Preuves logicielles : **90/90** contrôles du feedback en `PASS_SOFTWARE_ONLY` et **21/21** contre-tests. Le rendu navigateur, les captures avant/après et le ressenti restent à valider.
- La peau utilise seulement six couleurs déjà présentes : `85 #1d2424` vers `73 #26201c`, `86 #293330` vers `75 #3a3028`, `87 #38453d` vers `77 #4e4034`, `88 #4b5848` vers `78 #58483a`, `89 #626b55` vers `56 #72635a`, puis `90 #7b8063` vers `64 #90827e`. La palette reste à 100 couleurs, sans ajout ni retrait.
- Les orbites front sont `[22,9]` et `[27,9]`, avec les iris `[23,9]` et `[26,9]`. De profil, l’orbite est `[29,8]` et l’iris `[30,8]`. Les couleurs restent `#6f1518` et `#b52a2d`, sans highlight `#f05a44` et sans œil de dos.
- Les 33 frames gelées, les transparences, les vêtements, les 45 masques de Sang Noir R3, les PV, les dégâts et les 12 scripts sont préservés. Les 1 806 pixels modifiés comprennent 1 781 pixels classés peau et 40 classés yeux ; ces catégories se chevauchent et ne s’additionnent pas.
- Le manifeste passe en **1.3.0**, révision **2026-12-26-R4**. Les preuves fraîches sont syntaxe **12/12**, assets **621/621** en `PASS_LOGICIEL_SEULEMENT`, runtime simulé **338/338** en `PASS_SOFTWARE_ONLY` et contre-tests **11/11**. Ces compteurs sont distincts et non additifs.
- La [planche native R4](../assets/images/Jeu/planche-rodeurs-r4.svg) est régénérée par `tests/r4/render_rodeur_r4.py` depuis les frames du build. Ses quatre PNG ont été ouverts et inspectés comme rendus logiciels : peau gris-brun, yeux recentrés sur la planche, aucun œil de dos et progression du sang visible. Le stage 3 reste très massif, provisoire et non validé artistiquement. Aucun rendu WebGL ou navigateur n’est validé.

## Candidate Pages historique : décalage des yeux R5

- Ryan signale encore des yeux mal centrés sur sa capture et demande de les déplacer légèrement en haut à gauche. R5 interprète cette demande comme un décalage d’**un pixel natif vers la gauche et un vers le haut** (`x-1`, `y-1`) sur les frames front/side et leurs variantes de sang. Cette interprétation technique n’est pas une validation artistique humaine.
- Les orbites front passent à `[21,8]` et `[26,8]`, avec les iris `[22,8]` et `[25,8]`. De profil, l’orbite passe à `[28,7]` et l’iris à `[29,7]`. Les rouges `#6f1518` et `#b52a2d` sont conservés, sans highlight `#f05a44` et sans œil de dos.
- Soixante pixels changent sur les 15 frames de base et 180 sur les 45 variantes, uniquement dans l’union des anciennes et nouvelles coordonnées d’yeux. Le dos, la peau gris-brun R4, les 33 frames gelées, les transparences, les vêtements, les 45 masques de Sang Noir R3, les dialogues, les PV, les dégâts et les 12 scripts sont préservés. La palette reste à 100 couleurs.
- Trois nouveaux iris gauches reposent sur le brun de visage R4 existant `#493833` : `rodeur-front-0`, `rodeur-front-2` et `rodeur-front-attack`, coordonnée `[22,8]`. Ces trois supports sont des avertissements explicitement documentés et autorisés sans nouvelle couleur, pas un PASS artistique masqué.
- Le manifeste passe en **1.4.0**, révision **2026-12-27-R5**. Les entrées R4 restent comme historique. Preuves fraîches sur le snapshot R5 : syntaxe **12/12**, assets **752/752** en `PASS_LOGICIEL_SEULEMENT_AVEC_3_AVERTISSEMENTS`, runtime simulé **338/338**, contre-tests R5 **12/12**, feedback **90/90** et contre-tests feedback **21/21**. Ces compteurs sont distincts et non additifs.
- La [planche native R5](../assets/images/Jeu/planche-rodeurs-r5.svg) est régénérée par `tests/r5/render_rodeur_r5.py` depuis les frames du build. Sa régénération est identique et ses quatre PNG ont été ouverts et inspectés comme rendus logiciels. Le décalage y est visible, sans œil de dos. Cela ne prouve ni le rendu WebGL, ni le cadrage dans le navigateur, ni l’acceptation artistique.
- Aucun dialogue n’est modifié dans ce chantier visuel R5. L’arbitrage éditorial du 27 décembre 2026 est appliqué séparément dans `door-man`, avec synchronisation de la bible et de l’audit ; l’indice `house2-table` reste inchangé.

## Candidate Pages historique : franchissement du seuil par le quatrième fuyard

- Le sprite `arrival-villager-3`, distinct du repère d’interaction `#door-man`, suit une traversée smoothstep de **0,65 s**, de `(3.678, -6.2)` à `(5.158, -6.2)`. Avec le vrai `buildEnvironment` et THREE r128, la porte mesure `x=4.673` et la façade `x=4.708` : le centre visible franchit la façade puis termine **0,45 m derrière elle** avant le masquage. La première itération, qui s’arrêtait à `x=4.628` devant la façade, est conservée comme historique dans l’audit et n’est plus présentée comme une entrée réussie.
- La porte reste ouverte pendant la traversée puis se referme une fois. Aucun intérieur jouable, asset, dialogue, couleur ou mécanique n’est ajouté. Pause, reset, hors écran, persistance et retour de zone sont couverts. Une mort pendant la traversée annule la cachette ; si le seuil est déjà franchi, la résolution de collision replace le corps à **0,22 m devant la façade** et synchronise sa position logique.
- Preuves logicielles : test ciblé **28/28**, runtimes R3, R4 et R5 **341/341 chacun**, syntaxe **12/12**, feedback **90/90**, rotation du cadavre **65/65** et contre-tests **9/9**, dont **7/7 mutations détectées**. Les compteurs sont distincts et non additifs. Ces simulations ne valident ni WebGL, ni le rendu réel, ni les performances, ni le JavaScript servi par Pages.


## Candidate Pages historique : animation R6 de la Mère des Cendres

- Ryan a validé la planche dérivée puis demandé son intégration. La source conserve le PNG exact de SHA-256 `226e501fc52f5eed6be42cd9aa16d09a863f81b8e4cd8a8d087b97ae7d0be77e`, avec `gen-image://ed2f9800` pour `idle`, `walk` et `ashRain`, `gen-image://629e859f` pour `groundSlam`, et le design original `gen-image://76fb23ff`. L’ancienne entrée R5 est conservée dans `mission1Candidate.mereAnimation.supersededR5Entry`.
- Le manifeste passe en **1.5.0**, révision **2026-12-27-R6-MERE**. La Mère utilise cinq frames natives **64 × 80** : `idle`, `walk`, `ashRain`, `groundSlam` et `dead`, avec la palette `surface+fire` de **43 couleurs**, Bayer 4×4, RLE hors ligne et `daRawFill`, sans `px()` ni requantification runtime. La frame `dead` et la relique sont préservées exactement.
- Les **bras intégrés** aux sprites remplacent visuellement les mains 3D séparées, dont les groups logiques sont conservés mais masqués. Le mapping utilise `walk` seulement après un déplacement réel mesuré, `ashRain` pendant `rain`, `sweep` et `fireline`, `groundSlam` pendant le windup et la pose d’impact, puis `idle` sinon. L’ancre du cœur suit chaque frame. Les dégâts, timings, cibles logiques, 450 PV, deux invocations et télégraphes ne changent pas.
- Les cinq PNG extraits du RLE réel ont été ouverts et inspectés logiciellement. Limites sources conservées : les doigts d’`ashRain` touchent le bord haut du quadrant, les griffes du pied gauche de `groundSlam` touchent le bord gauche, et trois petites composantes isolées de un à deux pixels subsistent dans `ashRain`. Aucun pixel manquant n’a été inventé.
- Preuves logicielles distinctes et non additives : test ciblé **69/69**, syntaxe **12/12**, runtime R5 simulé **341/341**, rotation du cadavre **65/65** et feedback applicable sans baseline obsolète **84/84**. Les rapports d’assets et de contre-tests sont dans `tests/mere-animation-20261227/reports/`. Aucun vrai navigateur, WebGL, GPU ou playtest humain n’est validé. Les anciens harnais R3/R4/R5 qui imposent l’ancien helper, le système inchangé et le manifeste R5 sont non applicables sans arbitrage.

## Familles et exceptions

- `surface` : décors, props, épée et textures procédurales générales ; 32 couleurs fixes.
- `fire` : feux et lanterne ; 12 couleurs fixes, désaturation plus faible pour conserver les lueurs orange.
- Personnages numérisés : palette de personnages versionnée séparément, actuellement 100 couleurs après l’ajout provisoire des Rôdeurs.
- Prologue : union des palettes `surface` et `fire`, quantification hors ligne en RLE.

Les **24 frames de villageois**, les **6 frames du villageois aveugle validé** et les **3 rasters de cadavres** sont exclus du post-traitement et doivent rester identiques. Les 15 frames de base R5 dérivées de R4 et les 45 variantes de sang des Rôdeurs sont également exclues du filtre global car déjà quantifiées hors ligne. Seules les corrections ciblées demandées par Ryan sont appliquées, leur design global reste **en attente de validation par Ryan**.

Le Sang Noir est strictement `#000000`. Les clés `blood` et `puddle` ne sont jamais requantifiées. Le sang humain rouge est réservé au villageois aveugle non infecté. La proposition R2 utilisait seulement `#6f1518` et `#b52a2d` pour les yeux, sans highlight `#f05a44`. R3, R4 puis R5 conservent ces couleurs et déplacent seulement les pixels selon les corrections ciblées ci-dessus. Ils ne doivent apparaître ni de dos ni sur Sir Lucian dans le prologue.

## Pour tout nouvel asset

Déclarer dans `da-manifest.json` sa source, sa résolution, sa famille, sa palette et son statut de validation avant intégration. Toute nouvelle couleur demande une révision explicite du manifeste et des tests. Ne jamais contourner `px()` avec des `fillRect` dans une fabrique de texture procédurale. Pour une planche numérisée, utiliser uniquement le décodeur RLE déclaré qui appelle `daRawFill` avec les couleurs déjà quantifiées, sans `px()` ni nouveau littéral de couleur. Ne jamais modifier une clé préservée pour « améliorer » le rendu global.


## Révision visuelle R2 du 22 décembre 2026

- **Rôdeurs :** les iris reprennent les repères mesurés sur la source. Un pixel `#b52a2d` par iris, une orbite `#6f1518` au-dessus, aucun highlight `#f05a44` et aucun œil de dos. Pixels finaux : front `[23,9]` et `[26,9]`, side `[30,9]`. Le RLE est décodé comme un flux continu et les runs sont fractionnés aux limites de lignes.
- **Toits :** les façades `house-0..2` conservent leurs pignons verticaux sous le toit ; les murs latéraux sont rectangulaires jusqu’aux égouts et les tuiles sont portées par la géométrie séparée. Chaque maison ordinaire possède deux vrais pans 3D qui partagent exactement les deux sommets du faîtage. Les murs latéraux rectangulaires montent jusqu’aux égouts. Le faîtage déclaré suit le pixel visible `y=1`, y compris l’épaisseur du trait de 2 px. Cela relie les deux pans d’une même maison ; cela ne crée pas de passerelles entre des maisons différentes. Chapelle, moulin et ruines sont inchangés.
- **HUD :** suppression de `REC · SP`, du préfixe terminal et des segments lumineux. La proposition est une jauge horizontale unie de 132 × 6 pixels CSS, remplie en `#8a8068` par `style.width`.
- **Prologue :** les trois rasters natifs 384 × 216 et leurs durées restent inchangés. Seuls le recadrage et les braises sont animés. Grain, tracking et réseaux de lignes noires arbitraires sont désactivés. Le deuxième texte indique publiquement que personne ne connaît réellement l’origine du Fléau, qu’il a d’abord attaqué et contaminé les récoltes, puis qu’il est devenu une maladie répandue parmi les habitants.
- **Épée :** nouveau raster natif 64 × 96, échelle monde 0,48 × 0,72, avec longue lame, garde, poignée et pommeau. Les 20 dégâts, la portée 2,2, l’arc 100° et le cooldown 0,65 s ne changent pas.
- **Lanterne :** nouveau raster natif 24 × 32, échelle monde 0,18 × 0,24, avec anneau, chapeau, montants, croisée et base médiévaux. Les mécaniques d’éclairage ne changent pas.

Les assets R2 sont des **propositions en attente de validation par Ryan**. La planche native doit distinguer les textures extraites du build, les géométries projetées par un rendu logiciel et le HUD HTML/CSS reconstitué ; elle ne doit pas être présentée comme une capture de navigateur.

## Limites de validation

Les preuves sont logicielles : simulations, assertions et rendus factices. Elles ne valident ni le rendu artistique, ni le confort réel, ni le déploiement navigateur. Aucun vrai navigateur, WebGL interactif, console réelle, capture GPU, écoute réelle ou mesure de performance n’est disponible.

Pages à `cfd1345` avant le lot documentaire : `PASS_PARTIAL`, CSS `menu-prologue-style.css` intégral exact de 22 403 octets. HTML seulement extrait avec marqueur de version courant, HTML brut et libellés des boutons non comparés, zéro JavaScript servi comparé et `runtimeDeploymentProven: false`. Ne pas rouvrir les URL JavaScript refusées.

Aucun playtest humain n’est demandé tant que le harnais d’assets reste en échec sans arbitrage. Après correction et rejeu, le périmètre reste limité aux six points PC et au point tactile mobile du guide. Ne pas transformer les simulations en validation navigateur ou appareil physique.
