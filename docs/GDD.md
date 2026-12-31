# LeFléauDuSangNoir : GDD opérationnel

## 1. Rôle et lecture dans une nouvelle conversation

Ce document est le point d’entrée opérationnel du projet. Il consolide au 31 décembre 2026 les choix validés par Ryan pour la mission 1, les règles communes aux prochaines missions et les limites de validation. Il évite de réexpliquer le scénario, la map, les PNJ, le combat, les graphismes, l’audio, les menus et les contrôles à chaque conversation.

Il ne remplace ni la bible, ni le code, ni les rapports de test. Il ne donne pas le droit de modifier le canon, un dialogue, une frame, une palette, un asset gelé, l’audio ou l’équilibrage sans arbitrage explicite de Ryan.

Ordre de lecture recommandé :

1. Lire ce GDD, puis `AGENTS.md` et `README.md` sur la branche `main`.
2. Lire `docs/bible-canonique.md` pour la cible narrative et `docs/audit-synchronisation.md` pour les corrections et l’historique.
3. Inspecter le code et les assets réellement présents avant de déduire qu’un système est implémenté.
4. Pour tout asset, lire aussi `docs/DA-PIPELINE.md`, `docs/da-manifest.json` et `docs/index-references-DA.md`.
5. Pour les preuves et les commandes, lire les README et rapports du dossier `tests/` concerné.

Règle de priorité : la demande explicite la plus récente de Ryan et la section « Campagne unifiée courante » de `AGENTS.md` priment sur les anciennes exceptions. Ce GDD consolide ces arbitrages. Toute nouvelle décision doit mettre à jour le GDD et les consignes courantes dans le même chantier. La bible décrit souvent une cible, pas une preuve d’implémentation. Les anciennes sections des README décrivant un retour au menu, une clef de cire, `#exit-path`, la suppression de `mill-hide` ou le remplacement de `embrace` sont historiques lorsqu’elles contredisent les arbitrages courants.

Statuts utilisés dans ce document :

- VALIDÉ PAR RYAN : choix explicitement arbitré. Cela ne signifie pas que le rendu navigateur, le mix ou le playtest est validé.
- CANON OU CIBLE : intention de conception conservée dans la bible, parfois pas encore implémentée.
- IMPLÉMENTÉ : présent dans le code ou les assets distants, sans validation perceptible présumée.
- PROVISOIRE : choix de travail réversible, en attente d’arbitrage ou de playtest.
- HISTORIQUE : ancienne candidate ou ancien état, à ne pas réappliquer au build courant.

## 2. Projet, stack et structure

- Jeu d’horreur et d’action à la première personne, avec exploration, épée au corps à corps, lanterne, énigmes environnementales et boss. Pas de FPS, de tir, d’arme à feu ou de narration vocale dans la version courante.
- Cible initiale PC, avec un mode tactile navigateur en complément. Le cap final rappelé par Ryan est un vrai jeu d’horreur PC et console d’au moins trois heures. La ou les consoles cibles ne sont pas précisées et le prototype Three.js n’est pas prêt pour une console.
- Structure canonique : un prologue puis six missions. La cible de travail est d’environ quatre heures sur le chemin principal, hors exploration supplémentaire. Cette durée n’est pas validée par playtest.
- Stack jouable de référence : Three.js dans Vibe Work, à préserver. Le port du prologue et de la mission 1 vers Unreal Engine 5.9 avec Vibe Code est annoncé. Le choix C++ ou Blueprint et le template Blank ou First Person ne sont pas arbitrés. Ne pas réécrire la version Three.js pendant ce port.
- Le joueur incarne le Porteur du Fléau depuis le début. Sir Lucian est un personnage distinct et le boss final. Ne jamais écrire « vous êtes Sir Lucian ».
- Le prologue laisse le joueur faire lui-même la mauvaise association avec Lucian. Les PNJ de la mission 1 l’appellent « chevalier », « étranger » ou « toi », jamais Lucian.

Progression canonique, pas état d’implémentation de chaque mission :

1. Mission 1, Les Cendres de Valmire, cible 30 min : Mère des Cendres, Cœur de cendre, étape du Sang, Pas de cendre et vie supplémentaire.
2. Mission 2, Le Monastère des Veines, cible 40 min : Chœur Écorché, Poumon de cire, étape du Souffle, course et double saut.
3. Mission 3, Les Ruines Anciennes, cible 45 min : Gardien aux Deux Visages, Œil de basalte, étape du Regard, contre parfait.
4. Mission 4, La Cité-Noire, cible 50 min : Boucher de la Cité-Noire, Nœud de chair, étape de la Chair, Combo de Sang et vitesse d’attaque.
5. Mission 5, Le Palais de Gallia, cible 45 min : Champion de Gallia, Sceau de fer, étape du Serment, Frappe du Fléau et vie supplémentaire.
6. Mission 6, Le Dernier Rite, cible 25 min : Sir Lucian, Couronne du Fléau, étape de l’Ombre et Forme du Porteur pendant le combat.

