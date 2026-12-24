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
- Le principe des Rôdeurs est arbitré, mais leur design visuel et toutes les autres propositions R2 (yeux, toits, HUD, épée, lanterne et prologue) restent en attente tant que Ryan ne les a pas explicitement validés. Aucun kill ne conditionne l’objectif ou une récompense.
- Préserve les fichiers et modifications de Ryan. Lis chaque fichier avant de le modifier et privilégie les changements ciblés.
- En cas de contradiction ou de choix de design ambigu, expose le point à Ryan au lieu de trancher silencieusement.
- Identifie la mission, la vertical slice et les fichiers concernés, puis fais la plus petite modification cohérente.
- Pour la version Pages, modifier les sources dans `mission-1-30min/js/`, `mission-1-30min/css/` ou `LeFleauDuSangNoir-Mission1-30min.html`. Conserver les 12 scripts classiques dans leur ordre actuel.
- **Faire un commit sur `main` après chaque modification logique**, sans accumuler les changements non poussés. Revérifier le HEAD distant avant chaque push, puis le diff et les blobs. Attendre le déploiement Pages, recharger avec Ctrl+F5, vérifier la console et tester le jeu. Recharger `amelioration-lefleau` et exécuter ses 18 contrôles avant tout playtest humain, avec preuves et limites.
- Exécute les tests disponibles. Si Unreal, un vrai navigateur, une écoute audio ou un playtest ne peut pas être validé, indique-le explicitement.
- Pour la candidate actuelle, conserver les anciens designs extérieurs R2 restaurés dans le commit `e318f0cbc149aebabae200325e5be30a5a383710`. Ne plus ajouter de modèles, barrières ou décorations 3D extérieurs sans demande explicite de Ryan.
- Conserver l’approche procédurale des intérieurs, sans la déclarer meilleure : le retour de Ryan sur la capture précédente refusait les volumes trop simples et les couleurs manquantes. La révision avec les palettes existantes doit être jugée par Ryan. Conserver l’alignement des seuils et les trajectoires des PNJ hors des murs.
- Ne pas réintroduire d’icône ou de porte flottante. Les interactions **E** exigent la proximité et la direction du regard, sans ajouter de visée d’arme. Conserver les hitboxes divisées par deux des 18 portes physiques et ne pas créer d’entrée physique continue à travers les maisons sans arbitrage.
- Seules `#mill-door` et `#mill-path-exit` sont automatiques, avec verrou de réentrance et repères F3 conservés. `exit-path` reste manuel après le rite ; `exit-finish` est une action de fin entre deux barrières R2.
- Pour les fuyards reliés à un intérieur, conserver les états `idle`, `entering` et `inside`, le relais par le seuil et le temps monde figé. Auditer les entrées anticipées et tardives, les courts trajets, les sorties pendant le relais, les réentrées, les pauses, les respawns et l’absence de pop ou de doublon. Ne pas téléporter le quatrième fuyard sans intérieur accessible.
- Dans la candidate Pages, ne pas rétablir la jauge ou le texte numérique de vie. Le Sang Noir sur l’épée reste strictement `#000000`, progresse de la pointe vers le manche sur 21 paliers et n’atteint le manche qu’à 0 PV. Conserver le tremblement progressif sous 25 % et le réglage de confort.
- Conserver **F3** désactivé au démarrage, le gel du monde et de la reprise, les réglages réels de vitesse, lanterne et PV, ainsi que les repères de collisions, interactions, attaques, épée et PNJ. Chaque interaction garde un identifiant stable `#id` visible en F3.
- Ne pas préfixer les prompts monde par leur touche et ne pas utiliser d’ordinal dans leurs libellés. Conserver les indications de touches dans l’aide, les tutoriels et les boutons de dialogue. Ne pas réintroduire `first-corpse` ou « EXAMINER LE CORPS AU SEUIL ».
- Conserver le correctif de capture du pointeur pendant les dialogues lus avec E, dont Ryan confirme qu’il supprime le bug. Seule la pause volontaire avec Échap doit libérer le contrôle.
- **Placements et énigme du moulin :** conserver `millExterior` ouvert en L de 36 × 40 m avec les seuls éléments R2 existants, sans nouveau décor 3D non arbitré. Les barricades doivent ressembler à des barricades et leur modèle et collider se déplacent ensemble. `#mill-hide` reste une trappe à charnière au contact du plancher. Afficher l’ordre canonique **œil, main, cœur** et la vanne suivante **1/3, 2/3, 3/3**. Inspecter les relations dans la scène complète et rejouer les chemins avec le vrai `movePlayer`, le rayon joueur et `getNearestInteraction`.
- **Mère des Cendres :** conserver les trois frames natives 64 × 80 numérisées depuis la référence validée, le RLE hors ligne décodé par `daRawFill` sans `px()`, les 43 couleurs existantes, le billboard 4 × 5 m et le Cœur `[34,31]`. Ne pas rétablir l’ancien `drawMere`. Le rendu réel et l’acceptation artistique de Ryan restent requis.
- Laisser les maisons, le puits, l’Aveugle et les lectures facultatifs. Le joueur doit pouvoir aller directement au chemin du moulin sans examiner chaque porte ou objet.
- Conserver un vrai extérieur pour le chemin du moulin avec les sprites R2, et n’ajouter aucune lecture, attente ou répétition obligatoire pour remplir la durée de 30 minutes.
- La passe de validation par défaut s’arrête au village et au chemin **jusqu’au refuge**. Le retour explicite de Ryan sur la Mère des Cendres ouvre séparément un test boss limité au sprite, au timing du saut et au confort du tremblement. Ne pas étendre cette exception au rite, à la sortie ou à toute la mission.

