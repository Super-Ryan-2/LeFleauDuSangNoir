## Lecture préalable

Pour toute tâche liée à LeFléauDuSangNoir, le jeu en développement dans l’univers de Gallia :

1. Lis `README.md` et `docs/projet-gallia.md` pour comprendre l’organisation et l’état du projet.
2. Lis intégralement `docs/bible-canonique.md` et `docs/audit-synchronisation.md` avant la première modification de design ou de code dans la session. Pour les tâches suivantes, relis au moins les sections concernées.
3. Avant tout travail sur un asset, lis `docs/DA-PIPELINE.md` et `docs/da-manifest.json`.
4. Inspecte l’état réel du dossier et de chaque fichier concerné avant de proposer ou d’écrire une modification. La bible décrit une cible, pas une preuve que les systèmes existent déjà.

## Priorité des sources

- `docs/bible-canonique.md` et `docs/audit-synchronisation.md` forment la référence de design.
- `docs/projet-gallia.md` est un index de contexte, pas un remplacement de la bible.
- `docs/DA-PIPELINE.md` et `docs/da-manifest.json` définissent le pipeline obligatoire des assets actuels et futurs du jeu.
- Le code, les assets et la configuration existants décrivent l’implémentation réelle, pas le canon narratif.
- `assets/images/References` contient les quatre designs Drive validés.
- `assets/images/Jeu` contient les cinq planches PNG du jeu, pas des sources de canon ; consulter `docs/index-references-DA.md` pour leurs statuts. Les anciennes copies JPG des propositions 16 bits ont été supprimées, leurs liens Drive restent documentés.
- Les anciens documents texte Drive n’ont pas été importés et ne doivent pas être réintroduits comme source de canon.

## Règles de travail