Vérité narrative à ne pas contredire : le Porteur était l’ancien champion du roi. Trahi pendant une guerre, il a utilisé un rituel interdit pour survivre et se venger, créant le Fléau du Sang Noir. Lucian l’a vaincu puis scellé, ce qui lui a fait perdre la mémoire, et a dispersé les cinq reliques dans cinq gardiens. Le roi a libéré le Porteur amnésique et lui a fait croire que réunir les reliques purifierait Gallia. Chaque relique défait en réalité une partie de l’ancien sceau et rend au Porteur sa puissance et sa mémoire. Lucian doit officiellement éradiquer le fléau et, en réalité, arrêter le Porteur si le rituel échappe au pouvoir royal.

## 3. Mission 1 : fiche de conception validée

Nom : Les Cendres de Valmire.

- Lieu : Valmire, village en bordure de forêt construit autour d’une chapelle, d’un puits et d’un moulin.
- Moment : de nuit, juste après une attaque d’habitants transformés par le Fléau.
- Ambiance : survivants terrés, cadavres, incendies, maisons délabrées et sales, bleu nuit et lueurs orange, Sang Noir strictement noir.
- Objectif apparent : enquêter sur l’attaque, comprendre ce qui est arrivé aux habitants et trouver un moyen de survivre.
- Objectif de progression : résoudre les vannes, vaincre la Mère des Cendres, récupérer le Cœur de cendre, accomplir l’étape du Sang au puits et débloquer Pas de cendre ainsi que 125 PV maximum.
- Fonction narrative réelle : installer le malaise, semer des indices sur l’identité du joueur et accomplir secrètement la première étape du rituel du Porteur.
- Level design validé : map très linéaire, avec peu de chemins secondaires. Ne pas ajouter de lectures, attentes ou répétitions obligatoires uniquement pour remplir la durée.
- Durée : cible de 30 minutes, pas durée mesurée ou validée par playtest. Les anciennes estimations par séquence ne sont pas des preuves.
- Combat initial : déplacements et attaques lents, épée basique, peu de vie, soins limités, aucune capacité spéciale avant le rite. Le dash n’est débloqué qu’après la Mère et le rite.

Formule du rite : « Que le sang ouvre la voie. »

Récompense canonique : Pas de cendre, une courte ruée directionnelle pour esquiver ou franchir un obstacle, et augmentation de la vie maximale. Le canon prévoit un court espace sûr pour la tester. Dans le build courant, ne pas recréer l’ancien tutoriel M1 trou/flammes sans nouvel arbitrage. Vérifier dans le code comment le dash est réellement enseigné avant de modifier la transition.

## 4. Mission 1 : scénario et textes à préserver

Séquence narrative canonique :

1. À l’arrivée, une femme observe le joueur derrière une porte et murmure : « Éteins ta lumière... il verrait... ». Elle referme brutalement la porte. Un corps aux veines noires est visible sur le seuil, sans examen obligatoire ni cible d’interaction ajoutées.
2. Dans les maisons, les villageois ont peur et fuient. Derrière une porte, un homme dit exactement : « Nous attendions le chevalier du roi. ». Ne pas réintroduire « Pas toi » sans nouvel arbitrage : ce rejet révélerait trop tôt le twist.
3. Sur la place de la chapelle, le vieux villageois anonyme blessé et aveuglé peut livrer son témoignage. Cette conversation est facultative et ne donne ni mission, ni clef, ni solution d’énigme, ni checkpoint, ni récompense.
4. Dans la chapelle, la fresque abîmée montre deux personnages distincts. Inscription à préserver : « L’un porte la lumière. L’autre porte le fléau. »
5. Le registre paroissial donne l’ordre des vannes et la formule : « L’œil voit. La main retient. Le cœur saigne. Que le sang ouvre la voie. »
6. Près du puits, le reflet du joueur semble brièvement avoir les yeux rouges. Le joueur peut l’attribuer à la lanterne.
7. Au moulin, l’ordre est œil, puis main, puis cœur. Une erreur libère un flux de Sang Noir et déclenche une poursuite scriptée. Le joueur doit éteindre sa lanterne et se cacher sous le plancher, puis les vannes sont réinitialisées. Aucun ennemi supplémentaire n’est ajouté pendant cette poursuite.
8. Le bon enchaînement retire le Sang Noir du moulin et expose le Cœur de la Mère. Après le boss, le joueur récupère le Cœur de cendre.
9. Dans la campagne courante, le joueur retourne à pied par l’arène, le moulin intérieur, l’extérieur, le chemin et le village jusqu’au puits. Il n’y a pas de téléportation directe au puits.
10. Au puits, le dépôt visuel de la relique ne la retire pas de l’inventaire réel. Le joueur prononce « Que le sang ouvre la voie. ». Les flammes noires reculent et le puits se calme. Le joueur croit à une purification ; il accomplit en réalité la première étape du rituel du Porteur.
11. Les murmures à conserver sont : « Il est venu avant la cloche. » puis « Alors il était déjà ici. ». Sur le moment, ils semblent parler du Fléau ; après le twist, ils indiquent que le Porteur était arrivé avant Lucian. La réflexion finale et le dernier reflet sont également à préserver selon les consignes courantes. Leur intégration effective dans le runtime doit être revérifiée avant toute modification de cette transition.
12. Après le rite, un fondu au noir enchaîne directement sur la mission 2 avec les PV et les fioles courants, sans retour au menu. Le relais ouvre directement le monastère.

