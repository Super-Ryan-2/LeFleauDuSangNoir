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
- Ne pas réintroduire d’image de porte flottante devant les façades. Conserver les interactions **E** avec `hideIcon: true` et ne pas créer d’entrées physiques continues à travers les maisons sans arbitrage explicite de Ryan.
- Pour les fuyards reliés à un intérieur, conserver les états `idle`, `entering` et `inside`, le relais par le seuil et le temps monde figé. Auditer les entrées anticipées et tardives, les courts trajets, les sorties pendant le relais, les réentrées, les pauses, les respawns et l’absence de pop ou de doublon. Ne pas téléporter le quatrième fuyard sans intérieur accessible.
- Dans la candidate Pages, ne pas rétablir la jauge ou le texte numérique de vie. Le Sang Noir sur l’épée reste strictement `#000000`, progresse de la pointe vers le manche sur 21 paliers et n’atteint le manche qu’à 0 PV. Conserver le tremblement progressif sous 25 % et le réglage de confort.
- Conserver **F3** désactivé au démarrage, le gel du monde et de la reprise, les réglages réels de vitesse, lanterne et PV, ainsi que les repères de collisions, interactions, attaques, épée et PNJ. Chaque interaction garde un identifiant stable `#id` visible en F3.
- Ne pas préfixer les prompts monde par leur touche et ne pas utiliser d’ordinal dans leurs libellés. Conserver les indications de touches dans l’aide, les tutoriels et les boutons de dialogue. Ne pas réintroduire `first-corpse` ou « EXAMINER LE CORPS AU SEUIL ».
- Conserver le correctif de capture du pointeur pendant les dialogues lus avec E, dont Ryan confirme qu’il supprime le bug. Seule la pause volontaire avec Échap doit libérer le contrôle.
- Laisser les maisons, le puits, l’Aveugle et les lectures facultatifs. Le joueur doit pouvoir aller directement au chemin du moulin sans examiner chaque porte ou objet.
- Conserver un vrai extérieur pour le chemin du moulin avec les sprites R2, et n’ajouter aucune lecture, attente ou répétition obligatoire pour remplir la durée de 30 minutes.
- La passe de validation demandée par Ryan s’arrête au refuge. Ne pas lui demander de valider le boss, le rite ou la sortie avant d’avoir corrigé les défauts réellement observés dans cette zone.

## Jeu en développement et validation

- `LeFleauDuSangNoir-Mission1-30min.html` et `mission-1-30min/` forment la **version candidate de la mission 1 publiée sur GitHub Pages** : https://super-ryan-2.github.io/LeFleauDuSangNoir/LeFleauDuSangNoir-Mission1-30min.html. Runtime courant : `ed031892eb92e8a21225f3895f60592941d36974` ; guide courant : `a80ea079a31180c38ec88671deea53b97fd395f1`. Page de 13 721 octets, SHA-256 `1a84822725093b1f50f0477039667edeae883abbbf6086af70a1d1466856a3c5`. Les 17 fichiers de la candidate correspondent aux sources du dépôt par taille, SHA-256 et blob Git, le guide étant vérifié séparément. À `a80ea079`, HTML extrait et CSS servie vérifiés, JavaScript servis seulement partiels car deux lectures ont été refusées.
- La révision courante conserve les anciens designs extérieurs R2, le correctif de souris, l’exploration facultative, les 33 frames, les dialogues et les invariants de combat. Trois fuyards sont relayés vers les intérieurs par `idle/entering/inside`, avec traversée de 1,1 s, distance ≤ 2,4 et progression ≥ 0,75 ; le quatrième n’est pas téléporté. Le Sang Noir remplace la jauge sur 21 paliers, F3 fournit les réglages et repères demandés, et les prompts sont nettoyés sans touche ni ordinal. `first-corpse` est supprimé.
- Contrôles automatisés : **1 020 assertions système PASS**, **132 contrôles runtime simulé PASS avec 143 rendus factices**, **262 audits statiques PASS**, **13 contre-tests PASS**, **33 contrôles de planche intérieure PASS** et **21 contrôles de planche du Sang Noir PASS**. Catégories non additives. Aucun vrai navigateur, WebGL réel, audio réel, mesure de performance ou playtest humain n’a été validé. La vérification Pages est partielle tant que les JavaScript effectivement servis ne sont pas tous relus.
- `LeFléauDuSangNoir.html`, à la racine du projet, est **l’ancienne version Three.js autonome partielle, conservée séparément** : prologue automatique R2, carte agrandie, toits corrigés, HUD uni, cinq Rôdeurs provisoires, épée et lanterne redessinées et sound design procédural. SHA-256 `77b61510496ee0e326ea46e6a16cdeb4507a1a17f6dc377b8e430ad5fb359247`. Ne pas l’utiliser pour tester le nouveau chemin des cendres. Les contrôles consignés ont été réalisés avant le renommage et l’harmonisation des libellés ; ils ne valident pas encore ce fichier exact.
- `assets/images/Jeu/assets-natifs-build-r2.png`, `assets/images/Jeu/corrections-natives-r2.png`, `assets/images/Jeu/apercu-rodeurs-proposition.png` et `assets/images/Jeu/apercu-prologue-digitise.png` sont les quatre planches R2 à faire valider. `assets/images/Jeu/apercu-villageois-aveugle.png` présente les six frames validées de l’Aveugle. Ces images sont extraites du HTML puis rendues logiciellement, pas capturées dans un navigateur.
- `Mission 1/dialogue-villageois-aveugle.md` est le fichier de travail du dialogue. Ce dossier accueillera aussi les notes, le scénario exact et le gameplay de la mission.
- Le canvas séparé « Le Fléau du Sang Noir : prologue et mission 1 » existe toujours dans Vibe. Sa copie locale et son dossier de tests ont été supprimés lors du nettoyage demandé par Ryan ; ne pas modifier ce canvas sans demande explicite.
- Les résultats consignés dans `README.md` et `docs/mission-1-30min-audit.md` proviennent de tests simulés sous Node et Python et de vérifications HTTP, SHA-256 et blobs Git. Ils ne prouvent ni le rendu dans un vrai navigateur, ni une écoute réelle, ni la performance, ni les playtests, ni une validation Unreal ou Xbox. Les anciennes estimations de durée et l’ancienne planche à 21 interactions requises ne décrivent plus cette révision.
