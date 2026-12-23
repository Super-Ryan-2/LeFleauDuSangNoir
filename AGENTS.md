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
- **Faire un commit sur `main` après chaque modification logique**, sans accumuler les changements non poussés. Attendre le déploiement Pages, recharger avec Ctrl+F5, vérifier la console et tester le jeu. Joindre les résultats et les limites de validation.
- Exécute les tests disponibles. Si Unreal, un vrai navigateur, une écoute audio ou un playtest ne peut pas être validé, indique-le explicitement.
- Pour la candidate actuelle, ne pas réintroduire d’images flottantes pour les interactions. Utiliser des modèles 3D reconnaissables, ancrés et alignés sur leurs collisions. Les portes doivent rester dans leur encadrement et les PNJ hors des murs.
- Meubler les intérieurs et conserver la capture du pointeur pendant les dialogues lus avec E. Seule la pause volontaire avec Échap doit libérer le contrôle.
- Laisser les maisons, le puits, l’Aveugle et les lectures facultatifs. Le joueur doit pouvoir aller directement au chemin du moulin sans examiner chaque porte ou objet.
- Conserver un vrai extérieur pour le chemin du moulin et n’ajouter aucune lecture, attente ou répétition obligatoire pour remplir la durée de 30 minutes.
- La passe de validation demandée par Ryan s’arrête au refuge. Ne pas lui demander de valider le boss, le rite ou la sortie avant d’avoir corrigé les défauts réellement observés dans cette zone.

## Jeu en développement et validation

- `LeFleauDuSangNoir-Mission1-30min.html` et `mission-1-30min/` forment la **version candidate de la mission 1 déployée sur GitHub Pages** : https://super-ryan-2.github.io/LeFleauDuSangNoir/LeFleauDuSangNoir-Mission1-30min.html. Révision runtime et guide vérifiée au commit `200eccd2adc595a257d40238e8fd8fb75e1d54d5`, avec le code du chemin au commit `9ed022727387e205d8fad50dd1d44749b0def2d8`. Page de 11 287 octets, SHA-256 `93215e1afd7172158c274283c35aadeeda883b6eb664deb2d8cf9c664de01211`. Les 17 fichiers correspondent aux sources par taille, SHA-256 et blob Git.
- Cette révision remplace les images flottantes par des modèles 3D, aligne les portes, corrige les PNJ, meuble les intérieurs, conserve le contrôle pendant les dialogues, rend l’exploration facultative, élargit le village et reconstruit le chemin en extérieur. Le chemin compte dix cibles espacées et seule sa sortie est obligatoire.
- Contrôles automatisés : **757 système PASS**, **61 runtime Pages PASS avec 79 rendus factices**, **183 audit statique PASS** et **20 contrôles de déploiement PASS**, dont 17/17 fichiers. Les scripts de test ne sont pas encore publiés dans le dossier Pages. Aucun vrai navigateur, rendu WebGL réel, audio réel ou playtest humain n’a été validé.
- `LeFléauDuSangNoir.html`, à la racine du projet, est **l’ancienne version Three.js autonome partielle, conservée séparément** : prologue automatique R2, carte agrandie, toits corrigés, HUD uni, cinq Rôdeurs provisoires, épée et lanterne redessinées et sound design procédural. SHA-256 `77b61510496ee0e326ea46e6a16cdeb4507a1a17f6dc377b8e430ad5fb359247`. Ne pas l’utiliser pour tester le nouveau chemin des cendres. Les contrôles consignés ont été réalisés avant le renommage et l’harmonisation des libellés ; ils ne valident pas encore ce fichier exact.
- `assets/images/Jeu/assets-natifs-build-r2.png`, `assets/images/Jeu/corrections-natives-r2.png`, `assets/images/Jeu/apercu-rodeurs-proposition.png` et `assets/images/Jeu/apercu-prologue-digitise.png` sont les quatre planches R2 à faire valider. `assets/images/Jeu/apercu-villageois-aveugle.png` présente les six frames validées de l’Aveugle. Ces images sont extraites du HTML puis rendues logiciellement, pas capturées dans un navigateur.
- `Mission 1/dialogue-villageois-aveugle.md` est le fichier de travail du dialogue. Ce dossier accueillera aussi les notes, le scénario exact et le gameplay de la mission.
- Le canvas séparé « Le Fléau du Sang Noir : prologue et mission 1 » existe toujours dans Vibe. Sa copie locale et son dossier de tests ont été supprimés lors du nettoyage demandé par Ryan ; ne pas modifier ce canvas sans demande explicite.
- Les résultats consignés dans `README.md` et `docs/mission-1-30min-audit.md` proviennent de tests simulés sous Node et Python et de vérifications HTTP, SHA-256 et blobs Git. Ils ne prouvent ni le rendu dans un vrai navigateur, ni une écoute réelle, ni la performance, ni les playtests, ni une validation Unreal ou Xbox. Les anciennes estimations de durée et l’ancienne planche à 21 interactions requises ne décrivent plus cette révision.