Interdits dans le build courant : ne pas réintroduire la clef de cire, le ramassage d’une clef dans la chapelle, `#exit-path`, l’ancienne zone `exit`, l’ancien `exit-finish` ou l’ancien tutoriel de sortie trou/flammes. Les anciennes données `waxKey` servent seulement à migrer les sauvegardes et ne conditionnent plus l’accès.

Dialogue de l’Aveugle : les cinq pages actuellement présentes dans `Mission 1/dialogue-villageois-aveugle.md` et dans le code sont un texte de travail non validé, en cours de réécriture par Ryan. Ne pas les présenter comme canon et ne pas les réécrire à sa place. La validation porte sur ses six frames, pas sur ce dialogue.

## 5. Mission 1 : map, zones et progression implémentées

Zones actuelles dans `mission-1-30min/js/mission-1-content.js` :

- `village` : arrivée, scène de la témoin, fuyards, maisons, chapelle, puits et accès au chemin du moulin.
- `house1`, `house2`, `house3` : exploration et fuite intérieure, sans Rôdeur. Les maisons, puits, Aveugle et lectures facultatives ne doivent pas devenir une succession obligatoire de remplissage.
- `chapel` : fresque, registre, dessin facultatif et indices. Le chandelier central est supprimé, sans supprimer les bougies préservées de l’autel ou les bougies murales.
- `millPath` : vrai chemin extérieur, trois Rôdeurs principaux, tutoriel facultatif de l’épée au premier aggro et éclats facultatifs.
- `millExterior` : deux Rôdeurs principaux et deux barricades à déplacer pour ouvrir le moulin.
- `millInterior` : note facultative du meunier, trois vannes, poursuite scriptée et cachette `mill-hide`.
- `arena` : arène circulaire de la Mère, quatre piliers, trappe, Cœur exposé et relique.
- Retour : les mêmes zones sont traversées à pied dans le sens inverse après le Cœur, jusqu’au puits du village.

Drapeaux requis dans le compteur de progression courant : `millPathComplete`, `millBarricade1`, `millBarricade2`, `millExteriorComplete`, `puzzleSolved`, `bossDefeated`, `heartCollected`, `heartDeposited`, `riteDone`.

Drapeaux facultatifs dans ce compteur : `letter`, `dollReturned`, `house3Names`, `drawing`, `millToken`, `brokenCart`, `maelOptional`.

Ces listes décrivent le compteur de progression, pas tous les états techniques de session. Les checkpoints, lectures, reflets, poursuites et transitions possèdent leurs propres états. Aucun kill de Rôdeur ou de PNJ ne conditionne un objectif, une clef ou une récompense.

Transitions et interactions courantes à préserver :

- Point d’entrée unique : `LeFleauDuSangNoir.html`. Ne pas recréer `LeFleauDuSangNoir-Mission1-30min.html`.
- Les 12 scripts classiques conservent leur ordre relatif. Les 8 scripts de mission 2 sont insérés après `mission-1-system.js` et avant `menu-prologue-init.js` : contenu, noyau, monde, simulation, assets, audio, runtime, campagne.
- `#mill-door` et `#mill-path-exit` sont automatiques avec verrou de réentrance. `#mill-puzzle-note` est facultative et ne supprime pas `#mill-hide`. `#house1-hide` reste présent.
- Les interactions E exigent la proximité et la direction du regard. Ne pas ajouter de visée d’arme, d’icône flottante ou de porte flottante.
- Conserver les hitboxes divisées par deux des 18 portes physiques et ne pas créer d’entrée physique continue à travers les maisons sans arbitrage.

## 6. PNJ et villageois

Règles validées pour le périmètre de la mission 1 :