## Jeu en développement et validation

- `LeFleauDuSangNoir-Mission1-30min.html` et `mission-1-30min/` forment la **version candidate de la mission 1 publiée sur GitHub Pages** : https://super-ryan-2.github.io/LeFleauDuSangNoir/LeFleauDuSangNoir-Mission1-30min.html. Runtime courant : [`4268e1e`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/4268e1e24c865e37b05602fde65a3e7e731f7b79), après [`9a93ee0`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/9a93ee0826ce6608d84c176a8d70d0b185dabe2f). Coquille de 13 721 octets, SHA-256 `1a84822725093b1f50f0477039667edeae883abbbf6086af70a1d1466856a3c5`. Le SHA du commit documentaire est lu sur `main` après push et n’est pas intégré à son propre contenu.
- Les corrections courantes couvrent les 18 hitboxes de portes divisées par deux, la sélection par proximité et regard, le refuge doublé, les deux transitions automatiques `#mill-door` et `#mill-path-exit`, l’absence d’icônes `legacyIcon` dans les dix zones inspectées, le `millExterior` ouvert en L de 36 × 40 m avec les éléments R2, les barricades et leur collider mobile, la trappe `#mill-hide`, l’ordre explicite œil/main/cœur et la Mère des Cendres numérisée en trois frames 64 × 80.
- Le balayage conserve 18 dégâts et un seuil de saut de 0,35 m uniquement pour cette attaque. Le tremblement de chaque coup du boss est remplacé, borné à 0,32 s et désactivable. Les 33 frames, les 15 frames provisoires de Rôdeur, les palettes, le Sang Noir `#000000`, les 12 scripts, les dialogues non concernés, les cinq Rôdeurs de 45 PV, les deux invocations et les 450 PV du boss sont préservés.
- Contrôles automatisés sur le candidat : **34 assets PASS**, **91 runtime simulé PASS avec 44 rendus factices**, **17 préservation PASS**, **98 invariants PASS**, **123 continuité PASS**, **7 chemins PASS avec 4/4 parcours**, **72 interactions moulin PASS**, **38 chemins moulin PASS avec 21/21 parcours et 3 transitions automatiques**, **23 contrôles de scène logicielle PASS** en `PASS_PARTIAL_SOFTWARE_ONLY`. Contre-tests : **14 boss**, **16 moulin**, **3 finaux**, avec rejeux du candidat seul documentés séparément. Catégories non additives.
- À `4268e1e`, la CSS, l’ancien guide et `SHA256SUMS.txt` servis sont exacts ; le HTML brut et tous les JavaScript servis ne sont pas comparés. Aucun vrai navigateur, WebGL interactif, audio réel, mesure de performance ou playtest humain n’a été validé. Les inspections logicielles du boss et du moulin sont partielles et ne valent pas validation artistique.
- `LeFléauDuSangNoir.html`, à la racine, reste **l’ancienne version Three.js autonome partielle, conservée séparément**, SHA-256 `77b61510496ee0e326ea46e6a16cdeb4507a1a17f6dc377b8e430ad5fb359247`. Ne pas l’utiliser pour tester la candidate Pages.
- Les planches de `assets/images/Jeu` restent des rendus logiciels, pas des captures navigateur. `Mission 1/dialogue-villageois-aveugle.md` reste le fichier de travail du dialogue. Le canvas séparé historique ne doit pas être modifié sans demande explicite.
- Les résultats consignés dans `README.md` et `docs/mission-1-30min-audit.md` proviennent de tests simulés sous Node et Python et de vérifications GitHub, SHA-256, blobs et lectures Pages partielles. Ils ne prouvent ni le rendu réel, ni l’écoute, ni la performance, ni les playtests. Les anciennes estimations de durée et l’ancienne planche à 21 interactions requises ne décrivent plus cette révision.