- Le joueur incarne le Porteur, jamais Sir Lucian. Les deux personnages restent distincts.
- Ne pas ajouter de FPS, de tir, d’arme à feu ou de narration vocale à cette version.
- Le Sang Noir reste strictement `#000000`. Le sang humain rouge est réservé au villageois aveugle non infecté.
- Appliquer à tout asset actuel ou futur non préservé la chaîne DA commune : source et SHA-256 conservés, résolution native déclarée, palette fixe versionnée, Bayer 4×4, RLE hors ligne ou `pixelTexture()`/`px()`, nearest-neighbor sans mipmaps, planche native extraite des scripts inline ou externes du build puis inspectée, et tests avant livraison.
- Déclarer tout nouvel asset dans `docs/da-manifest.json` avec sa source, sa résolution, sa famille, sa palette et son statut. Toute nouvelle couleur impose une révision explicite du manifeste et des tests.
- Ne pas modifier les 24 frames de villageois, les 6 frames du villageois aveugle validé ou les 3 rasters de cadavres. Ne pas recompresser ou requantifier globalement les 72 couleurs initiales ou les 85 couleurs précédentes.
- Ne pas réécrire le dialogue de l’Aveugle à la place de Ryan. Sa conversation reste optionnelle et ne change pas l’objectif.
- Le principe des Rôdeurs est arbitré, mais leur design visuel reste en attente. La correction ciblée des yeux R3 et le saignement progressif sont des choix d’implémentation demandés par Ryan, pas une validation du design global. Les autres propositions R2 (toits, HUD, épée, lanterne et prologue) restent en attente tant que Ryan ne les a pas explicitement validées. Aucun kill ne conditionne l’objectif ou une récompense.
- Dans la candidate de la mission 1 seulement, conserver les cinq PNJ tuables de 45 PV, leur mort de 0,9 s et la désactivation de l’interaction après la mort. Dans une maison accessible, ils fuient directement à l’opposé du joueur à 2,35 m/s avec rayon de 0,24 m, collisions et continuité aux seuils. Ne pas téléporter le quatrième fuyard et ne pas généraliser ce périmètre aux cinq autres missions sans demande.
- **Distribution des Rôdeurs arbitrée par Ryan :** ne pas en réintroduire dans la rue ou les maisons du village. Conserver trois rencontres sur `millPath`, deux sur `millExterior` et les deux invocations du boss. Le tutoriel facultatif de l’épée se déclenche au premier aggro du chemin, sans kill requis ni prérequis de coup dans `house1`. Synchroniser les frames de marche des villageois avec la distance réellement parcourue, y compris à l’intérieur, et figer la pose pendant la pause. Ne pas redessiner les frames pour ces corrections.
- Préserve les fichiers et modifications de Ryan. Lis chaque fichier avant de le modifier et privilégie les changements ciblés.
- En cas de contradiction ou de choix de design ambigu, expose le point à Ryan au lieu de trancher silencieusement.
- Identifie la mission, la vertical slice et les fichiers concernés, puis fais la plus petite modification cohérente.
- Pour la version Pages, modifier les sources dans `mission-1-30min/js/`, `mission-1-30min/css/` ou `LeFleauDuSangNoir-Mission1-30min.html`. Conserver les 12 scripts classiques dans leur ordre actuel.
- **Conserver le mode tactile navigateur en complément du PC :** bouton `mobile-game` « Mobile tactile » lançant directement la mission 1 sans prologue, joystick, glissement caméra et boutons Épée, E, Saut, Dash, Soin, Lampe et Pause. Utiliser les Pointer Events multi-touch avec capture et les systèmes existants, sans pointer lock ni overlay souris en mobile. Préserver safe-areas, reprise et respawn contrôlables ; masquer les commandes pendant dialogues, pauses et blackouts. Masquer « Recommencer le prologue » dans la pause mobile et conserver sa visibilité sur PC. Cette interface n’autorise aucun changement de canon, d’asset ou d’équilibrage et ne vaut pas validation sur appareil physique.
- **Faire un commit sur `main` après chaque modification logique**, sans accumuler les changements non poussés. Revérifier le HEAD distant avant chaque push, puis le diff et les blobs. Attendre le déploiement Pages, recharger avec Ctrl+F5, vérifier la console et tester le jeu. Recharger `amelioration-lefleau` et exécuter ses 19 contrôles avant tout playtest humain, avec preuves et limites.
- Exécute les tests disponibles. Si Unreal, un vrai navigateur, une écoute audio ou un playtest ne peut pas être validé, indique-le explicitement.
- Pour la candidate actuelle, conserver les anciens designs extérieurs R2 restaurés dans le commit `e318f0cbc149aebabae200325e5be30a5a383710`. Ne plus ajouter de modèles, barrières ou décorations 3D extérieurs sans demande explicite de Ryan.
- Conserver l’approche procédurale des intérieurs, sans la déclarer meilleure : le retour de Ryan sur la capture précédente refusait les volumes trop simples et les couleurs manquantes. La révision avec les palettes existantes doit être jugée par Ryan. Conserver l’alignement des seuils et les trajectoires des PNJ hors des murs.
- Ne pas réintroduire d’icône ou de porte flottante. Les interactions **E** exigent la proximité et la direction du regard, sans ajouter de visée d’arme. Conserver les hitboxes divisées par deux des 18 portes physiques et ne pas créer d’entrée physique continue à travers les maisons sans arbitrage.
- Dans la candidate courante, seules `#mill-door` et `#mill-path-exit` restent automatiques avec verrou. `#mill-puzzle-note` est facultative et remplace seulement `#mill-hide` ; `#house1-hide` reste. Les anciens `exit-path` et `exit-finish` ne sont plus créés dans cette candidate.
- Pour les fuyards reliés à un intérieur, conserver les états `idle`, `entering` et `inside`, le relais par le seuil et le temps monde figé. Auditer les entrées anticipées et tardives, les courts trajets, les sorties pendant le relais, les réentrées, les pauses, les respawns et l’absence de pop ou de doublon. Ne pas téléporter le quatrième fuyard sans intérieur accessible.
- Dans la candidate Pages, ne pas rétablir la jauge ou le texte numérique de vie. Le Sang Noir sur l’épée reste strictement `#000000`, progresse de la pointe vers le manche sur 21 paliers et n’atteint le manche qu’à 0 PV. Conserver le tremblement progressif sous 25 % et le réglage de confort.
- Conserver **F3** désactivé au démarrage et ses repères. Le brouillon `devHealthDraft` survit au focus et au rafraîchissement ; Appliquer et Entrée appellent `setDevHealth`, borné à `mission.getMaxHp()`. Valeur vide ou invalide sans effet, 0 PV déclenche la mort.
- Ne pas préfixer les prompts monde par leur touche et ne pas utiliser d’ordinal dans leurs libellés. Conserver les indications de touches dans l’aide, les tutoriels et les boutons de dialogue. Ne pas réintroduire `first-corpse` ou « EXAMINER LE CORPS AU SEUIL ».
- Conserver le correctif de capture du pointeur pendant les dialogues lus avec E, dont Ryan confirme qu’il supprime le bug. Seule la pause volontaire avec Échap doit libérer le contrôle.
- **Placements et énigme du moulin :** trois segments de sol, union 105,48 m², recouvrement 0 à 0,001 m près. `#mill-puzzle-note` donne œil, main, cœur et la réinitialisation ; une erreur réinitialise sans poursuite ni dégât. Les trois vannes ont des matières texturées et symboles colorés avec les palettes existantes.
- **Mère des Cendres :** arène `interiorHeight: 7`, boss vivant inchangé à 4 × 5 m. `groundSlam` remplace `embrace` dans cette candidate : deux mains, deux télégraphes au sol, 25 dégâts même pendant un saut, pose de 0,22 s et rayon de 0,88 m.
- **Mort, relique et rite :** frame `dead` horizontale persistante à `y=0.08`, sans double rotation, halo thoracique masqué. `#heart-relic` utilise `digitizedRelic`, 17 × 27 pixels. Récompense puis fondu de 2,4 s, noir de 0,8 s et retour au menu, choix d’implémentation non validé narrativement.
- Laisser les maisons, le puits, l’Aveugle et les lectures facultatifs. Le joueur doit pouvoir aller directement au chemin du moulin sans examiner chaque porte ou objet.
- Conserver un vrai extérieur pour le chemin du moulin avec les sprites R2, et n’ajouter aucune lecture, attente ou répétition obligatoire pour remplir la durée de 30 minutes.
- Ne pas demander de playtest humain tant que le harnais local d’assets reste en échec sans arbitrage. Après correction et rejeu, limiter la passe aux six points PC du guide et au point tactile mobile. Ne pas étendre au village/refuge complet, à une sortie, à un mini-tutoriel ou à toute la mission.