- Cinq PNJ secondaires sont présents dans la candidate : quatre fuyards et le villageois aveugle. Ils ont 45 PV, une mort de 0,9 s et ne sont jamais requis à tuer.
- Cette tueabilité est limitée aux PNJ secondaires de la mission 1. Ne pas la généraliser à Rovan, Lucian ou Elianor. Elianor est essentielle et non tuable dans la mission 2 ; Lucian doit être épargné à la fin.
- Dans les maisons accessibles, les PNJ fuient directement à l’opposé du joueur à 2,35 m/s, avec rayon 0,24 m, collisions et continuité aux seuils.
- Trois relais intérieurs conservent les états `idle`, `entering`, `inside`, ainsi que `activeZone` et `worldTime`. Auditer les entrées anticipées ou tardives, courts trajets, sorties pendant le relais, réentrées, pauses, respawns, morts et absences de pop ou de doublon.
- Le quatrième fuyard traverse réellement la façade en 0,65 s, termine 0,45 m derrière elle, puis son sprite est masqué et la porte se referme une fois. Ne pas le téléporter dans une autre maison.
- La marche est liée à la distance réellement parcourue : cycle de 1,6 m, bobbing synchronisé, respiration discrète de 0,008 m, pose figée à `step = 0` et pendant la pause. Ne pas redessiner les frames pour ces corrections.
- Le tutoriel facultatif de l’épée se déclenche au premier aggro sur le chemin, une fois par partie, avec libellé PC ou tactile. Il ne requiert aucun coup préalable dans `house1` et aucun kill.
- La lanterne et la cachette restent utilisables sans combattre.

Villageois aveugle :

- Vieux villageois anonyme, blessé et aveuglé pendant l’attaque, près de la chapelle. Il ne rejoint pas la fuite.
- Ses six frames retouchées sont validées et gelées. Bandana brun-gris opaque, sale, vieux et assombri couvrant les deux yeux. Sang humain rouge sombre et coulures confinés à ce blessé non infecté.
- Témoin facultatif uniquement : aucune mission, clef, aide d’énigme, checkpoint ou récompense. Son dialogue reste à réécrire par Ryan.

## 7. Combat et équilibrage de travail

Les valeurs ci-dessous sont des bases implémentées ou canoniques de travail, pas un équilibrage validé par playtest.

Joueur :

- Vie : 100 PV au départ, puis 125 après le rite.
- Vitesse de travail : 2,4 m/s.
- Épée : 20 dégâts, portée 2,2 m, arc 100°, cooldown 0,65 s.
- Soin : deux fioles, 45 PV en 1 s. Le joueur reste vulnérable et le soin est interruptible. Une fiole n’est pas consommée si la vie est déjà pleine.
- Pas de cendre : 7 m en 0,22 s, invulnérabilité de 0,16 s au début, récupération de 0,75 s après la ruée, aucun dégât infligé. Le cooldown total implémenté est 0,97 s.
- Normaliser la direction du dash pour que les entrées partielles ou diagonales conservent les 7 m. Ne pas laisser la magnitude analogique réduire la distance.

Rôdeurs :

- Principe arbitré : anciens villageois infectés, allure de mort-vivant, attaque au corps à corps, yeux rouges et Sang Noir strictement `#000000`. Ils sont distincts du Porteur et ne portent pas son armure.
- Cinq rencontres principales de 45 PV : trois dans `millPath` aux positions actuelles `(38,64)`, `(38,-2)`, `(38,-120)`, puis deux dans `millExterior` aux positions actuelles `(80,2)` et `(88,-7)`.
- Aucun Rôdeur dans la rue ou les maisons du village. Deux invocations affaiblies uniques apparaissent en phase 2 du boss ; leur implémentation actuelle leur donne 25 PV et 8 dégâts.
- Valeurs de travail actuelles : vitesse 1,1, aggro 8 m, portée 1,2 m, télégraphe 0,8 s, cooldown 1,4 s, récupération 0,65 s, 18 dégâts et deux télégraphes simultanés maximum.
- Le design visuel global des Rôdeurs et les aplats très massifs du dernier stade de sang restent non validés, même si le principe et certaines corrections ont été demandés par Ryan.

Mère des Cendres, socle canon :

- 450 PV. Durée visée de 4 à 6 minutes, non validée.
- Arène circulaire avec quatre piliers et une trappe sous le plancher.
- Cœur de cendre exposé après l’énigme. Les coups sur le cœur infligent deux fois plus de dégâts.
- Phase 1, de 100 à 50 % : balayage de braise de 18 dégâts avec annonce de 0,9 s ; saut d’au moins 0,35 m évitant seulement cette attaque ; trois anneaux de pluie de cendre de 3 m pendant 1,2 s ; étreinte du four de 25 dégâts à éviter derrière un pilier.
- Phase 2, de 50 à 0 % : cœur ouvert comme cible principale, deux invocations uniques, lignes de feu visibles pendant 1 s avant allumage, arrêt contre les piliers et couloir sûr accessible à pied. Le boss reste lisible et évitable sans dash.
- Tremblement de caméra borné à 0,32 s et désactivable dans les options de confort.

Implémentation courante à préserver en plus du socle : `embrace` et `groundSlam` coexistent. `groundSlam` utilise deux mains et deux télégraphes au sol, 25 dégâts même pendant un saut, une annonce actuelle de 1,1 s, un rayon de 0,88 m et une pose de 0,22 s. Ne pas remplacer silencieusement l’une par l’autre.

## 8. Direction artistique et fabrication des graphismes

Style validé : pixel art 16 bits sombre, pixels visibles, palette limitée, dithering et ombres oppressantes. Inspiration technique des contraintes de Basilisk SNES, sans copie de sprites ou de décors. Une optimisation SNES de production reste distincte du pipeline DA du jeu.

Références validées par Ryan, listées dans `docs/index-references-DA.md` et conservées dans `assets/images/References/` :

- Mère des Cendres : `01 - Mère des Cendres - design validé.jpg`.
- Valmire nocturne : `02 - Valmire nocturne - design validé.jpg`.
- Porteur du Fléau, chevalier médiéval classique entièrement noir : `03 - Porteur du Fléau - design validé.jpg`.
- Sir Lucian, chevalier en blanc noble et distinct du Porteur : `04 - Sir Lucian - design validé.jpg`.

Ces validations de concept ne valident pas automatiquement leurs adaptations 16 bits, leur intégration ou leur rendu dans le navigateur.

Assets gelés et couleurs :

- Préserver à l’identique les 24 frames de villageois, les 6 frames de l’Aveugle et les 3 rasters de cadavres, soit 33 frames.
- Ne pas recompresser ou requantifier globalement les 72 couleurs initiales et les 85 couleurs précédentes.
- La palette totale compte 100 couleurs avec les 15 frames provisoires de Rôdeur. Leur design global reste en attente.
- Sang Noir strictement `#000000`. Rouge humain uniquement pour l’Aveugle non infecté. Yeux rouges réservés aux infectés explicitement prévus par le canon, jamais à Lucian dans le prologue.
- Aucun pixel noir `#000000` dans les rasters des surfaces marchables de M1, M2 et des futures missions. Cette règle ne s’étend pas aux props, ombres et au Sang Noir. Les multiplicateurs blancs ou walkable des matériaux ne sont pas des pixels et ne doivent pas entrer dans les palettes. Le rendu éclairé sous lanterne reste à vérifier dans un vrai navigateur.

Pipeline DA obligatoire pour tout asset actuel ou futur :

1. Conserver la source originale et son SHA-256.
2. Détourer ou recadrer sans écraser la source ni les assets validés.
3. Réduire à la résolution native déclarée et appliquer les réglages de la famille.
4. Quantifier vers une palette fixe versionnée avec dithering ordonné Bayer 4×4, jamais de bruit coloré aléatoire.
5. Pour une planche numérisée, encoder le RLE hors ligne puis décoder les indices déjà quantifiés avec `daRawFill`, sans `px()` ni requantification dans le runtime. Pour une texture procédurale, passer exclusivement par `pixelTexture()` puis `px()`.
6. Afficher en nearest-neighbor : `imageSmoothingEnabled = false`, `NearestFilter`, pas de mipmaps et `image-rendering: pixelated`.
7. Déclarer dans `docs/da-manifest.json` la source, la résolution, la famille, la palette et le statut. Toute nouvelle couleur exige une révision explicite du manifeste et des tests.
8. Extraire les textures et géométries effectivement instanciées par le build, produire et inspecter une planche native, puis lancer les tests de palette, RLE, collisions et préservation. Une planche reconstruite séparément n’est pas une preuve du build.

Manifeste courant déclaré dans `AGENTS.md` : version 1.7.0, révision `2026-12-30-M1-FEEDBACK`, copie embarquée synchronisée. Les déclarations M2 `mission-2-actors` et `mission-2-choeur-ecorche` restent bloquées pendant l’arbitrage de Ryan. Ne pas les activer ni ajouter de couleur sans accord explicite.

Préférences de level art :