## Jeu en développement et validation

Les six commits runtime de cette passe sont :
- [`b911919`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/b911919f08022e3c3ec0356276efe9cfa362b5ff) (30/6, 3 fichiers) : Corrige le sol du moulin et la saisie des PV.
- [`73726b5`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/73726b5f1672c003dfa2c3f599b0fd40351f269e) (38/72, 4 fichiers) : Remplace la cachette du moulin par une note et texture les vannes.
- [`1307c7d`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/1307c7decd6f85eb8e81cc86997060a84e138c19) (285/54, 4 fichiers) : Corrige l’arène, les attaques et la relique de la Mère.
- [`37511de`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/37511de4d6a9c2a6d3495613852e628c8b235b26) (62/120, 5 fichiers) : Termine le rite par un fondu au noir.
- [`cfd1345`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/cfd1345eb82fba75de8b25236061d21d127d757c) (416/17, 3 fichiers) : Ajoute un mode tactile mobile à la mission 1.
- [`fc11a1f`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/fc11a1f387230eb6752f3e458c1537063dc73e04) (9065/89, 21 fichiers) : Rend les PNJ tuables, ajoute la fuite intérieure et corrige les Rôdeurs R3.

La candidate est [mission 1 sur GitHub Pages](https://super-ryan-2.github.io/LeFleauDuSangNoir/LeFleauDuSangNoir-Mission1-30min.html). Sur PC, faire **Ctrl+F5** et choisir **« Jouer la mission 1 »**. Sur mobile, recharger sans cache et choisir **« Mobile tactile »** pour lancer directement la mission 1. Le HEAD de `main` fait foi. Le lot documentaire compte dix fichiers, sans JavaScript, HTML ou asset. Il référence le runtime `fc11a1f` et ne contient pas le SHA de son propre commit.

Preuves R3 rejouées sur les fichiers du runtime : syntaxe **12/12**, assets/RLE/préservation/manifestes **431/431** en `PASS_LOGICIEL_SEULEMENT`, runtime Node simulé **338/338** en `PASS_SOFTWARE_ONLY` et contre-tests jetables **9/9**. La planche native contient 60 frames et se régénère à l’identique. Ces compteurs sont distincts des compteurs mobiles précédents et non additifs.

Compteurs mobiles historiques `cfd1345`, non rejoués sur R3 : syntaxe **12/12**, contrôle statique mobile **18/18**, tactile simulé **41/41** avec 90 rendus factices, runtime feedback **26/26**, menu/F3/rite PC **24/24** avec 107 rendus factices et supplément final **91/91** avec 44 rendus factices, ces trois derniers avec `finalMode: "playing"`. Préservation **17/17**, continuité **123/123**, chemins **7/7 avec 4/4**, interactions moulin **72/72**, chemins moulin **38/38 avec 21/21 et trois transitions automatiques**, scène **23/23** en `PASS_PARTIAL_SOFTWARE_ONLY`. Contre-tests finaux **10/10 + 5/5**, moulin **16/16 + 3/3**, détections boss **20/20**. Le rejeu boss est **2/3** uniquement parce que le harnais d’assets historique échoue, avec `baseUnchanged: true` et `knownAssetHarnessFailureOnly: true`.

**Erratum assets :** `tests/test-mere-assets.js:172:66` lit encore `mission1Candidate.newAssets.find(...)`, alors que le manifeste courant utilise `embeddedManifestSync.newEmbeddedAssets`. Le test sort en échec après **34 contrôles réussis** sur `TypeError: Cannot read properties of undefined (reading 'find')`. L’ancien résultat **43/43 est retiré comme preuve courante**. Aucun défaut du jeu n’est confirmé par cette erreur, mais le harnais n’a pas été corrigé sans l’accord de Ryan. L’ancien invariant documentaire **95** lisait d’anciens rapports `stage4` ; il n’est pas rejoué ni revendiqué comme preuve fraîche. Tous les compteurs sont distincts et non additifs.

Preuves logicielles et dépôt seulement. Aucun vrai navigateur, WebGL interactif, appareil mobile, console réelle, capture GPU, écoute réelle, mesure de performance ou playtest humain n'est disponible. Pages à `fc11a1f` reste **PASS_PARTIAL** : le nouveau `tests/r3/reports/native-sheet.json` est servi et comparé exactement, **14 624 octets**, SHA-256 `c05cd46bfc8b37e50bd41144be4f66d106dc7d727bf454ea6efd1cf3205aba51`. Le SVG R3 est reconnu mais son contenu n’est pas lisible comme texte par l’outil. HTML seulement extrait, HTML brut et libellés non comparés, zéro JavaScript servi comparé et `runtimeDeploymentProven: false`. Ne pas rouvrir les URL JavaScript précédemment refusées.

- Préserver les 33 frames validées, les 15 frames de base R3 et leurs 45 variantes provisoires de Rôdeur, les palettes et assets gelés, le Sang Noir `#000000`, l’ordre des 12 scripts, les dialogues non concernés, les cinq Rôdeurs de 45 PV, les deux invocations et les 450 PV du boss. Aucun kill requis pour les objectifs ou récompenses, FPS, arme à feu ou voix.
- L’ancien `LeFléauDuSangNoir.html` reste une version autonome partielle séparée. Ne pas l’utiliser pour tester cette candidate et ne pas utiliser le dossier Desktop historique comme source de publication.
- Après le lot documentaire, recharger `amelioration-lefleau` et exécuter les 18 contrôles sur le HEAD exact. Ne pas demander de playtest tant que l’échec technique connu n’est pas corrigé ou explicitement arbitré.