- Conserver les anciens designs extérieurs R2 sombres 16 bits. Ne plus ajouter de modèles, barrières ou décorations 3D extérieurs sans demande explicite.
- Conserver l’approche procédurale des intérieurs sans la déclarer meilleure. Privilégier des matières lisibles, colorées et texturées sous la lanterne plutôt que des surfaces presque blanches ou unicolores.
- Ne pas réintroduire d’icône ou de porte flottante. Vérifier le contact au sol ou au mur, l’alignement, l’orientation et la fonction lisible de chaque prop dans la scène complète.
- Le nouveau dessin et les nouvelles couleurs de la fresque de la chapelle sont des propositions intégrées, pas des validations artistiques.
- Les propositions R2 de toits, HUD, épée, lanterne et prologue restent en attente tant que Ryan ne les a pas explicitement validées.

Présentation R6 de la Mère, planche validée puis intégrée, rendu en jeu non validé :

- Cinq frames natives 64 × 80 : `idle`, `walk`, `ashRain`, `groundSlam`, `dead`, avec 43 couleurs.
- Bras intégrés aux sprites, mains 3D logiques masquées, ancres de cœur par frame et frame `walk` seulement après déplacement réel mesuré.
- Cadavre horizontal persistant à `y = 0.08`, ordre Euler `YXZ`, sans double rotation et halo thoracique masqué.
- Relique séparée de 17 × 27 pixels, 222 pixels opaques et sept couleurs existantes.

Derniers correctifs implémentés, sans validation du rendu :

- [`bdcfee7`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/bdcfee709690d77ab700a61196a468625548ac1a) : filtre CSS et vignette allégés.
- [`f4b6618`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/f4b6618f6d470131c4072cc52e54e0cc6f347cb8) : route du moulin de largeur 7,4, overlap 0,02, suppression du plancher générique extérieur, grand sol unique et surface audio alignée sur la route.
- [`f232b1a`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/f232b1af5acd7711082694244cbdfac11571e9cf) : `#mill-door` déplacé à `(2.5,-27)`, transition automatique vers `millPath`, spawn `(40,100,yaw 0)`, rayon 0,8 et `aimY 1.0`.
- [`6994cfb`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/6994cfba652f059ba41933a38c2aa93a7d4a0c41) : transparences finales de vignette, bords `rgba(0,0,0,0.18)`, centre radial transparent à 32 % puis `rgba(0,0,0,0.60)`.

## 9. Audio et sound design

Règles validées :

- Version sans voix. Tous les dialogues, le prologue, les rites, la fin et les crédits sont sous-titrés. Ne pas réintroduire de narration vocale ou de voix enregistrée dans cette version.
- Musique instrumentale originale par mission et par état, avec des boucles de même tempo, durée et motif pour permettre des transitions synchronisées.
- L’audio démarre après un geste utilisateur et peut être coupé dans les options.

Pack musical `assets/audio/Gallia_Valmire_Music/` :

- Prologue : 16 s, lecture unique.
- Exploration, combat et boss : trois boucles de 32 s à 120 BPM, mesure 4/4, couleur de ré mineur avec mi bémol et do dièse, motif commun ré, mi bémol, fa, do dièse.
- Rite : 8 s, lecture unique.
- Cinq WAV PCM 16 bits, stéréo, 44 100 Hz, synthèse originale sans échantillon externe ni voix. `composition.json`, `generate_music.py`, `verification.json` et `LISEZ_MOI.txt` documentent la régénération et les contrôles.
- Statut : contrôles techniques seulement. Rendu artistique, fondus, ducking, équilibre et mix final ne sont pas validés par écoute réelle.

Pack SFX `assets/audio/Gallia_Valmire_SFX/` :

- Conserver les 19 sons initiaux et les trois cris de villageois synthétisés ajoutés, soit 22 WAV originaux mono PCM 16 bits à 44 100 Hz.
- Les cris sont non verbaux et sans parole. Ils sont déclenchés par l’unique entrée dans le village qui lance la fuite, pas tous les 1,45 m.
- Pas espacés de 1,45 m, avec deux variantes alternées. La surface jouée doit suivre la matière visiblement affichée sous le joueur : herbe, boue, pierre, bois ou cendre. Ne pas utiliser le seul nom de zone ou un ancien mapping.
- Ne pas ajouter de pas de béton tant qu’aucun sol béton visible n’est déclaré. `black-puddle` est du Sang Noir, pas de l’eau.
- Les samples herbe, bois et cendre restent dans le pack et supportés, mais ne sont pas attribués à des sols qui ne montrent pas ces matières.
- Vent extérieur coupé à l’intérieur. Feu et crépitements spatialisés et atténués par distance. Épée avec souffle et impact seulement sur un coup confirmé. Alertes, télégraphes, attaques et respiration des Rôdeurs spatialisés.
- Conserver les cues procéduraux existants et le repli en cas d’asset manquant, de taille ou SHA-256 invalide, ou d’échec de décodage.
- Transport GitHub : les `.wav.base64` sont la source versionnée. Le navigateur charge `manifest.json` en même origine après un geste utilisateur, décode le Base64, vérifie taille et SHA-256 si Web Crypto est disponible, puis appelle `decodeAudioData`.
- Statut : les calculs de gains et les contrôles Web Audio simulé ne valident ni le mix, ni le rendu stéréo, ni l’écoute sur PC ou appareil tactile.

## 10. Menus, contrôles, options et sauvegarde courants

Menu principal actuel :

- `Mobile tactile`
- `Nouvelle partie`
- `Continuer`
- `Jouer la mission 1`
- `Options`

Pause actuelle :

- `Reprendre`
- `Options`
- `Recommencer le prologue`, masqué en mobile
- `Recommencer la mission`
- `Retour au menu`, sans sauvegarde

Options présentes :

- Sound design sans parole.
- Grain, scanlines et distorsion.
- Feux animés à 8 images/s.
- Lanterne en sprite.
- Tremblements de caméra et de main.
- Réduction des clignotements.
- Champ de vision de 60 à 90°, avec 68° par défaut.
- Textes et sous-titres normaux ou grands.

Commandes PC :

- WASD : déplacer.
- Souris : regarder.
- Clic gauche : épée.
- E : interagir et faire défiler les dialogues.
- F : lanterne.
- R : soin.
- Espace : saut.
- Maj : Pas de cendre après le rite.
- M : son.
- F3 : mode développement.
- Échap : pause.

Mode tactile navigateur :

- Joystick, glissement pour la caméra et boutons Épée, E, Saut, Dash, Soin, Lampe et Pause.
- Pointer Events multi-touch avec capture, sans pointer lock ni overlay souris.
- Préserver les safe-areas, la reprise et le respawn contrôlables.
- Masquer les commandes pendant les dialogues, pauses et blackouts.
- Ne pas proposer `Recommencer le prologue` dans la pause mobile.
- Ce mode est implémenté en complément du PC, pas validé sur appareil physique.

Mode développement F3 :

- Désactivé au démarrage.
- Vitesse de 0,25 à 4.
- Lanterne : puissance 0 à 8 et portée 1 à 30.
- PV exacts avec brouillon persistant, Appliquer ou Entrée, boutons ±5 et ±25, maximum 125. Valeur vide ou invalide sans effet, 0 PV déclenche la mort.
- Repères pour collisions, interactions, attaques, épée et PNJ. Chaque interaction garde un identifiant stable `#id` visible en F3.

Vie et interface dans la candidate M1 :

- L’ancienne jauge HUD et le texte numérique de vie sont supprimés hors mode développement, à la demande de Ryan.
- Le Sang Noir sur l’épée reste strictement `#000000`, avec 21 paliers de la pointe vers le manche. Une petite trace existe à vie pleine et le manche n’est atteint qu’à 0 PV.
- Le tremblement progressif sous 25 % de vie respecte le réglage de confort.
- Ne pas présumer que tous les éléments d’interface décrits dans la bible sont implémentés : jauge de boss, dégâts directionnels, remappage, mode mono, journal, options de contre et de dégâts doivent être vérifiés dans le code avant d’être annoncés.

Sauvegarde et relais :

- Mission 1 : checkpoints de session uniquement, pas de sauvegarde persistante. `Retour au menu` ne sauvegarde pas.
- `Continuer` ne charge qu’une sauvegarde locale de mission 2 valide. Ne pas inventer de sauvegarde persistante de mission 1.
- Clés M2 actuelles : `gallia.mission-2.progression.v2`, `gallia.mission-2.settings.v2`, `gallia.campaign.progression.v2`. Les clés legacy `gallia.mission-2.progression.v1` et `gallia.mission-2.settings.v1` restent lisibles pour migration.
- Le relais transmet la progression v2 et le runtime `{version: 1, hp, maxHp, flasks}`.
- Les reliques récupérées restent dans l’inventaire réel malgré leurs dépôts visuels.

Prologue implémenté, rendu non validé :

- Trois tableaux digitisés de 384 × 216, durées de 16,5, 11,5 et 17,5 s, puis fondu au noir de 1,15 s.
- Lecture et redémarrage automatiques. Aucun chapitre, compteur, bouton, clic, Entrée ou Espace ne fait avancer la cinématique. Échap ouvre seulement la pause.
- Deuxième texte public : « Personne ne sait réellement d’où vient le Fléau. Il a d’abord attaqué et contaminé les récoltes, puis il est devenu une maladie qui s’est répandue parmi les habitants. » Cette phrase décrit la connaissance publique incomplète, pas la vérité cachée.
- Seuls le recadrage, les braises et le fondu sont animés. Ne pas réintroduire les réseaux de lignes noires arbitraires, le grain ou le tracking de cette cinématique.

## 11. Règles de production pour la mission suivante

- Travailler uniquement dans `Super-Ryan-2/LeFleauDuSangNoir`, branche `main`. Ne pas utiliser l’ancien dossier Desktop comme copie de travail ou source de publication.
- Relire le HEAD distant, ce GDD, `AGENTS.md`, `README.md` et les fichiers concernés avant toute modification. Préserver le travail de Ryan et faire la plus petite modification cohérente.
- Ne pas modifier Unreal, les missions 3 et 4 ou un autre chantier sans demande explicite. Les missions 3 et 4 actuelles sont des greybox PC réversibles, pas les missions complètes.
- Distinguer dans chaque proposition le validé, le canon ou cible, l’implémenté, le provisoire et l’historique. Ne pas transformer une valeur de travail en canon parce qu’elle est dans le code.
- Conserver les capacités et reliques précédentes, la continuité des sauvegardes et les exceptions narratives. Ne pas rendre un PNJ protégé tuable par généralisation.
- Ne pas ajouter de kill obligatoire, de FPS, d’arme à feu, de voix, de lecture repetitive ou d’attente artificielle pour allonger une mission.
- Pour tout asset, appliquer le pipeline DA et mettre à jour le manifeste avec son statut réel. Ne jamais modifier une clé préservée pour « améliorer » le rendu.
- Exécuter les tests pertinents et les contre-tests sur la candidate exacte. Les simulations Node ne valent ni vrai navigateur, ni WebGL, ni rendu GPU, ni écoute réelle, ni mesure de performance, ni playtest humain.
- Publier depuis une candidate alignée sur le HEAD distant avec une liste explicite de chemins. Faire un commit par modification logique, puis revérifier HEAD, commit, diff, blobs et contenus réellement servis par Pages.
- Recharger le skill `amelioration-lefleau` et exécuter ses 19 contrôles à la fin de chaque travail. Consigner chaque contrôle comme `PASS`, `ÉCHEC`, `BLOQUÉ` ou `NON APPLICABLE`, avec preuve ou justification.
- Vérifier `SHA256SUMS.txt` lors des audits et ne pas le déclarer vert sans rejeu. Ne pas le resynchroniser silencieusement dans un chantier qui ne l’autorise pas.

Critère de fin d’une mission : parcours critique complet, objectifs et drapeaux cohérents, boss et relique fonctionnels, capacité suivante testable dans un espace sûr, PNJ et états continus, assets déclarés, sauvegardes et relais validés, textes au statut explicite, tests et contre-tests consignés, puis validation navigateur, visuelle, audio, performance et playtest humain séparément documentées.

## 12. Points explicitement non validés ou ouverts

- Durée réelle de la mission 1 et sensation de combat.
- Rendu WebGL, transitions, collisions perçues, lisibilité, confort tactile et performances dans un vrai navigateur ou sur appareil physique.
- Design global des Rôdeurs, stade de sang très massif, propositions R2, nouveau dessin et nouvelles couleurs de la fresque.
- Dialogue de l’Aveugle, en cours de réécriture par Ryan.
- Écoute réelle, équilibre des pas, transitions musicales, ducking et mix final.
- Choix Unreal C++ ou Blueprint et Blank ou First Person.
- Gravité, plateformes, placements, boucle de boss, checkpoints, assets et audio provisoires de la mission 2.
- Présence effective et raccord des murmures et de la réflexion finale dans le runtime courant avant modification de la transition M1 vers M2.
- Synchronisation complète de `SHA256SUMS.txt`, à revérifier sur le commit exact plutôt que présumée.

## 13. Index des sources détaillées

- [Consignes de travail AGENTS.md](../AGENTS.md)
- [État courant README.md](../README.md)
- [Bible canonique](bible-canonique.md)
- [Audit de synchronisation](audit-synchronisation.md)
- [Pipeline DA](DA-PIPELINE.md)
- [Manifeste DA](da-manifest.json)
- [Index des références artistiques](index-references-DA.md)
- [Guide de la mission 1](../mission-1-30min/README.md)
- [Guide de la mission 2](../mission-2-40min/README.md)
- [Guide de la campagne unifiée et de ses preuves](../tests/mission-2-unified-20261229/README.md)
- [Dialogue de travail de l’Aveugle](../Mission%201/dialogue-villageois-aveugle.md)
- [Pack musical de Valmire](../assets/audio/Gallia_Valmire_Music/LISEZ_MOI.txt)
- [Pack SFX de Valmire](../assets/audio/Gallia_Valmire_SFX/LISEZ_MOI.txt)
- [Point d’entrée du jeu](../LeFleauDuSangNoir.html)
