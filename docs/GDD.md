# LeFléauDuSangNoir : GDD unique et autonome

## Sommaire

- [1. Rôle du document unique et priorité des sources](#1-rôle-du-document-unique-et-priorité-des-sources)
- [2. Projet, stack et structure](#2-projet-stack-et-structure)
- [3. Mission 1 : fiche de conception validée](#3-mission-1--fiche-de-conception-validée)
- [4. Mission 1 : scénario et textes à préserver](#4-mission-1--scénario-et-textes-à-préserver)
- [5. Mission 1 : map, zones et progression implémentées](#5-mission-1--map-zones-et-progression-implémentées)
- [6. PNJ et villageois](#6-pnj-et-villageois)
- [7. Combat et équilibrage de travail](#7-combat-et-équilibrage-de-travail)
- [8. Direction artistique et fabrication des graphismes](#8-direction-artistique-et-fabrication-des-graphismes)
- [9. Audio et sound design](#9-audio-et-sound-design)
- [10. Menus, contrôles, options et sauvegarde courants](#10-menus-contrôles-options-et-sauvegarde-courants)
- [11. Règles de production pour la mission suivante](#11-règles-de-production-pour-la-mission-suivante)
- [Partie I complémentaire : détails techniques M1 à préserver ou revérifier](#partie-i-complémentaire--détails-techniques-m1-à-préserver-ou-revérifier)
- [Partie II : conception canonique intégrale du jeu](#partie-ii--conception-canonique-intégrale-du-jeu)
  - [II.1. Verrou narratif du twist](#ii1-verrou-narratif-du-twist)
  - [II.2. Boucle de progression, combat et level design](#ii2-boucle-de-progression-combat-et-level-design)
  - [II.3. Prologue de LeFléauDuSangNoir](#ii3-prologue-de-lefléaudusangnoir)
  - [II.4. Mission 1 : Les Cendres de Valmire](#ii4-mission-1--les-cendres-de-valmire)
  - [II.5. Lecture des indices avant et après le twist](#ii5-lecture-des-indices-avant-et-après-le-twist)
  - [II.6. Mission 2 : Le Monastère des Veines](#ii6-mission-2--le-monastère-des-veines)
  - [II.7. Mission 3 : Les Ruines Anciennes](#ii7-mission-3--les-ruines-anciennes)
  - [II.8. Mission 4 : La Cité-Noire](#ii8-mission-4--la-cité-noire)
  - [II.9. Mission 5 : Le Palais de Gallia](#ii9-mission-5--le-palais-de-gallia)
  - [II.10. Mission 6 : Le Dernier Rite](#ii10-mission-6--le-dernier-rite)
  - [II.11. Crédits finaux](#ii11-crédits-finaux)
  - [II.12. Structure et durée cible](#ii12-structure-et-durée-cible)
  - [II.13. Conventions de production et contrôles](#ii13-conventions-de-production-et-contrôles)
  - [II.14. Statistiques et pouvoirs détaillés](#ii14-statistiques-et-pouvoirs-détaillés)
  - [II.15. Bestiaire et archétypes d’ennemis](#ii15-bestiaire-et-archétypes-dennemis)
  - [II.16. Conception détaillée des boss](#ii16-conception-détaillée-des-boss)
  - [II.17. Plans détaillés des niveaux](#ii17-plans-détaillés-des-niveaux)
  - [II.18. Scripts de dialogues et répliques](#ii18-scripts-de-dialogues-et-répliques)
  - [II.19. Vertical slices](#ii19-vertical-slices)
  - [II.20. Interface, audio, direction artistique et accessibilité](#ii20-interface-audio-direction-artistique-et-accessibilité)
  - [II.21. Assets, systèmes techniques et critère de fin de production](#ii21-assets-systèmes-techniques-et-critère-de-fin-de-production)
- [Partie III : implémentation courante de M2, M3 et M4](#partie-iii--implémentation-courante-de-m2-m3-et-m4)
  - [III.1 : Mission 2, implémentation unifiée et choix provisoires](#iii1--mission-2-implémentation-unifiée-et-choix-provisoires)
  - [III.2 : Mission 3, greybox PC de la slice 3](#iii2--mission-3-greybox-pc-de-la-slice-3)
  - [III.3 : Mission 4, greybox PC de la slice 3](#iii3--mission-4-greybox-pc-de-la-slice-3)
- [Partie IV : pipeline DA, références visuelles et tests](#partie-iv--pipeline-da-références-visuelles-et-tests)
  - [IV.1 : Chaîne DA obligatoire et état documenté](#iv1--chaîne-da-obligatoire-et-état-documenté)
  - [IV.2 : Rôdeurs R4, peau et feedback documentés](#iv2--rôdeurs-r4-peau-et-feedback-documentés)
  - [IV.3 : Rôdeurs R5, dernier déplacement des yeux documenté](#iv3--rôdeurs-r5-dernier-déplacement-des-yeux-documenté)
  - [IV.4 : Franchissement du quatrième fuyard](#iv4--franchissement-du-quatrième-fuyard)
  - [IV.5 : Animation R6 de la Mère des Cendres](#iv5--animation-r6-de-la-mère-des-cendres)
  - [IV.6 : Familles DA, exceptions et déclaration des nouveaux assets](#iv6--familles-da-exceptions-et-déclaration-des-nouveaux-assets)
  - [IV.7 : Références visuelles et statuts des assets](#iv7--références-visuelles-et-statuts-des-assets)
  - [IV.8 : Commandes de test et limites d’exécution](#iv8--commandes-de-test-et-limites-dexécution)
  - [IV.9 : Audit obligatoire de fin de travail](#iv9--audit-obligatoire-de-fin-de-travail)
- [Partie V : Arbitrages ouverts, dettes techniques et interdits](#partie-v--arbitrages-ouverts-dettes-techniques-et-interdits)
  - [5.1 Arbitrages humains encore ouverts](#51-arbitrages-humains-encore-ouverts)
  - [5.2 Dettes techniques et preuves à revérifier](#52-dettes-techniques-et-preuves-à-revérifier)
  - [5.3 HISTORIQUE à ne pas réappliquer sans nouvel arbitrage](#53-historique-à-ne-pas-réappliquer-sans-nouvel-arbitrage)
  - [5.4 Règles de mise à jour du GDD unique](#54-règles-de-mise-à-jour-du-gdd-unique)
  - [5.5 Critère de fin](#55-critère-de-fin)
  - [5.6 Traçabilité des sources consolidées](#56-traçabilité-des-sources-consolidées)

## 1. Rôle du document unique et priorité des sources

Ce document est l’unique référence de conception et de travail pour LeFléauDuSangNoir. Il contient le prologue, les six missions, les dialogues, les plans, les PNJ, les ennemis, les boss, les statistiques, les capacités, les menus, les contrôles, la sauvegarde, l’audio, la direction artistique, le pipeline DA, l’état d’implémentation, les commandes de test, les critères de fin et les arbitrages ouverts.

Pour une nouvelle conversation, lire intégralement ce fichier sur la branche `main`. Pour une tâche suivante, relire la partie 1, la mission concernée et les sections de production et de test correspondantes. Aucun autre document de design n’est nécessaire.

Les fichiers `docs/bible-canonique.md`, `docs/audit-synchronisation.md`, `docs/projet-gallia.md`, `docs/DA-PIPELINE.md`, les anciens README et les anciens rapports sont des archives de traçabilité. Ne pas les utiliser pour trancher une règle courante. Ne pas les supprimer dans ce chantier.

Le code, les assets, `docs/da-manifest.json`, `SHA256SUMS.txt` et les rapports de test restent des sources techniques à inspecter pour connaître l’implémentation réelle et exécuter les vérifications. Ils ne définissent pas le canon et ne prouvent pas qu’un choix est validé artistiquement ou par playtest.

La demande explicite la plus récente de Ryan prime sur tout texte plus ancien. Toute nouvelle décision doit être intégrée dans ce GDD dans le même chantier. Ne pas modifier le canon, un dialogue, une frame validée, une palette, un asset gelé, l’audio ou l’équilibrage sans arbitrage explicite de Ryan.

### 1.1 Statuts utilisés dans tout le document

- VALIDÉ PAR RYAN : choix explicitement arbitré. Cela ne valide ni le rendu navigateur, ni le mix, ni la durée, ni le ressenti.
- CANON OU CIBLE : intention de conception à préserver ou à produire. Cela ne prouve pas son implémentation.
- IMPLÉMENTÉ : présent dans le code ou les assets inspectés. Cela ne prouve ni le rendu réel ni l’équilibrage.
- PROVISOIRE : choix de travail réversible, en attente d’arbitrage, de test ou de validation.
- HISTORIQUE : ancienne candidate, ancien arbitrage ou ancien état à ne pas réappliquer au build courant.
- NON VALIDÉ : rendu, écoute, performance, durée ou ressenti encore à vérifier.

### 1.2 Arbitrages courants qui priment sur toutes les annexes

| Sujet | Règle courante à suivre |
| --- | --- |
| Document de travail | Ce GDD est la seule référence de design. Les autres documents sont des archives. Inspecter toujours les fichiers techniques réellement concernés avant une modification. |
| Stack | Conserver Three.js dans Vibe Work comme version jouable de référence. Le port du prologue et de M1 vers Unreal Engine 5.9 avec Vibe Code est annoncé. C++ ou Blueprint et Blank ou First Person restent à arbitrer. Ne pas réécrire Three.js pendant ce port. Blender reste mis de côté. |
| Cible | PC avec mode tactile navigateur en complément pour le prototype. Le cap final est un vrai jeu d’horreur PC et console d’au moins trois heures. La console précise n’est pas choisie. Xbox est mis de côté pour le prototype. |
| Identité du joueur | Le joueur incarne le Porteur du Fléau depuis le début. Sir Lucian est distinct et devient le boss final. Ne jamais écrire « vous êtes Sir Lucian ». |
| Point d’entrée | Utiliser `LeFleauDuSangNoir.html` pour la campagne unifiée. Ne pas recréer `LeFleauDuSangNoir-Mission1-30min.html`. Les pages M3 et M4 sont des greybox séparées, pas la campagne complète. |
| Retour après le boss M1 | Revenir à pied par l’arène, le moulin intérieur, l’extérieur, le chemin et le village jusqu’au puits. Aucune téléportation directe au puits. |
| Transition M1 vers M2 | Après le rite, un fondu au noir enchaîne directement sur M2 avec les PV et les fioles courants, sans retour au menu. Conserver les murmurs et la réflexion finale et revérifier leur intégration effective dans le runtime avant de modifier cette transition. |
| Entrée du monastère | Aucune clef de cire n’est requise dans la campagne courante. Les anciennes données `waxKey` servent seulement à migrer les sauvegardes. Ne pas réintroduire le ramassage d’une clef dans la chapelle. |
| Ancienne sortie M1 | Ne pas réintroduire `exit`, `#exit-path`, `exit-finish` ou l’ancien tutoriel trou et flammes sans nouvel arbitrage. |
| Moulin M1 | Conserver la poursuite scriptée sans ennemi ajouté, `mill-hide`, la note facultative `#mill-puzzle-note` et `#house1-hide`. Une erreur déclenche la poursuite canonique dans la campagne courante. |
| Boss M1 | `embrace` et `groundSlam` coexistent. Ne pas remplacer silencieusement l’une par l’autre. La planche R6 à cinq frames est validée et intégrée, mais son rendu en jeu reste non validé. |
| Apprentissage du dash | Le canon prévoit un court espace sûr. Ne pas recréer automatiquement l’ancien tutoriel M1 trou et flammes. Inspecter le code pour savoir comment le dash est réellement enseigné avant de modifier la transition. |
| Reliques | Les reliques récupérées restent dans l’inventaire réel malgré leurs dépôts visuels. La présentation physique et une éventuelle convocation dans M6 ne sont pas implémentées. Ne pas inventer de mécanisme. |
| Sauvegarde | M1 utilise des checkpoints de session sans sauvegarde persistante. `Continuer` ne charge qu’une sauvegarde locale M2 valide. Les greybox M3 et M4 utilisent leurs propres sauvegardes slice 3 v2. Ne pas inventer de sauvegarde persistante M1. |
| PNJ tuables | Les cinq PNJ secondaires de M1 ont 45 PV et peuvent être tués, sans kill obligatoire. Ne pas généraliser à Rovan, Lucian ou Elianor. Elianor est essentielle et non tuable. Lucian doit être épargné. |
| Rôdeurs M1 | Trois rencontres principales sur `millPath`, deux sur `millExterior`, aucun dans la rue ou les maisons, puis deux invocations uniques en phase 2 du boss. Les cinq rencontres principales ont 45 PV. Leur design global reste non validé. |
| Elianor M2 | Elle reste vivante, non combattante et non tuable. Ses deux choix sont visibles, répétables et annulables dans les deux ordres. |
| Interface M1 | Ne pas rétablir l’ancienne jauge de vie ou le texte numérique hors F3. Le Sang Noir sur l’épée reste `#000000`, avec 21 paliers de la pointe vers le manche. Les interfaces décrites comme cibles dans la partie II ne sont pas toutes implémentées. |
| Surfaces marchables | Aucun pixel `#000000` dans les rasters des surfaces marchables de M1, M2 et des futures missions. Cette règle ne s’étend pas aux props, ombres et au Sang Noir. Le rendu éclairé reste à vérifier dans un vrai navigateur. |
| Textes absents M2 | Ne pas inventer les textes intégraux de la page du couronnement et de la lettre de la galerie est. Ces props restent non interactifs et l’ancien drapeau de lettre ne gonfle pas le compteur facultatif. |
| Aveugle M1 | Ses six frames sont validées et gelées. Ses cinq pages de dialogue sont un texte de travail en cours de réécriture par Ryan. Ne pas les présenter comme canon et ne pas les réécrire à sa place. |
| M2, M3 et M4 | Les implémentations existantes sont provisoires et réversibles. M2 est intégrée à la campagne unifiée. M3 et M4 sont des greybox PC séparées. Aucune durée, aucun rendu, aucun mix et aucun équilibrage ne sont validés. |
| M5 et M6 | Les sections correspondantes décrivent le canon et la cible. Aucune implémentation complète n’a été trouvée dans les sources inspectées. |
| Audio | Version sans voix, avec sous-titres. Les musiques et effets existants sont des versions de travail. Aucune écoute réelle ni validation du mix n’est présumée. |
| Tests | Les simulations Node, DOM, Canvas, WebGL et Web Audio ne valent ni vrai navigateur, ni rendu GPU, ni écoute réelle, ni performance, ni playtest humain. Exécuter les 19 contrôles de fin de travail consignés dans ce GDD. |

### 1.3 État global d’implémentation à relire sur le HEAD courant

| Élément | État documenté au 31 décembre 2026 | Limite principale |
| --- | --- | --- |
| Prologue | IMPLÉMENTÉ dans Three.js avec trois rasters 384 × 216, lecture automatique et fondu. | Rendu navigateur et direction artistique non validés. La cible de cinq minutes n’est pas une durée mesurée. |
| Mission 1 | IMPLÉMENTÉ dans la campagne unifiée avec village, maisons, chapelle, chemin, moulin, énigme, boss, relique, rite et récompense. | Vrai navigateur, durée, rendu, équilibrage et plusieurs validations artistiques restent ouverts. Présence effective des murmurs et de la réflexion finale à revérifier. |
| Mission 2 | IMPLÉMENTÉ avec dix zones, runtime Three.js, simulation, assets et audio procéduraux, campagne et sauvegarde locale v2. | Gravité, plateformes, placements, boss, checkpoints, assets et audio sont PROVISOIRES. M3 n’est pas débloquée par cette campagne. |
| Mission 3 | IMPLÉMENTÉ comme greybox PC séparée pour la slice 3, avec parcours logique jusqu’à l’écran de fin. | Ce n’est pas la mission complète de 45 minutes. Pas de tactile ni de validation navigateur. |
| Mission 4 | IMPLÉMENTÉ comme greybox PC séparée pour la slice 3, avec quartiers, abattoir, rite et sortie logique. | Ce n’est pas la mission complète de 50 minutes. Pas de tactile ni de validation navigateur. |
| Mission 5 | CANON OU CIBLE intégré dans ce GDD. | Aucune implémentation complète trouvée dans les sources inspectées. |
| Mission 6 | CANON OU CIBLE intégré dans ce GDD. | Aucune implémentation complète trouvée dans les sources inspectées. |
| Port Unreal | Direction annoncée pour le prologue et M1 avec Unreal Engine 5.9 et Vibe Code. | Choix techniques et template ouverts. Inspecter le projet réel avant tout portage et ne pas présumer l’existence d’un `.uproject` complet. |

Cet état est une photographie de travail, pas un HEAD figé. Relire cet état sur GitHub et dans le code avant chaque nouvelle tâche.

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
11. Les murmurs à conserver sont : « Il est venu avant la cloche. » puis « Alors il était déjà ici. ». Sur le moment, ils semblent parler du Fléau ; après le twist, ils indiquent que le Porteur était arrivé avant Lucian. La réflexion finale et le dernier reflet sont également à préserver selon les consignes courantes. Leur intégration effective dans le runtime doit être revérifiée avant toute modification de cette transition.
12. Après le rite, un fondu au noir enchaîne directement sur la mission 2 avec les PV et les fioles courants, sans retour au menu. Le relais ouvre directement le monastère.

Interdits dans le build courant : ne pas réintroduire la clef de cire, le ramassage d’une clef dans la chapelle, `#exit-path`, l’ancienne zone `exit`, l’ancien `exit-finish` ou l’ancien tutoriel de sortie trou/flammes. Les anciennes données `waxKey` servent seulement à migrer les sauvegardes et ne conditionnent plus l’accès.

Dialogue de l’Aveugle : les cinq pages de travail sont reproduites sans réécriture dans la section II.18. Leur présence effective dans le runtime doit être revérifiée. Ce texte est non validé et reste à réécrire par Ryan. Ne pas le présenter comme canon et ne pas le réécrire à sa place. La validation porte sur ses six frames, pas sur ce dialogue.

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

État technique documenté au 31 décembre 2026 : manifeste DA version 1.7.0, révision `2026-12-30-M1-FEEDBACK`, copie embarquée déclarée synchronisée. Vérifier `docs/da-manifest.json` et le bloc `DA_MANIFEST` sur le HEAD avant toute modification. Les déclarations M2 `mission-2-actors` et `mission-2-choeur-ecorche` restent bloquées pendant l’arbitrage de Ryan. Ne pas les activer ni ajouter de couleur sans accord explicite.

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

### Intégration musicale cible et régénération SFX

- Cible conseillée pour Unreal, pas implémentation prouvée : importer les WAV, créer une Sound Class musique distincte des effets, lancer les trois boucles de manière synchronisée, fondre entre exploration, combat et boss sur environ 1,5 à 2 secondes, garder les signaux d’attaque au-dessus de la musique, réduire la musique pendant les longs textes et prévoir un volume musique séparé avec vérification du mode mono.
- Le générateur musical est `generate_music.py`, avec `composition.json` pour le tempo, la progression et le motif, et `verification.json` pour les contrôles techniques. Ces musiques restent des versions de travail, pas un mix orchestral final.
- Le générateur SFX est déterministe, avec la graine `24122026`, sans horloge ni hasard non initialisé. Les 19 assets de la révision 1 conservent leur synthèse et leurs empreintes ; les trois cris sont ajoutés à la fin pour ne pas décaler leurs graines.

Depuis `assets/audio/Gallia_Valmire_SFX/`, les commandes documentées sont :

```bash
python generate_sfx.py --output-dir ./native
python generate_sfx.py --output-dir ./native --base64-dir .
```

Les WAV natifs sont destinés au portage. Ne pas les confondre avec les fichiers `.wav.base64` versionnés pour GitHub. Toute régénération doit être contrôlée par tailles, durées et SHA-256, puis écoutée séparément.

HISTORIQUE : l’ancien guide SFX compte 21 flammes logiques, dont trois sur le chandelier central de la chapelle. Ce comptage est antérieur à la suppression du chandelier central. Ne pas restaurer ce chandelier et relire le runtime avant de donner un nouveau total.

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
- Ne pas présumer que tous les éléments d’interface décrits dans la partie II sont implémentés : jauge de boss, dégâts directionnels, remappage, mode mono, journal, options de contre et de dégâts doivent être vérifiés dans le code avant d’être annoncés.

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
- Relire le HEAD distant et ce GDD, puis inspecter les fichiers techniques concernés avant toute modification. `AGENTS.md`, `README.md` et les autres documents ne sont plus des sources de design parallèles. Préserver le travail de Ryan et faire la plus petite modification cohérente.
- Ne pas modifier Unreal, les missions 3 et 4 ou un autre chantier sans demande explicite. Les missions 3 et 4 actuelles sont des greybox PC réversibles, pas les missions complètes.
- Distinguer dans chaque proposition le validé, le canon ou cible, l’implémenté, le provisoire et l’historique. Ne pas transformer une valeur de travail en canon parce qu’elle est dans le code.
- Conserver les capacités et reliques précédentes, la continuité des sauvegardes et les exceptions narratives. Ne pas rendre un PNJ protégé tuable par généralisation.
- Ne pas ajouter de kill obligatoire, de FPS, d’arme à feu, de voix, de lecture répétitive ou d’attente artificielle pour allonger une mission.
- Pour tout asset, appliquer le pipeline DA et mettre à jour le manifeste avec son statut réel. Ne jamais modifier une clé préservée pour « améliorer » le rendu.
- Exécuter les tests pertinents et les contre-tests sur la candidate exacte. Les simulations Node ne valent ni vrai navigateur, ni WebGL, ni rendu GPU, ni écoute réelle, ni mesure de performance, ni playtest humain.
- Publier depuis une candidate alignée sur le HEAD distant avec une liste explicite de chemins. Faire un commit par modification logique, puis revérifier HEAD, commit, diff, blobs et contenus réellement servis par Pages.
- Recharger le skill `amelioration-lefleau` et exécuter ses 19 contrôles à la fin de chaque travail. Consigner chaque contrôle comme `PASS`, `ÉCHEC`, `BLOQUÉ` ou `NON APPLICABLE`, avec preuve ou justification.
- Vérifier `SHA256SUMS.txt` lors des audits et ne pas le déclarer vert sans rejeu. Ne pas le resynchroniser silencieusement dans un chantier qui ne l’autorise pas.

Critère de fin d’une mission : parcours critique complet, objectifs et drapeaux cohérents, boss et relique fonctionnels, capacité suivante testable dans un espace sûr, PNJ et états continus, assets déclarés, sauvegardes et relais validés, textes au statut explicite, tests et contre-tests consignés, puis validation navigateur, visuelle, audio, performance et playtest humain séparément documentées.

# Partie I complémentaire : détails techniques M1 à préserver ou revérifier

Cette partie consolide les valeurs d’implémentation qui ne figuraient pas toutes dans la fiche M1 précédente. Elles décrivent l’état documenté des candidates et doivent être revérifiées sur le HEAD avant modification. Elles ne valent pas validation visuelle, audio ou navigateur.

## Scène de la témoin

- Utiliser la façade existante de la maison d’indice `10`, variante `2`, avec une vraie porte animée. La porte mesurée est à `(-15.829, -7.5)` et son accès à `(-13.704, -7.5)`.
- Timeline documentée : ouverture `0,75 s`, observation `1,35 s`, murmure `2,6 s`, fermeture `0,18 s`, révélation du corps `0,5 s`.
- Texte exact : « Éteins ta lumière... il verrait... ». Utiliser le claquement existant `playDoorSlam(1)`. Les sous-titres sont non modaux sur PC et tactile et leur minuteur se fige pendant la pause.
- Le corps utilise le cadavre existant de variante `1`. Il n’a ni cible, ni prompt, ni examen obligatoire. Conserver `door-shadow` et son texte. Ne pas afficher la phrase analytique sur le « il » comme sous-titre immersif.

## Marche et continuité des villageois

- La marche extérieure et intérieure suit la distance réellement parcourue, avec un cycle de `1,6 m`, un bobbing synchronisé et une respiration au repos limitée à `0,008 m`.
- À `step = 0` et pendant la pause, figer la position, la frame, le bobbing et la distance. Ne pas redessiner les frames pour ces corrections.
- Dans les maisons accessibles, les PNJ fuient directement à l’opposé du joueur à `2,35 m/s`, avec rayon `0,24 m`, collisions et continuité aux seuils.
- Conserver les trois relais avec les états `idle`, `entering`, `inside`, ainsi que `activeZone` et `worldTime`. Auditer les entrées anticipées ou tardives, courts trajets, sorties pendant le relais, réentrées, pauses, respawns, morts et absences de pop ou de doublon.

## Quatrième fuyard

- Le sprite est `arrival-villager-3`. `#door-man` est seulement le repère F3 de l’interaction, pas le nom du sprite.
- La traversée smoothstep documentée dure `0,65 s`, de `(3.678, -6.2)` à `(5.158, -6.2)`. La porte mesure `x=4.673` et la façade `x=4.708`. Le centre visible franchit la façade et termine `0,45 m` derrière elle avant le masquage.
- La porte reste ouverte pendant la traversée puis se referme une seule fois. Ne pas téléporter le PNJ et ne pas ajouter d’intérieur jouable.
- Une mort pendant la traversée annule la cachette. Après un franchissement déjà effectué, la résolution de collision replace le corps à `0,22 m` devant la façade et synchronise sa position logique.

## Rôdeurs, yeux, peau et saignement

- Le principe est validé, pas le design global. Conserver les yeux rouges et le Sang Noir strictement `#000000`, sans armure du Porteur.
- Le dernier état R5 documenté place les orbites front à `[21,8]` et `[26,8]`, les iris front à `[22,8]` et `[25,8]`, puis l’orbite de profil à `[28,7]` et l’iris de profil à `[29,7]`. Conserver `#6f1518` et `#b52a2d`, sans highlight `#f05a44` et sans œil de dos.
- Trois iris gauches reposent sur le brun de visage existant `#493833` : `rodeur-front-0`, `rodeur-front-2` et `rodeur-front-attack`, coordonnée `[22,8]`. Ce sont des avertissements documentés, pas une validation artistique.
- La peau R4 réutilise six couleurs existantes : `85 #1d2424` vers `73 #26201c`, `86 #293330` vers `75 #3a3028`, `87 #38453d` vers `77 #4e4034`, `88 #4b5848` vers `78 #58483a`, `89 #626b55` vers `56 #72635a`, puis `90 #7b8063` vers `64 #90827e`. La palette reste à 100 couleurs.
- Le saignement ajoute 45 variantes aux 15 frames de base, soit 60 rasters RLE. Pour les Rôdeurs principaux, les seuils `45/25/5/0 PV` correspondent aux stages `0/1/2/3`. Pour les invocations, `25/5/0 PV` correspondent aux stages `0/2/3`.
- Les aplats noirs du stage 3 sont très massifs et restent PROVISOIRES. Ne pas les déclarer validés.

## Feedback des coups

- L’état R4 documenté ajoute un flash de `0,16 s`, un recul visuel et cinq éclats, sans déplacement logique induit ni changement de collisions ou de dégâts.
- Les Rôdeurs et le boss utilisent le Sang Noir `#000000`. Les PNJ utilisent l’éclat neutre `#d2d0d0` déjà présent.
- Toute modification de ce feedback exige des captures avant/après dans un vrai navigateur, avec console et repères temporels. Une simulation ne satisfait pas ce contrôle.

## Surfaces audio et niveaux de pas M1

- `road-cobbles` doit jouer `stone`. `ground-mud` doit jouer `mud`. La surface jouée suit la matière visiblement affichée sous le joueur, pas seulement le nom de zone.
- Les samples `grass`, `wood` et `ash` restent chargés et supportés, mais ne sont pas attribués à des sols qui ne montrent pas ces matières. Ne pas ajouter de pas de béton sans sol béton visible. `black-puddle` est du Sang Noir, pas de l’eau.
- Les pas restent espacés de `1,45 m`, avec deux variantes alternées. Les trois cris de villageois sont non verbaux et déclenchés par l’unique entrée dans le village qui lance la fuite.
- Le gain de base documenté des samples est `0,36`, avec trims `grass 0,965`, `mud 0,724`, `stone 1`, `wood 1,04` et `ash 1,158`. Les gains finaux correspondants sont `0,3474`, `0,26064`, `0,36`, `0,3744` et `0,41688`.
- Le repli procédural est multiplié par `0,5`, soit des pics de `0,055` et `0,045`. Les gains de l’épée `0,55`, de l’impact `0,65`, les bus et les autres effets restent inchangés dans ce correctif documenté.
- Ces valeurs sont des réglages logiciels à revérifier. Leur équilibre perceptuel demande une écoute réelle sur PC et appareil tactile.

## Mère des Cendres, cadavre et relique

- Conserver les cinq frames R6 `idle`, `walk`, `ashRain`, `groundSlam` et `dead` en 64 × 80, avec bras intégrés et palette `surface+fire` de 43 couleurs.
- `walk` est choisi seulement après un déplacement réel mesuré. `ashRain` sert à `rain`, `sweep` et `fireline`. `groundSlam` conserve sa pose de windup et d’impact. Les mains 3D restent logiques mais masquées et le cœur suit une ancre par frame.
- Limites sources conservées : doigts d’`ashRain` au bord haut, griffes du pied gauche de `groundSlam` au bord gauche et trois petites composantes isolées de un à deux pixels dans `ashRain`. Ne pas inventer de pixels manquants.
- Le cadavre utilise la frame `dead` horizontale persistante à `y=0.08`, avec l’ordre Euler `YXZ`, sans double rotation et avec le halo thoracique masqué. `deadOpaqueBounds` documenté : `[2,38,61,77]`.
- `#heart-relic` est une cible séparée `digitizedRelic` de 17 × 27 pixels, 222 pixels opaques et sept couleurs existantes. Ancrage absolu `[34,31]`, ancrage crop `[8,10]`, SHA pixels documenté `d9433702e52704a2431fd8e9ae4d083b6fb46e5b9fb69e8b2284ff1f3d6826af`.
- `groundSlam` documenté utilise deux mains et deux télégraphes au sol, 25 dégâts même pendant un saut, une annonce actuelle de `1,1 s`, un rayon de `0,88 m` et une pose de `0,22 s`. Il coexiste avec `embrace` dans la campagne courante.

# Partie II : conception canonique intégrale du jeu

Cette partie reprend les 21 sections de la bible source pour conserver le prologue, les six missions, les crédits, les dialogues, les plans, le bestiaire, les boss, les statistiques, les vertical slices, l’interface, l’audio, les assets et les critères de fin dans le document unique.

Les renvois numériques du texte source correspondent aux sections II.1 à II.21. Sauf indication contraire, cette partie décrit du CANON OU CIBLE et des valeurs de travail, pas une preuve d’implémentation. Les encarts datés qui décrivent une ancienne candidate sont HISTORIQUE. La table de la section 1.2 et les états des parties I et III priment en cas de contradiction.

Les dialogues sources sont conservés sans réécriture. Leur présence dans le runtime doit être vérifiée dans le code. Le dialogue de l’Aveugle reste à réécrire par Ryan et les textes intégraux absents de M2 ne sont pas inventés.

## II.1. Verrou narratif du twist

- Le prologue parle de Sir Lucian à la troisième personne, puis enchaîne sur une vue à la première personne. Le joueur suppose qu’il incarne le chevalier, sans que le jeu le confirme.
- L’interface ne donne jamais le nom de Sir Lucian au personnage jouable.
- Les habitants l’appellent « chevalier », « étranger » ou « toi », jamais Lucian dans cette mission.
- Le Porteur reste peu loquace. Ses rares répliques ne revendiquent aucune identité.
- Les réactions étranges des PNJ ont d’abord une explication rassurante : peur de la maladie, hostilité, superstition. Après le twist, elles prennent leur vrai sens : ils reconnaissent le Porteur.

## II.2. Boucle de progression, combat et level design


> STATUT COURANT : les reliques restent dans l’inventaire réel malgré les dépôts visuels. Seule leur présentation physique ou une éventuelle convocation dans M6 reste ouverte. Ne pas déduire un mécanisme des anciennes versions.

### Structure générale

- Le jeu contient six missions, hors prologue. Les missions 1 à 5 se terminent par un boss gardien d’une relique. La mission 6 oppose le joueur à Sir Lucian.
- Dans chacune des cinq premières missions, le joueur explore une région, traque le gardien d’une relique et le vainc. Sa défaite libère une relique rituelle portée dans son corps.
- Dans ces missions, le joueur utilise la relique pour accomplir une étape du rituel et débloque une capacité. Les boss suivants sont plus rapides, plus résistants et exigent les capacités précédentes.
- Lecture apparente : les reliques permettent d’accomplir un rituel de purification qui doit éradiquer le Fléau du Sang Noir.
- Vérité : le rituel rend sa puissance et sa mémoire au Porteur. Cette inversion n’est révélée clairement que dans la dernière mission.
- Origine des boss et des reliques : Lucian avait dispersé les cinq reliques dans cinq gardiens pour sceller le Porteur. Le Sang Noir a depuis corrompu ces gardiens. Les tuer et récupérer leurs reliques défait donc progressivement l’ancien sceau, sans que le joueur comprenne cette réalité au départ.

> Point à trancher : continuité des reliques (audit P1). Les missions 1 à 5 décrivent un dépôt physique des reliques sur des puits, reliquaires ou autels, tandis que la mission 6 semble les transporter jusqu’aux cinq reliquaires du sanctuaire. Le texte source ne précise pas si elles sont conservées, récupérées ou convoquées à distance. Aucune règle d’inventaire n’est déduite sans arbitrage.

> STATUT COURANT : ce point est désormais arbitré. Les reliques restent dans l’inventaire réel malgré les dépôts visuels. Seule leur présentation physique ou une éventuelle convocation dans M6 reste ouverte.

### État initial et améliorations

- Départ : déplacement lent, épée basique, attaques lentes, peu de points de vie, soins limités et aucune capacité spéciale.
- Mission 1 : Pas de cendre, un dash, et une première augmentation des points de vie.
- Mission 2 : course et double saut.
- Mission 3 : contre parfait. Le joueur dévie une attaque ennemie au bon moment, étourdit l’adversaire et ouvre une contre-attaque.
- Mission 4 : Combo de Sang, un enchaînement rapide de trois coups, et une augmentation de la vitesse d’attaque.
- Mission 5 : Frappe du Fléau, une attaque chargée qui brise les gardes, et une nouvelle augmentation des points de vie.
- Mission 6 : Forme du Porteur, débloquée pendant le combat contre Lucian. Elle augmente la vitesse et les dégâts tout en renforçant les capacités déjà acquises.

### Direction des combats

- Le jeu n’est pas un FPS et ne repose sur aucune arme à feu ou logique de tir. La référence à Doom: The Dark Ages concerne uniquement le rythme, l’agressivité et la lecture des combats.
- Les combats sont rapprochés et deviennent de plus en plus rapides. Les monstres attaquent en groupe, enchaînent les feintes et obligent le joueur à rester mobile.
- Chaque attaque importante possède un double signal visuel et sonore. Le joueur peut l’esquiver avec le dash, la course ou le double saut, ou la contrer lorsque sa capacité est débloquée.
- Un contre réussi étourdit l’ennemi et crée une fenêtre de contre-attaque. Les boss suivants combinent attaques à esquiver, attaques à contrer et phases où il faut attaquer rapidement.

### Sas de test et prise en main des récompenses

Les missions 1 à 5 donnent chacune accès à un court espace sûr pour comprendre la récompense avant un combat difficile. La forme finale est exceptionnellement testée directement pendant le boss :

- Mission 1 : sur le chemin de sortie, après le rite du puits, un trou de 5 mètres et une ligne de flammes apprennent le dash sans ennemi.

> STATUT COURANT : ancien tutoriel à ne pas réappliquer automatiquement au build courant. Un court espace sûr reste requis, mais sa forme réelle dans la campagne courante doit être inspectée et arbitrée.
- Mission 2 : la galerie de sortie impose une course courte puis un double saut vers une plateforme large ; une chute ramène au checkpoint sans perte de progression.
- Mission 3 : une Sentinelle isolée attend sur la sortie. Sa première attaque lente porte le signal blanc et sert de tutoriel au contre.
- Mission 4 : trois pantins de sang sur les toits permettent de répéter le Combo de Sang avant le départ vers le palais.
- Mission 5 : une porte blindée sur le chemin du trône ne peut être ouverte qu’avec la Frappe du Fléau ; deux gardes optionnels permettent ensuite de tester la charge en combat.
- Mission 6 : la Forme du Porteur est acquise pendant le boss et s’utilise immédiatement dans sa seconde phase.

### Ouverture progressive des maps

- Mission 1 : map très linéaire, pensée pour apprendre les bases.
- Mission 2 : parcours encore guidé, mais avec davantage de verticalité et de chemins secondaires.
- Mission 3 : première véritable map ouverte, avec plusieurs approches du boss.
- Mission 4 : grande ville ouverte composée de quartiers, de raccourcis et de zones secondaires.
- Mission 5 : vaste palais ouvert avec exploration verticale et plusieurs ailes.
- Mission 6 : approche ouverte du sanctuaire, puis arène de boss plus resserrée pour préserver la lisibilité du combat contre Lucian.

## II.3. Prologue de LeFléauDuSangNoir


> STATUT COURANT : le prologue Three.js est implémenté avec trois tableaux digitisés et une lecture automatique. Sa présentation réelle et sa durée restent non validées. Voir la partie I, section 10.

### Direction artistique

- Dessins à l’encre noire progressivement animés dans un traitement pixel art 16 bits : pixels visibles, palette limitée et dithering. Dans la version R2 du jeu, l’animation se limite à un recadrage lent, des braises et au fondu de transition. Aucun réseau de lignes noires arbitraires, grain de pellicule ou tracking n’est ajouté. Le Sang Noir reste strictement noir. Toute future déformation doit rester cohérente avec le dessin et être validée visuellement.
- Textes affichés à l’écran, sans voix off. Une musique grave et minimale accompagne les faits, sans narration parlée et sans utiliser la deuxième personne dans les textes.
- Lecture cinématique automatique : les images et les trois textes s’enchaînent seuls, sans chapitre visible, compteur, boutons, clic ou touche d’avancement. Échap peut uniquement ouvrir la pause. Les premier et troisième textes restent inchangés ; le deuxième intègre l’arbitrage de Ryan sur l’origine publique du Fléau.
- Transitions brutales plutôt que fondus lents.
- Ne pas terminer sur une présentation explicite des yeux rouges du Porteur : cela ferait comprendre trop tôt qu’un second personnage existe. Cette image pourra revenir plus tard comme indice.

### Textes à l’écran, sans voix off

« Le royaume de Gallia est au bord de l’effondrement, frappé par un fléau mystérieux nommé le Fléau du Sang Noir. Ce mal corrompt le sang des habitants et les condamne à une lente agonie, plongeant le royaume dans la famine et le désespoir. »

À l’écran : des villages en ruines. Les habitants s’effondrent un à un. Sous leur peau, leurs veines deviennent noires.

« Personne ne sait réellement d’où vient le Fléau. Il a d’abord attaqué et contaminé les récoltes, puis il est devenu une maladie qui s’est répandue parmi les habitants. »

> Portée de cette formulation : elle décrit la connaissance publique et incomplète au début du jeu, pas une vérité omnisciente. Elle ne révèle pas le twist et ne supprime pas la vérité cachée du Porteur, de Lucian et du roi, révélée plus tard dans la bible.

> NOTE DE CONSOLIDATION : dans ce paragraphe source, « la bible » désigne la partie II de ce GDD, pas un fichier externe.

À l’écran : le deuxième tableau digitisé du village, animé seulement par un lent recadrage et des braises. Aucun réseau de lignes noires n’est ajouté.

« Dans un dernier acte de foi, le roi de Gallia a envoyé son chevalier le plus loyal, Sir Lucian, pour enquêter sur ce mal et en éradiquer la source. Mais même la lumière vacille face à l’obscurité qui s’étend. »

À l’écran : le sceau royal, puis un chevalier vu de dos dans une armure aux couleurs de Gallia. Aucun nom n’apparaît à l’image. Cut sec sur le noir, puis sur la première personne dans la mission 1.

### Éléments retirés

- « Bienvenue dans les ténèbres. »
- « Ils pensaient que leur lumière suffirait à me repousser. »
- « Ils m’ont trahi, ils m’ont abandonné. »
- « Je suis l’ombre qui s’étend. »
- Toute phrase à la première personne attribuée au Porteur dans le prologue.
- Dans la version R2 du jeu, les réseaux de lignes noires arbitraires, le grain et le tracking ajoutés pendant la cinématique.
- Les paragraphes dupliqués de la version précédente.

## II.4. Mission 1 : Les Cendres de Valmire


> STATUT COURANT : suivre les parties I et I complémentaire pour le retour à pied, la transition directe vers M2, l’absence de clef, `mill-hide`, la poursuite, `embrace`, `groundSlam`, les murmurs et l’apprentissage du dash. Les encarts de candidates dans cette mission sont historiques lorsqu’ils contredisent ces règles.

### Fiche de mission

- Durée cible : 30 minutes.
- Place : premier niveau jouable, acte I.
- Lieu : Valmire, un village en bordure de forêt, construit autour d’une chapelle, d’un puits et d’un moulin. La mission se déroule de nuit, juste après une attaque d’habitants transformés en monstres par le Fléau : les survivants se terrent parmi les cadavres, les incendies et les maisons délabrées et sales.
- Objectif apparent : enquêter sur l’attaque de Valmire, comprendre ce qui est arrivé aux habitants et trouver un moyen de survivre au village. L’exploration conduit progressivement au moulin, à la créature et au puits.
- Objectif de progression : récupérer le Cœur de cendre et débloquer le dash.
- Fonction narrative réelle : installer le malaise, semer des indices sur la véritable identité du joueur et accomplir secrètement la première étape du rituel du Porteur.
- Gameplay proposé : exploration, observation, énigme environnementale pour affaiblir le boss, combat de boss et récupération de la relique.
- Level design : map très linéaire. Le village, la chapelle et le moulin forment un parcours unique avec peu de chemins secondaires.
- Combat initial : déplacements et attaques lents, épée basique et peu de vie. Les attaques de la Mère des Cendres sont lentes et très annoncées. Le dash n’est débloqué qu’après le boss.
- Boss : la Mère des Cendres, une créature formée de veines noires et de tissus calcinés, avec un Cœur de cendre visible dans sa cage thoracique.
- Villageois secondaire optionnel : un vieux villageois anonyme, blessé et aveuglé pendant l’attaque. Il porte un bandana de fortune sombre, sale et vieux. Son sang humain est rouge parce qu’il n’est pas infecté ; le Sang Noir du fléau reste strictement noir. Sa conversation facultative donne uniquement son témoignage, jamais une mission, une clef ou une solution d’énigme.

### Séquence 1 : Arrivée dans Valmire, 3 minutes

La cinématique du prologue laisse place à la première personne devant les palissades du village. Aucune carte de nom n’apparaît. L’objectif affiché est simplement :

> Entrer dans Valmire.

Des incendies brillent entre les maisons. Une cloche sonne au loin, alors que sa corde est immobile.

Une porte s’ouvre légèrement. Une femme observe le joueur, puis murmure :

> Éteins ta lumière... il verrait...

Elle referme brutalement la porte. Le « il » peut désigner une créature, le fléau ou le joueur. Sur le seuil git un corps dont les veines sont noires. Le joueur suppose naturellement qu’il s’agit d’une victime du fléau.

### Séquence 2 : Les portes closes, 6 minutes

Le joueur traverse trois maisons. Les villageois se terrent et fuient lorsqu’il approche, même lorsqu’il ne porte aucune arme visible.

Derrière une porte, un homme lui parle :

> Nous attendions le chevalier du roi.

Le joueur peut y voir de l’espoir, de la peur ou une simple inquiétude. La phrase ne confirme ni l’identité du chevalier attendu ni celle du joueur. Après le twist, elle peut évoquer rétrospectivement des villageois qui attendaient Lucian alors que le Porteur était déjà présent, sans lever l’ambiguïté pendant la mission 1.

Dans une autre maison, une flaque de sang noir suit une pente ascendante pour toucher la botte du joueur. Lorsque celui-ci recule, le sang se retire. Une lampe grésille au même moment, offrant une explication immédiate et rassurante.

### Séquence 3 : Place de la chapelle, 5 minutes

Après être entré dans le village, le joueur reçoit un objectif d’exploration :

> Enquêter sur Valmire.

Devant la chapelle, un vieux villageois anonyme est assis près d’une cloche brisée. Blessé et aveuglé pendant l’attaque, il ne fuit pas. Le joueur peut lui parler pour entendre son témoignage, mais cette conversation est entièrement optionnelle et ne conditionne ni la progression, ni un checkpoint, ni la sortie du village.

Dialogue en cours de réécriture par Ryan. Il doit seulement rapporter ce que ce villageois a vécu ou entendu pendant l’attaque. Il ne donne ni mission, ni clef, ni solution d’énigme.

Son bandana est un tissu sombre, sale et vieux, avec des traces de son sang humain rouge. Cette couleur ne change pas la règle du Sang Noir, qui reste strictement noir.

Les indices principaux viennent de l’exploration : portes, cadavres, cloche brisée, fresque, registre et traces dans le village. Ce témoin ne constitue pas un indice principal sur l’identité du joueur.

### Séquence 4 : Chapelle et puits, 5 minutes

Dans la chapelle, une fresque très abîmée montre deux personnages :

- l’un porte une auréole brisée ;
- l’autre possède une tache noire à la place du visage.

Une inscription partiellement effacée subsiste :

> L’un porte la lumière. L’autre porte le fléau.

Le joueur pense à un héros opposé à un monstre. Après le twist, il comprendra qu’il s’agit de Lucian et du Porteur, deux êtres distincts.

Le registre paroissial donne à la fois la solution des vannes et la première formule du rituel :

> L’œil voit. La main retient. Le cœur saigne. Que le sang ouvre la voie.

Les trois premières phrases indiquent l’ordre des vannes. La dernière est la formule à prononcer au puits après avoir récupéré le Cœur de cendre.

Près du puits, le reflet du joueur dans l’eau sombre semble avoir les yeux rouges pendant une fraction de seconde. Le joueur peut l’attribuer au reflet de la lanterne.

### Séquence 5 : Moulin et boss de la Mère des Cendres, 9 minutes

Trois vannes portent les symboles de l’œil, de la main et du cœur. Il faut les actionner dans l’ordre :

1. L’œil.
2. La main.
3. Le cœur.

> Arbitrages d’implémentation des 23 et 24 décembre 2026, propres à la candidate Pages : les acquis de `9a93ee0` et `4268e1e` sont conservés. `#mill-hide` est remplacé par `#mill-puzzle-note` facultative, qui donne œil, main, cœur et la réinitialisation ; une erreur réinitialise sans poursuite ni dégât et `#house1-hide` reste. Les vannes sont texturées avec les palettes existantes. Les anciens `exit-path` et `exit-finish` ne sont plus créés dans cette candidate. Ces exceptions ne réécrivent pas silencieusement le canon de poursuite/cachette ci-dessous.

> HISTORIQUE : ne pas réappliquer la suppression de `mill-hide` ou de la poursuite. Règle courante : conserver `mill-hide`, la note facultative `#mill-puzzle-note`, `#house1-hide` et la poursuite scriptée sans ennemi ajouté.
Une erreur libère un flux de sang noir et déclenche une poursuite. Le joueur doit éteindre sa lanterne et se cacher sous le plancher du moulin avant de pouvoir réessayer. S’il reste bloqué, il peut revenir lire le registre de la chapelle ; aucun villageois ne donne la solution à sa place.

Le bon enchaînement coupe l’arrivée de Sang Noir dans le moulin et expose le Cœur de cendre de la Mère des Cendres. Le boss peut alors être blessé. Sans dash ni contre, le joueur doit utiliser ses déplacements lents, le décor et les temps de récupération très annoncés du boss pour attaquer le cœur exposé.

À sa mort, la créature libère le Cœur de cendre. Le joueur le récupère et retourne au puits. Il y dépose la relique et prononce :

> Que le sang ouvre la voie.

Les flammes noires reculent et le puits se calme. Le joueur croit avoir accompli un rite de purification. En réalité, il vient d’accomplir la première étape du rituel du Porteur.

> Capacité débloquée : Pas de cendre. Une courte ruée dans la direction du mouvement, utilisable pour esquiver ou franchir un obstacle. Les points de vie maximum augmentent également.

> Fin de rite dans la candidate `37511de4` : après la récompense, fondu de 2,4 s, maintien noir de 0,8 s et retour au menu. Ce retour est un choix d’implémentation, pas une validation narrative. La zone `exit`, `exit-path`/`exit-finish` et l’ancien tutoriel de sortie sont supprimés dans cette candidate ; le canon ci-dessous demeure inchangé.

> STATUT COURANT : ne pas rétablir ce retour au menu. Après le rite, un fondu au noir enchaîne directement sur M2 avec les PV et les fioles courants, sans retour au menu.

Sur le chemin de sortie, un trou de 5 mètres puis une ligne de flammes apprennent le dash sans ennemi. Une chute ou un contact avec le feu ramène simplement au début de ce court passage.

> HISTORIQUE POUR LE BUILD COURANT : ne pas recréer automatiquement ce tutoriel. Le canon prévoit un court espace sûr, mais son enseignement réel dans la campagne courante reste à inspecter et à arbitrer.

Les villageois ne craignent plus immédiatement la créature, mais ils continuent à éviter le joueur.

### Séquence 6 : Départ du village, 2 minutes

Une clef de cire portant le symbole d’un monastère doit être découverte pendant l’enquête du village. Son emplacement précis reste à arbitrer. Elle n’est plus remise par le villageois aveugle et aucun dialogue ne donne la direction à suivre à sa place.

> STATUT COURANT : cette clef est historique. Aucune clef n’est requise et ne pas réintroduire son ramassage dans la campagne courante.

Pendant que le joueur s’éloigne, deux villageois murmurent derrière lui :

> Villageois 1 : Il est venu avant la cloche.
>
> Villageois 2 : Alors il était déjà ici.

Sur le moment, le joueur pense que le fléau est arrivé avant les secours. Après le twist, il comprendra que le Porteur est arrivé avant Lucian.

Dernière image : dans une flaque, le reflet du joueur semble brièvement porter des yeux rouges. Cut sec.

> Nouvel objectif : Rejoindre le Monastère des Veines et traquer la créature qui détient la deuxième relique.

## II.5. Lecture des indices avant et après le twist


> STATUT COURANT : cette table décrit la lecture canonique des indices. Vérifier leur intégration réelle dans le code avant de les déclarer implémentés.


| Indice                                  | Lecture immédiate probable                                               | Vérité après le twist                              |
| --------------------------------------- | ------------------------------------------------------------------------ | -------------------------------------------------- |
| Les villageois fuient le joueur         | Ils ont peur de la maladie ou des étrangers                              | Ils reconnaissent le Porteur                       |
| Le sang noir touche la botte du joueur  | Le fléau est une magie instable                                          | Le sang réagit à sa source                         |
| La fresque montre deux figures          | Un héros contre un monstre                                               | Lucian et le Porteur sont bien deux personnes      |
| « Il était déjà ici »                   | Le fléau est arrivé avant les secours                                    | Le Porteur a précédé Lucian à Valmire              |
| Le premier rite semble purifier Valmire | Le joueur croit contribuer à éradiquer le fléau                          | La relique et la formule renforcent le Porteur     |
| Les deux versions du rite au monastère  | La version « couronnement » semble corrompue                             | C’est la version originale du rituel du Porteur    |
| Les fresques des Ruines Anciennes       | Elles racontent l’histoire du monstre traqué                             | Elles racontent le passé du joueur                 |
| Rovan dit « Tu marches comme lui »      | Le joueur pense que Rovan parle du Boucher                               | Rovan parle du Porteur, donc du joueur             |
| La dernière note du roi                 | Le joueur pense que Lucian devra affronter une créature distincte de lui | Elle désigne le Porteur, donc le joueur            |


## II.6. Mission 2 : Le Monastère des Veines


> STATUT COURANT : l’entrée se fait directement par le relais de campagne, sans clef de cire. Le runtime M2 et ses choix provisoires sont détaillés dans la partie III.1.

### Fiche de mission

- Durée cible : 40 minutes.
- Level design : parcours guidé avec cloître, tours, catacombes et chemins secondaires verticaux.
- Boss : le Chœur Écorché, une masse de moines fusionnés et de métal de cloche.
- Relique : le Poumon de cire, logé dans la poitrine du boss.
- Étape du rituel : le Souffle.
- Formule : « Que le souffle franchisse les murs. »
- Récompense : course et double saut.

### Déroulé narratif et gameplay

La clef de cire découverte à Valmire ouvre les portes du monastère. Les cloches sonnent sans corde et les moines ont fusionné avec les murs. Le joueur utilise son nouveau dash pour franchir une passerelle effondrée et atteindre le cloître.

> STATUT COURANT pour la clef uniquement : le relais de campagne ouvre directement le monastère, sans clef. Ne pas réintroduire la clef de cire.

Dans le scriptorium, il rencontre Sœur Elianor, la dernière archiviste survivante. Elle est terrorisée, mais accepte de guider le joueur en espérant que la relique du rituel la protégera.

> Sœur Elianor : Ne sonne pas les cloches. Elles répondent à ce qui est caché dans ta poitrine.
>
> Sœur Elianor : Les frères ont écrit deux versions du rite. L’une doit sauver Gallia. L’autre a été grattée jusqu’au sang.

Le joueur explore les archives et découvre la version royale du rituel de purification, puis une version originale où le mot « purification » a été remplacé par « couronnement ». Il suppose que la seconde version est une corruption inventée par le fléau.

Le parcours continue dans les catacombes et les tours. Les ennemis sont plus rapides qu’à Valmire. Leurs attaques sont annoncées par un souffle ou un tintement, ce qui apprend au joueur à esquiver avec le dash. Le double saut n’est pas encore disponible : les passages verticaux sont contournés par des escaliers et des passerelles.

Dans le grand clocher, le Chœur Écorché attaque avec des vagues sonores et des projections de métal. Chaque attaque est précédée d’une inspiration profonde et d’une note de cloche. Le joueur esquive les vagues, brise les résonateurs accrochés aux murs et frappe le Poumon de cire lorsque la créature s’effondre.

À sa mort, le joueur récupère le Poumon de cire et le place dans le reliquaire de la chapelle. Il prononce :

> Que le souffle franchisse les murs.

Les cloisons s’ouvrent et un courant d’air traverse le monastère. Le joueur croit avoir libéré les voies du rituel.

> Capacités débloquées : course et double saut. Le déplacement de base devient plus rapide et une seconde impulsion permet d’atteindre les hauteurs.

La galerie de sortie sert de tutoriel : une course courte précède un double saut vers une plateforme large. Une chute ramène au checkpoint sans faire perdre la récompense.

Avant de partir, Elianor touche la main du joueur et découvre une veine noire sous sa peau.

> Sœur Elianor : Les frères ne craignaient pas ce que le rite détruirait. Ils craignaient ce qu’il réveillerait.

Le joueur pense qu’elle parle de la créature. Nouvel objectif : atteindre les Ruines Anciennes.

## II.7. Mission 3 : Les Ruines Anciennes


> STATUT COURANT : cette mission décrit la cible canonique. La greybox PC séparée et ses limites sont détaillées dans la partie III.2.

### Fiche de mission

- Durée cible : 45 minutes.
- Level design : première véritable map ouverte, avec trois approches et de nombreuses hauteurs accessibles grâce à la course et au double saut.
- Boss : le Gardien aux Deux Visages.
- Relique : l’Œil de basalte.
- Étape du rituel : le Regard.
- Formule : « Que le regard brise la chaîne. »
- Récompense : contre parfait.

### Déroulé narratif et gameplay

Les ruines forment une vaste zone ouverte. Le joueur peut explorer dans l’ordre de son choix une galerie inondée, une archive effondrée et une chaussée extérieure. Chaque approche désactive une partie des défenses du sanctuaire central et révèle un fragment de l’histoire de Gallia.

Les fresques montrent un ancien champion royal agenouillé devant le roi. Un second chevalier se tient derrière le trône. Le champion porte ensuite une couronne de sang noir, tandis que le second chevalier tente de l’en empêcher. Le visage du champion a été gratté.

Une inscription accompagne les images :

> Le Porteur ne purifie pas. Il se souvient.

Le joueur pense qu’il s’agit d’un avertissement concernant le Gardien. En réalité, les fresques racontent sa propre histoire : il était le champion du roi, trahi lors d’une ancienne guerre. Lucian l’a ensuite vaincu et son emprisonnement a effacé sa mémoire.

Des flashs brefs montrent des soldats abandonnés, une porte qui se ferme et une main gantée qui brise une épée. Le joueur les interprète comme des visions envoyées par le fléau.

Le Gardien aux Deux Visages garde l’Œil de basalte dans le sanctuaire central. Son premier visage annonce les attaques lentes par une lueur rouge. Son second visage annonce les balayages rapides par un cliquetis métallique. Le joueur utilise la course, le dash et le double saut pour éviter les attaques et briser les chaînes qui protègent le boss.

À sa mort, le joueur récupère l’Œil de basalte et le place sur l’autel. Il prononce :

> Que le regard brise la chaîne.

Les chaînes du sanctuaire se brisent. Le joueur croit avoir libéré les ruines de leur gardien.

> Capacité débloquée : contre parfait. Le joueur dévie une attaque au bon moment, étourdit l’adversaire et ouvre une contre-attaque immédiate.

Sur la sortie, une Sentinelle isolée attend derrière une barrière. Sa première attaque lente porte le signal blanc et sert uniquement à apprendre la fenêtre de contre ; tant que le tutoriel n’est pas réussi, ses coups ne peuvent pas faire descendre la vie sous 1 point. Une inscription plus ancienne est ensuite découverte : « Ce que le Porteur récupère, Gallia le perd. » Nouvel objectif : traverser la Cité-Noire.

## II.8. Mission 4 : La Cité-Noire


> STATUT COURANT : cette mission décrit la cible canonique. La greybox PC séparée et ses limites sont détaillées dans la partie III.3.

### Fiche de mission

- Durée cible : 50 minutes.
- Level design : grande ville ouverte avec quatre quartiers principaux, des ruelles secondaires, des toits et des raccourcis.
- Boss : le Boucher de la Cité-Noire.
- Relique : le Nœud de chair.
- Étape du rituel : la Chair.
- Formule : « Que la chair se souvienne. »
- Récompense : Combo de Sang et augmentation de la vitesse d’attaque.

### Déroulé narratif et gameplay

La Cité-Noire est soumise à un couvre-feu. Des patrouilles royales occupent les places et des affiches représentent une silhouette sombre sous le mot « PORTEUR ». Le joueur suppose que le dessin représente le Boucher, pas lui.

Le joueur doit atteindre l’abattoir central. Il peut le faire en explorant librement quatre quartiers :

- la caserne, où il doit désactiver les cloches d’alarme ;
- l’aqueduc, où il doit ouvrir une vanne pour traverser la rivière souterraine ;
- le marché, où il doit briser la barricade qui bloque la route de l’abattoir ;
- la cathédrale, où il doit récupérer la clef de la porte principale de l’abattoir.

Chaque quartier propose des combats dans des arènes différentes et des chemins secondaires sur les toits. Le contre parfait permet de dévier les attaques des soldats et de les étourdir. Le double saut ouvre des raccourcis, mais les ennemis peuvent aussi attirer le joueur dans des rues fermées.

Le capitaine Rovan commande les patrouilles. Il reconnaît le joueur et lui parle sans lui donner de nom.

> Capitaine Rovan : Tu marches comme lui. C’est pour cela que le roi t’a laissé entrer.
>
> Capitaine Rovan : Le Boucher t’attend. Si tu es vraiment son ennemi, prouve-le-moi.

Le joueur pense que Rovan parle du Boucher. Après le twist, « lui » désigne le Porteur : Rovan a reconnu le joueur dès cette rencontre et sait aussi qu’il n’est pas Lucian. Rovan fuit ensuite vers le palais pour prévenir les autorités.

Dans l’abattoir central, le Boucher de la Cité-Noire utilise un énorme hachoir et des chaînes. Les balayages de chaîne peuvent être contrés. Les coups verticaux doivent être esquivés avec le dash ou le double saut. Le joueur utilise les crocs et les tables de l’abattoir pour se protéger avant de frapper le Nœud de chair exposé dans son torse.

À sa mort, le joueur récupère le Nœud de chair et l’apporte à la citerne rituelle. Il prononce :

> Que la chair se souvienne.

Le Sang Noir se retire des fontaines et les habitants cessent de trembler. Le joueur croit que la ville est en train d’être sauvée.

> Capacité débloquée : Combo de Sang. Trois attaques rapides peuvent être enchaînées. La vitesse d’attaque de base augmente également.

Sur les toits menant à la sortie, trois pantins de sang permettent de répéter la séquence sans risque avant le départ vers le palais.

Dans les archives de la caserne, le joueur trouve un ordre royal : « Le chevalier du roi est autorisé à entrer dans le palais. L’autre doit être arrêté avant son arrivée. » Il pense que « l’autre » est le Boucher. Nouvel objectif : entrer dans le Palais de Gallia.

## II.9. Mission 5 : Le Palais de Gallia


> STATUT COURANT : CANON OU CIBLE. Aucune implémentation complète de M5 n’a été trouvée dans les sources inspectées.

### Fiche de mission

- Durée cible : 45 minutes.
- Level design : vaste palais ouvert avec bibliothèque, caserne, chapelle royale, jardins suspendus et salle du trône.
- Boss : le Champion de Gallia.
- Relique : le Sceau de fer.
- Étape du rituel : le Serment.
- Formule : « Que le serment se brise. »
- Récompense : Frappe du Fléau et augmentation des points de vie.

### Déroulé narratif et gameplay

Le palais est la plus grande map du jeu. Le joueur peut explorer plusieurs ailes dans l’ordre de son choix pour ouvrir la route du sanctuaire. Les soldats ne fuient plus : ils organisent des embuscades et tentent de l’encercler.

Dans la bibliothèque, le joueur découvre l’ordre original qui envoyait Lucian enquêter sur le fléau. Un portrait montre deux jeunes chevaliers devant le roi. L’un porte le nom de Lucian. L’autre a le visage gratté. L’inscription dit : « Deux chevaliers, un seul serment. »

Le joueur suppose que le second chevalier est le Champion de Gallia ou une créature du fléau. En réalité, il s’agit du Porteur avant sa transformation.

Dans la chapelle royale, le Champion de Gallia défend le Sceau de fer. Il alterne attaques rapides, gardes et projections de lames. Le joueur doit contrer ses balayages, esquiver ses charges et utiliser le Combo de Sang pendant ses ouvertures. Le boss devient plus agressif à chaque phase et oblige le joueur à enchaîner mobilité et contres.

À sa mort, le Champion libère le Sceau de fer. Le joueur le place sur l’autel et prononce :

> Que le serment se brise.

Le sceau de la chapelle s’ouvre et la route de la salle du trône devient accessible. Les portes du sanctuaire resteront fermées jusqu’à la rencontre avec le roi.

> Capacité débloquée : Frappe du Fléau. Une attaque chargée brise les gardes et étourdit les ennemis résistants. Les points de vie maximum augmentent aussi.

Sur le chemin du trône, une porte blindée impose une première charge sans ennemi. Deux gardes optionnels dans le couloir suivant permettent ensuite de tester la Frappe sous pression.

Dans la salle du trône, le roi attend le joueur, affaibli par le Sang Noir.

> Le roi : Lucian viendra. Il dira que le rituel doit être arrêté. Ne l’écoute pas.
>
> Le roi : Gallia a besoin de ce que tu es en train de devenir.

Le joueur pense que le roi parle d’un autre chevalier et d’un monstre à éliminer. Le roi ouvre le passage vers le sanctuaire, puis s’effondre. Des veines noires envahissent son visage avant qu’il ne meure.

Sur son bureau, le joueur trouve une dernière note : « Si le Porteur récupère sa mémoire, seul Lucian pourra l’arrêter. » Il pense que Lucian devra l’aider à arrêter le Porteur, qu’il croit encore être une créature distincte de lui. Nouvel objectif : descendre dans le sanctuaire et accomplir le dernier rite.

## II.10. Mission 6 : Le Dernier Rite


> STATUT COURANT : CANON OU CIBLE. Aucune implémentation complète de M6 n’a été trouvée. Les reliques restent dans l’inventaire réel et aucun mécanisme de convocation n’est présumé.

### Fiche de mission

- Durée cible : 25 minutes.
- Level design : approche ouverte du sanctuaire avec cinq reliquaires, puis arène centrale resserrée pour le combat contre Lucian.
- Objectif : réunir les cinq reliques, former la Couronne du Fléau et accomplir la sixième étape.
- Boss : Sir Lucian.
- Étape du rituel : la Couronne.
- Formule : « Que l’ombre reçoive son nom. »
- Récompense : Forme du Porteur pendant la seconde phase du combat.

### Approche du sanctuaire

Le sanctuaire souterrain est une vaste salle ouverte entourée de galeries. Cinq reliquaires attendent les reliques récupérées dans les missions précédentes. Après le troisième reliquaire, des gardiens d’élite apparaissent dans les galeries et permettent au joueur d’utiliser toutes ses capacités avant le boss.

Lorsque chaque relique est placée, le joueur retrouve un souvenir supplémentaire : une bataille perdue, le roi fermant les portes, Lucian brisant son épée et une phrase affichée lui ordonnant d’oublier. Ces souvenirs restent incomplets jusqu’à l’arrivée de Lucian.

Au centre, les cinq reliques se rejoignent et forment la Couronne du Fléau. Le joueur commence à prononcer la sixième formule.

### Révélation de Sir Lucian

Sir Lucian entre dans le sanctuaire avec Rovan et les derniers soldats royaux. C’est la première fois que le joueur le voit clairement.

> Sir Lucian : Pose la Couronne. Le roi t’a menti.
>
> Joueur : Le rituel doit sauver Gallia.
>
> Sir Lucian : Ce n’est pas un rituel de purification. C’est le tien.

Lucian retire son heaume.

> Sir Lucian : Je suis Sir Lucian. Toi, tu es arrivé bien avant moi.

Les souvenirs du joueur se complètent. Le Porteur était l’ancien champion du roi. Trahi pendant une guerre, il a utilisé un rituel interdit pour survivre et se venger. Ce rituel est à l’origine du Sang Noir. Lucian l’a vaincu puis scellé, ce qui lui a fait perdre la mémoire.

Pour sceller le Porteur, Lucian avait dispersé les cinq reliques dans cinq gardiens. Le roi a ensuite libéré le Porteur amnésique et lui a fait croire que détruire ces créatures et réunir les reliques purifierait Gallia. En réalité, chaque relique récupérée défaisait une partie de son ancien sceau.

Le roi espérait exploiter sa force tout en contenant les souvenirs qui revenaient à chaque relique. Il a sous-estimé la sixième étape et perdu le contrôle. Au début du jeu, il a officiellement envoyé Lucian éradiquer le fléau ; sa mission réelle était d’arrêter le Porteur si le rituel échappait au pouvoir royal.

Le joueur comprend enfin pourquoi les villageois fuyaient et pourquoi le Sang Noir réagissait à sa présence. Les indices environnementaux et les autres habitants suffisent à préparer cette révélation, sans dépendre du témoin optionnel de Valmire. Il n’a jamais incarné Lucian. Il a été le Porteur depuis le début.

### Boss contre Sir Lucian, phase 1

Lucian attaque avec une épée, un bouclier et des capacités de lumière. Il tente également de briser les reliquaires pour interrompre le rituel.

- Ses balayages rapides doivent être contrés ou esquivés avec le dash.
- Ses charges peuvent être évitées avec la course et le double saut.
- Il contre les attaques trop prévisibles du joueur et punit les combos terminés trop tôt.
- Le joueur doit utiliser le Combo de Sang pendant ses ouvertures. Lucian frappe l’autel pour déstabiliser le joueur, mais ces destructions sont seulement visuelles et ne peuvent jamais interrompre le rituel.

À mi-combat, Lucian brise les chaînes qui retiennent la Couronne. La couronne tombe aux pieds du joueur. Au lieu de s’arrêter, celui-ci la ramasse et achève la formule :

> Que l’ombre reçoive son nom.

> Capacité débloquée : Forme du Porteur. La vitesse, les dégâts et les capacités du joueur augmentent fortement. Son armure se couvre de veines noires et ses yeux brillent en rouge.

### Boss contre Sir Lucian, phase 2

Lucian comprend que le roi a volontairement laissé le rituel avancer.

> Sir Lucian : Ce n’est plus une purification. C’est un couronnement.

Le combat devient plus rapide. Lucian utilise des bonds, des vagues de lumière et des contres pour empêcher le joueur de s’approcher. Le joueur doit alterner double saut, dash, contres parfaits, Combo de Sang et Frappe du Fléau pour briser sa garde.

Lucian finit désarmé et à genoux devant l’autel. Le joueur n’a plus besoin de le tuer. Il le laisse vivant comme témoin de ce qui va arriver.

### Fin du jeu

Le Porteur place la Couronne du Fléau sur sa tête et accomplit le geste final du rituel. Le Sang Noir quitte les habitants et se retire vers lui. Les incendies s’éteignent et une pâle aube apparaît sur Gallia pour la première fois depuis le début du fléau.

Le Porteur remonte ensuite dans la salle du trône. Les survivants s’approchent d’abord avec espoir. Ils voient ensuite les yeux rouges du Porteur et ses veines noires. Ils s’agenouillent un à un.

Dans le sanctuaire, Lucian, désarmé et retenu par des chaînes de Sang Noir, murmure :

> Sir Lucian : Tu ne les as pas sauvés.

Un texte officiel, volontairement trompeur, apparaît à l’écran, accompagné du motif musical initial :

> Texte à l’écran : Le Fléau du Sang Noir a cessé de tuer. Gallia est sauvée.

Le Porteur regarde la foule agenouillée, puis l’aube qui se lève.

> Le Porteur : Leur lumière vacille. Je suis l’ombre qui s’étend.

Cut sec sur le noir.

## II.11. Crédits finaux


> STATUT COURANT : CANON OU CIBLE pour les crédits. Aucune scène post-crédits et aucune voix dans cette version.

1. Écran noir pendant quelques secondes, avec seulement le bruit d’une cloche.
2. Le titre GALLIA apparaît en encre noire, puis le générique défile.
3. Les dessins animés reprennent les six lieux dans l’ordre : Valmire, le monastère, les ruines, la Cité-Noire, le palais et le sanctuaire.
4. Les cinq reliques et la Couronne apparaissent dans les illustrations. Les veines noires les relient progressivement pour former une couronne au-dessus du royaume.
5. Les six formules du rituel sont affichées dans l’ordre. La dernière, « Que l’ombre reçoive son nom. », est accompagnée du motif grave du prologue, sans narration vocale.
6. Dernière illustration : la couronne repose sur un parchemin noir. Deux yeux rouges s’ouvrent dans l’obscurité, puis se ferment.
7. Carton final : FIN. Retour au noir. Aucune scène post-crédits n’est prévue dans cette version.

## II.12. Structure et durée cible


> STATUT COURANT : les durées sont des cibles de conception, pas des mesures. La cible de travail est de quatre heures sur le chemin principal et le cap final rappelé par Ryan est d’au moins trois heures sur PC et console.


| Segment                             | Durée cible | Contenu principal                                                                                |
| ----------------------------------- | -----------: | ------------------------------------------------------------------------------------------------ |
| Prologue                            | 5 min       | Présentation de Gallia et association du joueur à Lucian                                         |
| Mission 1 : Les Cendres de Valmire  | 30 min      | Mère des Cendres, Cœur de cendre, première étape, dash ; map très linéaire                       |
| Mission 2 : Le Monastère des Veines | 40 min      | Chœur Écorché, Poumon de cire, deuxième étape, course et double saut                             |
| Mission 3 : Les Ruines Anciennes    | 45 min      | Gardien aux Deux Visages, Œil de basalte, troisième étape, contre parfait ; première map ouverte |
| Mission 4 : La Cité-Noire           | 50 min      | Boucher de la Cité-Noire, Nœud de chair, quatrième étape, Combo de Sang ; grande ville ouverte   |
| Mission 5 : Le Palais de Gallia     | 45 min      | Champion de Gallia, Sceau de fer, cinquième étape, Frappe du Fléau ; vaste palais ouvert         |
| Mission 6 : Le Dernier Rite         | 25 min      | Couronne du Fléau, révélation, double phase contre Lucian, Forme du Porteur et fin sombre        |
| Total                           | 240 min | 4 h sur le chemin principal, hors exploration supplémentaire                                 |


La durée reste une cible de conception. Les maps ouvertes et les combats devront être validés par des playtests, car l’exploration et les échecs peuvent fortement modifier le temps de jeu.

## II.13. Conventions de production et contrôles


> STATUT COURANT : les commandes PC et tactiles réellement documentées sont dans la partie I, section 10. Le mappage Xbox de cette section est une proposition lointaine, non implémentée et non validée.

### Caméra et lisibilité

- Caméra à la première personne pour l’exploration et le combat rapproché. Aucune arme à feu, aucune visée d’arme et aucun tir du joueur. La direction du regard peut sélectionner une interaction proche.
- L’épée et les avant-bras du Porteur sont visibles dans le coin inférieur droit de l’écran. Les animations d’attaque doivent laisser le centre de l’écran libre pour lire les ennemis.
- Les attaques ennemies sont précédées d’une animation, d’un signal sonore et d’un effet visuel. Un même signal ne doit jamais signifier deux réactions différentes.
- Options de confort dès la version actuelle : champ de vision réglable, tremblement de caméra réglable ou désactivable, flou de mouvement désactivable, oscillation de la caméra désactivable et sous-titres.

### Mappage proposé


| Action                | PC                    | Xbox                      | Disponibilité                           |
| --------------------- | --------------------- | ------------------------- | --------------------------------------- |
| Se déplacer           | WASD                  | Stick gauche              | Début                                   |
| Caméra                | Souris                | Stick droit               | Début                                   |
| Attaque légère        | Clic gauche           | X                         | Début                                   |
| Attaque chargée       | Maintenir clic gauche | Maintenir X               | Mission 5                               |
| Dash                  | Maj gauche            | B                         | Mission 1                               |
| Saut puis double saut | Espace                | A                         | Saut au début, double saut en mission 2 |
| Contre                | Clic droit            | RB                        | Mission 3                               |
| Interagir             | E                     | Y                         | Début                                   |
| Utiliser un soin      | R                     | LB                        | Début                                   |
| Lanterne              | F                     | Croix directionnelle haut | Début                                   |
| Pause                 | Échap                 | Menu                      | Début                                   |


La course débloquée en mission 2 ne demande pas de bouton supplémentaire : elle s’active automatiquement lorsque le joueur maintient une direction. Ce mappage est une base de travail à tester avec les joueurs.

## II.14. Statistiques et pouvoirs détaillés


> STATUT COURANT : toutes les valeurs sont des bases de travail. Les exceptions et valeurs réellement implémentées pour M1, M2, M3 et M4 sont dans les parties I et III. Ne pas transformer une valeur provisoire en canon.

### Statistiques du joueur


| Élément                | Valeur initiale                          | Évolution prévue                                    |
| ---------------------- | ---------------------------------------- | --------------------------------------------------- |
| Points de vie          | 100                                      | 125 après la mission 1, puis 150 après la mission 5 |
| Vitesse de déplacement | 2,4 m/s                                  | 4,6 m/s après la course de la mission 2             |
| Attaque légère         | 20 dégâts, 0,65 s entre deux attaques    | Remplacée par le Combo de Sang en mission 4         |
| Soins                  | 2 fioles, 45 points de vie rendus en 1 s | Réapprovisionnées à chaque checkpoint               |
| Capacités spéciales    | Aucune                                   | Une capacité principale par mission                 |


Le joueur reste vulnérable pendant qu’il boit une fiole. Boire prend 1 seconde et peut être interrompu par un coup. Les checkpoints restaurent la vie, les fioles et la position de sauvegarde.

### Mission 1 : Pas de cendre, le dash

- Déblocage : après la Mère des Cendres et le premier rite.
- Distance : 7 mètres en 0,22 seconde.
- Invulnérabilité : 0,16 seconde au début du dash.
- Récupération : 0,75 seconde avant de pouvoir l’utiliser à nouveau.
- Utilisations : esquiver une attaque, franchir un trou, traverser une zone de flammes et atteindre certains raccourcis.
- Limites : aucun dégât infligé pendant le dash et impossibilité de changer complètement de direction en plein vol. Cela évite d’en faire une solution universelle.

### Mission 2 : course et double saut

- Course : la vitesse passe de 2,4 à 4,6 m/s. Elle est automatique lorsqu’une direction est maintenue.
- Double saut : une seconde impulsion verticale de 5,8 m/s, utilisable une seule fois avant de toucher le sol.
- Tolérance de saut : 0,12 seconde après avoir quitté une plateforme et 0,15 seconde de mémorisation de l’entrée.
- Utilisations : atteindre les galeries, éviter les balayages bas, traverser les ruines et prendre des raccourcis sur les toits.
- Limites : pas de triple saut et pas de recharge en plein vol. Toucher un mur ne recharge pas le double saut.

### Mission 3 : contre parfait

- Fenêtre active : 0,18 seconde après l’appui.
- Récupération : 0,50 seconde.
- Succès : les dégâts sont annulés, l’attaque est déviée et l’adversaire est étourdi pendant 1,20 seconde pour un ennemi normal ou 0,65 seconde pour un boss.
- Contre-attaque : une attaque spéciale de 40 dégâts devient disponible pendant la fenêtre d’étourdissement.
- Échec : 0,45 seconde de récupération pendant laquelle le joueur est vulnérable.
- Limites : les attaques marquées d’un symbole brisé rouge sont impossibles à contrer et doivent être esquivées.

### Langage visuel des attaques

- Lame brillante blanche et icône de bouclier : attaque à contrer.
- Lueur rouge et icône brisée : attaque à esquiver obligatoirement.
- Anneau au sol : zone d’impact à quitter.
- Ligne au sol : trajectoire d’une charge ou d’un projectile à éviter latéralement.
- Les formes et les sons accompagnent toujours les couleurs pour rester lisibles sans distinction des couleurs.

### Mission 4 : Combo de Sang

- Séquence : trois coups infligeant respectivement 18, 18 et 32 dégâts.
- Cadence : 0,38 seconde entre les coups, soit un intervalle réduit d’environ 42 % par rapport aux 0,65 seconde du début et une cadence environ 1,7 fois plus rapide.
- Mémoire d’entrée : 0,18 seconde pour enchaîner sans timing parfait.
- Troisième coup : projection de l’ennemi sur 2 mètres et possibilité de l’envoyer contre un décor.
- Annulation : le dash peut interrompre la séquence après le deuxième coup. Le troisième coup doit être terminé.

### Mission 5 : Frappe du Fléau

- Chargement : maintenir l’attaque pendant 0,90 seconde.
- Dégâts : 80 points et rupture de garde pendant 2 secondes.
- Portée : arc étroit de 60 degrés sur 2,6 mètres.
- Risque : le joueur reste vulnérable pendant le chargement. Un coup reçu annule l’attaque.
- Annulation : le dash annule le chargement et fait perdre la charge accumulée.
- Utilisation : briser les boucliers et les gardes des ennemis rencontrés après le Champion, ouvrir la porte blindée du palais, puis étourdir Lucian pendant sa seconde phase. Elle n’est pas disponible pendant le combat contre le Champion.

### Mission 6 : Forme du Porteur

- Déblocage : au milieu du combat contre Lucian, après la sixième formule.
- Durée : toute la seconde phase, sans jauge à gérer.
- Bonus : +50 % de dégâts, +30 % de vitesse de déplacement et d’attaque, récupération du dash réduite de 0,75 à 0,45 seconde.
- Effets visuels : veines noires sur l’armure, yeux rouges, traînée sombre pendant le dash et ombre déformée au sol.
- Gameplay : la forme ne remplace pas les capacités précédentes. Le joueur doit toutes les utiliser pour briser les défenses de Lucian.

### Règles communes de combat et de mort

- Attaque légère : arc de 100 degrés sur 2,2 mètres.
- Mémoire des entrées : 0,15 seconde pour éviter les appuis perdus.
- Étourdissement : signalé par une animation et un effet sonore, pas seulement par une barre abstraite.
- Mort hors boss : retour au dernier checkpoint, ennemis réinitialisés et objets narratifs déjà récupérés conservés.
- Mort contre un boss : retour devant l’arène avec vie et fioles restaurées. Le boss recommence à pleine vie et les cinématiques déjà vues peuvent être ignorées.
- Accessibilité : option pour porter la fenêtre de contre à 0,25 seconde et réduire les dégâts ennemis de 20 %. Ces options ne changent ni le scénario ni les récompenses.

## II.15. Bestiaire et archétypes d’ennemis


> STATUT COURANT : les statistiques du tableau sont des bases générales. M1 utilise explicitement cinq Rôdeurs principaux de 45 PV et deux invocations, avec la distribution de la partie I.

Six archétypes sont réutilisés avec des apparences et des variantes régionales. Cela permet de créer des rencontres variées sans multiplier inutilement les modèles et les animations.


| Archétype      | Santé de départ | Rôle                                                        | Annonce et réaction attendue                                                                    |
| -------------- | ---------------: | ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Rôdeur         | 60              | Ennemi de mêlée lent qui apprend les bases                  | Bras levé pendant 0,8 s, puis coup direct. Reculer ou frapper pendant sa récupération           |
| Traqueur       | 45              | Ennemi rapide qui attaque en meute                          | Accroupissement pendant 0,45 s avant un bond. Esquiver latéralement, puis contrer si disponible |
| Choriste       | 55              | Soutien qui soigne ou renforce les autres ennemis           | Inspiration et note tenue pendant 1 s. Interrompre avec une attaque légère                      |
| Sentinelle     | 120             | Ennemi protégé par un bouclier                              | Avancée lente et bouclier levé. Contourner, utiliser le double saut ou briser sa garde          |
| Veine rampante | 70              | Ennemi vertical qui attaque depuis les murs et les plafonds | Grincement et apparition d’une veine noire soulignée par un effet visuel pendant 0,55 s. Esquiver le point d’impact |
| Colosse        | 220             | Ennemi lourd qui contrôle une zone                          | Anneau ou ligne au sol pendant 1,2 s. Quitter la zone avant l’impact                            |


Les Rôdeurs sont d’anciens villageois infectés, avec une allure de mort-vivant, une attaque au corps à corps, des yeux rouges et du Sang Noir strictement `#000000` sur leur corps. Ils sont distincts du Porteur et ne portent pas son armure. Leur principe de design est arbitré ; la planche visuelle produite pour le jeu reste en attente de validation par Ryan.

### Variantes par mission

- Mission 1 : cinq Rôdeurs principaux de 45 points de vie : trois sur le chemin du moulin, puis deux à l’extérieur du moulin. Aucun Rôdeur n’occupe les maisons ou la rue du village. Le premier aggro sur le chemin propose l’apprentissage facultatif de l’épée, sans kill requis ; l’apprentissage de la lanterne reste dans la première maison. La Mère des Cendres invoque ensuite deux Rôdeurs affaiblis, une seule fois en phase 2 ; ces invocations sont supplémentaires aux cinq rencontres principales.

- Mission 2 : Rôdeurs calcinés, Traqueurs des combles, Choristes et Veines rampantes. Les Choristes doivent être éliminés en priorité pour éviter que le groupe ne se reforme.
- Mission 3 : Sentinelles de basalte, Traqueurs, Choristes et Veines rampantes. Les Sentinelles protègent les approches du sanctuaire et enseignent le contournement vertical.
- Mission 4 : Sentinelles humaines avec épée et bouclier, Traqueurs en meute, Choristes, Veines sur les toits et un Colosse optionnel dans les égouts.
- Mission 5 : Gardes royaux dérivent de la Sentinelle, Choristes dans la chapelle et Colosses dans les jardins. Les élites utilisent des combinaisons des archétypes précédents.
- Mission 6 : six gardiens d’élite répartis en deux groupes de trois dans les galeries. Chaque groupe combine un ennemi à contrer, un ennemi vertical et un soutien à interrompre.

### Règles de groupes

- Deux ennemis normaux maximum attaquent simultanément. Les autres tournent autour du joueur et attendent leur signal.
- Un Choriste ne peut pas soigner pendant les 3 secondes qui suivent une interruption.
- Un Traqueur ne bondit pas si un autre Traqueur vient de terminer son bond depuis moins de 0,8 seconde.
- Les ennemis ne peuvent pas tous utiliser leur attaque impossible à contrer en même temps. Une rencontre doit toujours laisser une solution lisible.
- Les groupes de la fin du jeu combinent une attaque à contrer et une zone à esquiver, jamais deux attaques impossibles à contrer simultanées.

## II.16. Conception détaillée des boss


> STATUT COURANT : les valeurs de boss sont des bases de travail. Pour M1, conserver les cinq frames R6 et la coexistence de `embrace` et `groundSlam`. Pour M2, M3 et M4, lire les choix provisoires de la partie III.

Les valeurs de santé sont des bases de travail. La durée visée inclut l’observation des attaques, les erreurs et les récupérations, pas seulement le temps de dégâts théorique.

Pour les boss 4 et 5, les compteurs de contres se réinitialisent après chaque ouverture ou après 12 secondes sans contre. Pour Lucian, le compteur exigé avant la Frappe du Fléau se réinitialise si le joueur est touché.

### Boss 1 : la Mère des Cendres

- Santé : 450. Durée visée : 4 à 6 minutes.
- Arène : intérieur circulaire du moulin, avec quatre piliers et une trappe sous le plancher.
- Point faible : le Cœur de cendre, exposé après l’énigme des vannes. Les coups sur le cœur infligent deux fois plus de dégâts.

- Présentation candidate `37511de4` : trois frames natives 64 × 80 et palettes existantes conservées. Billboard vivant inchangé à 4 × 5 m dans une arène `interiorHeight: 7`. À la mort, la frame `dead` est horizontale et persistante à `y=0.08`, sans double rotation, avec l’ordre Euler `YXZ` explicite pour que le yaw ne l’incline pas ; `deadOpaqueBounds [2,38,61,77]` et halo thoracique masqué. `#heart-relic` utilise la cible séparée `digitizedRelic`, 17 × 27 pixels, 222 pixels opaques et sept couleurs existantes. Inspection logicielle seulement, jugement de Ryan requis.
- Frappe candidate `groundSlam` : remplace `embrace` dans cette candidate. Deux mains et deux télégraphes au sol, 25 dégâts même pendant un saut, pose de 0,22 s et rayon de 0,88 m. Les autres mécanismes et les 450 PV sont préservés.

> STATUT COURANT : les deux puces ci-dessus décrivent une ancienne candidate. Ne pas réappliquer le remplacement de `embrace`. Règle courante : conserver la présentation R6 à cinq frames et faire coexister `embrace` et `groundSlam`.
- Présentation R6 validée par Ryan : cinq frames 64 × 80 (`idle`, `walk`, `ashRain`, `groundSlam`, `dead`) issues de la planche validée, palette `surface+fire` de 43 couleurs et bras intégrés aux sprites. Les mains 3D séparées restent logiques mais masquées ; le cœur suit une ancre par frame et `walk` exige un déplacement réel. Les mécanismes, le cadavre, la relique, les dialogues et les assets gelés sont inchangés. Inspection logicielle seulement ; transitions, rendu navigateur et contacts des bords sources restent à arbitrer.

Phase 1, de 100 à 50 % de santé :

- Balayage de braise : 18 dégâts, bras lumineux pendant 0,9 seconde. À la demande explicite de Ryan le 23 décembre 2026, le joueur peut reculer, se placer sur le côté ou sauter : une hauteur d’au moins 0,35 m au moment de l’impact évite cette attaque uniquement. Les autres attaques restent dangereuses pendant un saut. Chaque coup du boss remplace une impulsion de tremblement d’écran bornée à 0,32 s, désactivable dans les réglages de confort.
- Pluie de cendre : trois anneaux de 3 mètres apparaissent pendant 1,2 seconde. Le joueur se déplace entre les zones sûres.
- Étreinte du four : attaque rapprochée de 25 dégâts, annoncée par une inspiration. Le joueur passe derrière un pilier.

Phase 2, de 50 à 0 % :

- Le cœur s’ouvre et devient la cible principale.
- Deux Rôdeurs affaiblis apparaissent une seule fois.
- Des lignes de feu traversent le sol. Leur trajectoire est visible pendant 1 seconde avant l’allumage. Elles s’arrêtent contre les piliers et laissent toujours un couloir sûr accessible à pied.
- Le boss alterne balayage et pluie de cendre avec des récupérations plus courtes, mais reste lisible et évitable pour un joueur sans dash.

### Boss 2 : le Chœur Écorché

- Santé : 700. Durée visée : 6 à 8 minutes.
- Arène : grand clocher sur trois niveaux, avec trois résonateurs et des passerelles reliées par le dash.
- Point faible : le Poumon de cire, protégé tant que les résonateurs sont actifs.

Phase 1 :

- Onde sonore : 15 dégâts dans un rayon circulaire. Inspiration et note de cloche pendant 1 seconde. Esquiver les ondes avec le dash ou se placer derrière un résonateur.
- Lances métalliques : 20 dégâts sur une ligne visible pendant 0,8 seconde. Déplacement latéral ou dash.
- Appel du chœur : deux Choristes apparaissent une fois par phase. Les interrompre empêche le soin du boss.

Phase 2, à 60 % de santé :

- Des cloches tombent sur des anneaux marqués au sol.
- Une passerelle s’effondre après un signal sonore, sans jamais supprimer l’unique route nécessaire.
- Le boss alterne ondes et lances plus rapidement.

Ouverture : briser les trois résonateurs expose le Poumon pendant 8 secondes. Les coups sur cette cible infligent 2,5 fois plus de dégâts.

### Boss 3 : le Gardien aux Deux Visages

- Santé : 950. Durée visée : 7 à 9 minutes.
- Arène : sanctuaire circulaire avec deux chaînes, des piliers et des plateformes accessibles avec le double saut.
- Point faible : l’Œil de basalte, protégé par les chaînes.

Attaques du visage rouge :

- Marteau lent : 25 dégâts dans un anneau annoncé pendant 1,1 seconde. Esquive obligatoire.
- Emprise : une chaîne suit une ligne visible pendant 0,8 seconde. Deux attaques légères sur l’ancrage libèrent le joueur.

Attaques du visage métallique :

- Balayage rapide : 18 dégâts, cliquetis pendant 0,55 seconde. Dash ou double saut.
- Feinte : le cliquetis change de rythme, mais le signal réel reste identique et audible.

Phases :

- À 65 % de santé, les deux visages alternent leurs attaques.
- Briser les deux chaînes expose l’Œil jusqu’à la fin du combat et double pendant 6 secondes les dégâts infligés au boss. Les chaînes ne se reforment pas.
- À 30 % de santé, chaque visage enchaîne deux attaques au lieu d’une, puis laisse une récupération de 1 seconde. Aucune nouvelle chaîne n’apparaît et les issues restent libres.
- Le contre n’est pas encore disponible pendant ce boss. Il est débloqué après le rite.

### Boss 4 : le Boucher de la Cité-Noire

- Santé : 1 250. Durée visée : 8 à 10 minutes.
- Arène : abattoir avec tables, crocs suspendus et trois zones de feu.
- Point faible : le Nœud de chair dans le torse.

Attaques :

- Balayage de chaîne : 18 dégâts, signal de contre blanc. Un contre parfait étourdit le boss ; deux contres réussis ouvrent la fenêtre du Nœud décrite plus bas.
- Hachoir vertical : 30 dégâts dans un anneau rouge pendant 1,1 seconde. Esquive obligatoire.
- Charge : 25 dégâts sur une ligne pendant 0,8 seconde. Esquive latérale ou double saut.
- Crochet : 15 dégâts et traction vers le boss. Se placer derrière une table coupe la trajectoire.

Phases :

- À 60 % de santé, les crocs s’abaissent et les zones de feu se multiplient.
- À 30 %, le boss enchaîne trois attaques. La dernière peut toujours être contrée.
- Deux contres réussis ou l’utilisation d’un croc contre le boss ouvrent une fenêtre de 6 secondes pendant laquelle le Nœud est exposé et les dégâts infligés au boss sont doublés.

### Boss 5 : le Champion de Gallia

- Santé : 1 500. Durée visée : 8 à 10 minutes.
- Arène : chapelle royale avec deux rangées de piliers et un autel central.
- Point faible : le Sceau de fer visible dans son armure.

Attaques :

- Combo royal : 18, 18 puis 25 dégâts. Seul le dernier coup peut être contré.
- Charge de bouclier : 28 dégâts sur une ligne rouge. Esquive, puis attaque pendant sa récupération.
- Vague de lames : projectile de 20 dégâts sur une ligne. Dash ou double saut.
- Garde haute : réduction de 80 % des dégâts frontaux. Le contourner ou le contrer pour ouvrir sa garde pendant la durée d’étourdissement.

Phase 2, à 50 % de santé :

- Le combo royal gagne un quatrième coup.
- Des zones de lumière apparaissent avant les vagues de lames.
- Trois contres réussis ou une collision avec un pilier ouvrent une fenêtre de 6 secondes pendant laquelle le Sceau est exposé et les dégâts infligés au boss sont doublés.

### Boss 6 : Sir Lucian

- Santé : 900 en phase 1, puis 1 200 en phase 2. Durée totale visée : 10 à 12 minutes.
- Arène : sanctuaire circulaire avec cinq reliquaires, quatre piliers et l’autel central.

Phase 1 :

- Combo d’épée : 22, 22 puis 30 dégâts. Le dernier coup peut être contré.
- Coup de bouclier : 25 dégâts à courte portée, signal rouge pendant 0,6 seconde. Esquive obligatoire.
- Vague de lumière : 18 dégâts sur une ligne annoncée pendant 1 seconde. Dash ou double saut.
- Position de contre : Lucian punit les combos trop prévisibles. Le joueur doit varier attaque, dash et contre.
- Les reliquaires peuvent être endommagés visuellement, mais leur destruction ne bloque jamais le scénario.

Transition : à la fin de la phase 1, Lucian brise les chaînes de la Couronne. Le joueur ramasse la couronne, prononce la formule et débloque la Forme du Porteur.

Phase 2 :

- Bond lumineux : 25 dégâts dans un anneau annoncé pendant 0,7 seconde. Double saut ou dash.
- Double balayage : deux coups de 24 dégâts. Le second peut être contré.
- Tempête de lames : plusieurs lignes apparaissent successivement. Les piliers servent d’abris.
- Garde de lumière : deux contres puis une Frappe du Fléau brisent sa défense et ouvrent une longue fenêtre de Combo de Sang.
- À 20 % de santé, Lucian ne devient pas invulnérable et aucune action rapide imposée n’est nécessaire. Le joueur termine le combat avec les mêmes règles.

## II.17. Plans détaillés des niveaux


> STATUT COURANT : ces plans décrivent la cible. Les zones M1 réellement documentées sont dans la partie I, section 5, et les implémentations M2, M3 et M4 dans la partie III. Ne pas réappliquer l’ancienne clef, l’ancienne sortie ou l’ancien tutoriel M1.

### Mission 1 : Valmire, parcours linéaire


| Zone                         | Contenu et objectif                                  | Rencontre ou interaction                                                   | Checkpoint                |
| ---------------------------- | ---------------------------------------------------- | -------------------------------------------------------------------------- | ------------------------- |
| 1. Palissade                 | Apprendre la caméra et le déplacement                | Porte à ouvrir, premier corps                                              | Entrée du village         |
| 2. Première maison           | Apprendre la lanterne et la cachette                 | Lampe, lettre optionnelle et cachette, sans Rôdeur                         | Après la maison           |
| 3. Rue des portes            | Comprendre la peur des habitants                     | Dialogues derrière trois portes et scène de la témoin, sans Rôdeur         | Entrée de la place        |
| 4. Place de la chapelle      | Enquêter sur l’attaque                               | Indices environnementaux et témoignage optionnel, sans Rôdeur              | Entrée de la place        |
| 5. Chapelle                  | Lire la fresque et le registre                       | Énigme de lecture, reflet scripté dans le puits                            | Après le registre         |
| 6. Chemin et extérieur du moulin | Atteindre les vannes                             | Trois Rôdeurs sur le chemin, puis deux séparés par un couloir              | Porte du moulin           |
| 7. Moulin, intérieur         | Résoudre œil, main, cœur                             | Poursuite en cas d’erreur, retour possible au registre                     | Après le bon enchaînement |
| 8. Arène du boss             | Tuer la Mère des Cendres                             | Combat en deux phases                                                      | Porte de l’arène          |
| 9. Retour au puits et sortie | Accomplir le rite, tester le dash et quitter Valmire | Récompense, trou de 5 mètres, ligne de flammes et dialogues des villageois | Fin de mission            |

> STATUT COURANT pour la ligne 9 : après le boss et le Cœur, revenir à pied par l’arène, le moulin, le chemin et le village jusqu’au puits. Le rite enchaîne ensuite directement sur M2. Ne pas recréer automatiquement le trou et les flammes. Un court espace sûr reste canon, mais sa forme dans la campagne courante reste à inspecter et à arbitrer.


- Chemins optionnels : une lettre dans la première maison et un dessin d’enfant dans la chapelle. Ils donnent du contexte sans ajouter de pouvoir permanent.
- Verticalité : limitée à quelques caisses et à un étage du moulin. Aucune compétence de saut avancée n’est nécessaire.
- Règle de guidage : une porte verrouillée ou un effondrement empêche de quitter le parcours critique avant l’objectif suivant.

### Mission 2 : le Monastère des Veines


| Zone                        | Fonction                                                                             |
| --------------------------- | ------------------------------------------------------------------------------------ |
| Porte et cloître            | Réutilisation du dash avec un trou de 5 mètres et une plateforme de réception visible |
| Scriptorium                 | Rencontre complète avec Elianor et première indication sur les deux versions du rite |
| Archives                    | Lecture comparée des deux livres et déblocage de la route des catacombes             |
| Catacombes, niveau -6 m     | Combat contre Traqueurs et Veines, tunnels avec deux issues qui se rejoignent        |
| Galerie est, niveau +4 m    | Zone optionnelle avec une lettre et un raccourci vers le cloître                     |
| Tour ouest, niveau +8 m     | Plateformes et ennemis verticaux, réapprovisionnement en fioles                      |
| Grand clocher, niveau +12 m | Arène du Chœur Écorché sur trois niveaux                                             |
| Chapelle basse              | Rite du Souffle, récompense et départ vers les ruines                                |


- Checkpoints : entrée, scriptorium, sortie des catacombes, pied du grand clocher et porte de l’arène.
- Verticalité avant récompense : les sauts simples suffisent. Le dash franchit les trous, les escaliers contournent les hauteurs trop grandes.
- Verticalité après récompense : la course et le double saut permettent de revenir sur les galeries optionnelles et de prendre un raccourci de sortie.
- Secret : une salle derrière une cloche fissurée contient une page sur le couronnement. Elle est accessible uniquement avec le double saut.

### Mission 3 : les Ruines Anciennes, première map ouverte

Le sanctuaire central est visible depuis le point d’arrivée. Trois approches peuvent être faites dans n’importe quel ordre. Chacune ouvre un verrou extérieur du sanctuaire et donne un fragment de fresque.


| Approche            | Défi principal                                | Récompense narrative                    | Verrou ouvert |
| ------------------- | --------------------------------------------- | --------------------------------------- | ------------- |
| Galerie inondée     | Plateformes avec course, dash et double saut  | Le champion reçoit une couronne de sang | Verrou ouest  |
| Archive effondrée   | Combat contre deux Sentinelles et un Choriste | Lucian brise l’épée du champion         | Verrou est    |
| Chaussée extérieure | Course contre trois Traqueurs et une Veine    | Le roi ferme les portes sur les soldats | Verrou nord   |


- Zone optionnelle : des catacombes sous la galerie contiennent une fiole supplémentaire temporaire et une inscription sur la mémoire du Porteur.
- Checkpoints : entrée, après chacune des trois approches et porte du sanctuaire central.
- Boss : le sanctuaire central s’ouvre seulement après les trois approches. Les raccourcis restent ouverts pour permettre l’exploration après le boss.
- Après le boss : une Sentinelle isolée sur la sortie sert de tutoriel au contre ; la vie du joueur ne peut pas descendre sous 1 point tant que la manipulation n’est pas réussie.
- Guidage sans marqueur constant : les trois verrous lumineux et les fresques indiquent les directions. Une boussole optionnelle peut être activée dans les paramètres. Les deux chaînes visibles dans l’arène sont internes au boss et distinctes de ces verrous.

### Mission 4 : la Cité-Noire, ville ouverte

La fontaine centrale sert de hub. Quatre objectifs sont nécessaires pour ouvrir l’abattoir, mais leur ordre est libre.


| Quartier   | Objectif                                | Combat principal                     | Raccourci obtenu                         |
| ---------- | --------------------------------------- | ------------------------------------ | ---------------------------------------- |
| Caserne    | Désactiver trois cloches d’alarme       | Sentinelles humaines et Traqueurs    | Passage entre la caserne et la fontaine  |
| Aqueduc    | Ouvrir la vanne et traverser la rivière | Veines rampantes dans les tunnels    | Égout reliant l’aqueduc au marché        |
| Marché     | Briser la barricade                     | Meute de Traqueurs et un Choriste    | Grande rue vers l’abattoir               |
| Cathédrale | Récupérer la clef de l’abattoir         | Sentinelle d’élite et deux Choristes | Toits reliant la cathédrale à la citerne |


- Rovan : apparaît après deux objectifs terminés. Son dialogue change légèrement selon le quartier dans lequel le joueur se trouve, mais donne toujours la même information.
- Colosse optionnel : dans les égouts, il garde une page de lore et un réapprovisionnement de fioles. Il n’est pas nécessaire pour terminer la mission.
- Checkpoints : fontaine, chaque quartier terminé, rencontre avec Rovan et entrée de l’abattoir.
- Après le boss : la citerne rituelle s’ouvre sur les toits. Trois pantins de sang permettent de tester le Combo de Sang, puis le double saut donne accès à un raccourci vers la sortie de la Cité-Noire et le départ vers le palais.

### Mission 5 : le Palais de Gallia

La cour centrale relie quatre ailes : bibliothèque, caserne, jardins suspendus et chapelle royale. La salle du trône et la descente du sanctuaire prolongent le parcours critique. La bibliothèque, la chapelle et le trône sont obligatoires ; la caserne et les jardins sont optionnels mais utiles.


| Aile                   | Contenu                                                              | Statut      |
| ---------------------- | -------------------------------------------------------------------- | ----------- |
| Bibliothèque           | Ordre de Lucian, portrait des deux chevaliers et note sur la mémoire | Obligatoire |
| Caserne                | Combat contre des Gardes royaux et réapprovisionnement               | Optionnelle |
| Jardins suspendus      | Plateformes verticales, Colosse optionnel et page de lore            | Optionnelle |
| Chapelle royale        | Boss du Champion de Gallia et cinquième rite                         | Obligatoire |
| Salle du trône         | Dialogue avec le roi, sa mort et ouverture du sanctuaire             | Obligatoire |
| Descente du sanctuaire | Dernier checkpoint avant la mission 6                                | Transition  |


- Checkpoints : cour centrale, bibliothèque, chapelle, après le boss et salle du trône.
- Verticalité : les jardins utilisent le double saut pour relier trois niveaux. Une chute ramène à la plateforme précédente sans faire perdre de progression.
- Raccourcis : terminer la caserne ouvre une porte vers la chapelle. Explorer les jardins ouvre une galerie directe vers le trône.
- Guidage : les portes du sanctuaire portent trois symboles : un livre, une cloche et une couronne. Ils s’allument après la bibliothèque, la chapelle royale et la salle du trône. Les ailes optionnelles n’allument aucun symbole ; elles ouvrent uniquement des raccourcis et des ressources.
- Test de la Frappe du Fléau : après le boss, une porte blindée sur le chemin du trône exige une attaque chargée. Sa lenteur est sans risque dans ce couloir ; deux gardes optionnels permettent ensuite de tester la charge sous pression.

### Mission 6 : le sanctuaire et l’arène finale

1. Galerie extérieure : cinq reliquaires disposés autour d’une salle ouverte. Le joueur peut les activer dans n’importe quel ordre.
2. Souvenirs : chaque relique déclenche une vision interactive de 20 à 30 secondes. Le joueur avance dans un souvenir, touche un objet et lit une phrase du passé en sous-titres.
3. Rencontres : après le troisième reliquaire, deux groupes de trois gardiens d’élite apparaissent dans les galeries. Le chemin principal permet de les éviter par les raccourcis ; ils gardent en revanche une porte secondaire optionnelle qui contient des fioles et une page de lore.
4. Autel central : les cinq reliques forment la Couronne. Un checkpoint précède la cinématique de Lucian.
5. Arène : les piliers et reliquaires structurent le combat. Leur destruction ne bloque jamais la progression.
6. Seconde phase : la forme du Porteur modifie l’éclairage et la musique. Un point de reprise de la phase 2 est débloqué après l’avoir atteinte une première fois.
7. Fin : après la défaite de Lucian, le contrôle est brièvement rendu au joueur pour placer la Couronne. La cinématique de fin et les crédits se déclenchent ensuite.

## II.18. Scripts de dialogues et répliques


> STATUT COURANT : les textes sources sont conservés pour exhaustivité. Vérifier leur intégration dans le code. Ne pas réécrire le dialogue de l’Aveugle et ne pas inventer les textes M2 manquants.

### Règles d’écriture

- Le joueur parle peu et ne revendique jamais le nom de Lucian. Ses réponses servent à laisser le joueur interpréter la situation.
- Version actuelle sans voix : toutes les répliques ci-dessous sont uniquement des sous-titres. Les indications comme « murmure » décrivent le ton du texte, pas un enregistrement audio.
- Aucun dialogue important ne commence pendant une attaque impossible à contrer. Les conversations de combat sont courtes et sous-titrées.
- Les créatures communiquent surtout par des sons. Leurs signaux sonores doivent rester distincts même sans sous-titres.
- Les noms entre crochets ci-dessous indiquent le déclencheur, pas un texte à afficher à l’écran.

### Mission 1 : témoignage optionnel et villageois

\[Témoignage optionnel du villageois aveugle\]

Statut : dialogue en cours de réécriture par Ryan. Cette rencontre facultative peut fournir un témoignage sur l’attaque. Elle ne donne ni mission, ni clef, ni solution d’énigme et ne conditionne aucun checkpoint.

PROVISOIRE, NON VALIDÉ : les cinq pages ci-dessous sont copiées à l’identique du fichier de travail distant. Ryan doit les réécrire puis les valider. Ne pas les modifier à sa place. Leur présence effective dans le runtime reste à revérifier. Cette rencontre facultative ne donne ni mission, ni clef, ni solution d’énigme, ni checkpoint, ni récompense.

- Titre affiché : `Villageois aveugle`.
- Interaction : `PARLER AU VILLAGEOIS AVEUGLE`.
- Objectif du jeu : `ENQUÊTER SUR VALMIRE`.

#### Page 1

> Approche. Je t’entends respirer. Les autres ne font que te regarder et fermer leurs portes.

#### Page 2

> Moi, je ne vois pas ce qu’ils voient. Alors je peux encore te parler.

#### Page 3

> Ils sont venus pendant la nuit. Des habitants, d’abord. Leur sang avait noirci et leurs yeux brillaient dans le noir. La cloche a sonné une fois, puis les toits se sont effondrés.

#### Page 4

> J’ai voulu rejoindre les miens, mais le sang m’a sorti des yeux. Ce bandeau sale ne me rend pas la vue. Il empêche seulement les autres de regarder ma blessure.

#### Page 5

> Ceux qui restent ont peur de toi. Ne les poursuis pas. La chapelle est vide et la cloche ne sonnera plus. Si tu cherches une trace, cherche parmi les cendres.

HISTORIQUE : le fichier source contenait aussi une demande de modification directe et de renvoi de la version. Cette phrase est une ancienne consigne de travail, pas une validation du texte ni une autorisation de réécrire à la place de Ryan.

\[Villageois optionnels\]

> Femme derrière une porte : Ton ombre est arrivée avant toi.
>
> Homme dans la rue : Ne touche pas au sang. Il se souvient des mains.
>
> Enfant devant un dessin : Maman dit qu’il ne faut pas regarder ses yeux.

### Mission 2 : conversation complète avec Sœur Elianor

\[Première rencontre dans le scriptorium\]

> Elianor : N’avance pas. Les murs ont des veines et les cloches ont faim.
>
> Joueur : Je cherche la deuxième relique.
>
> Elianor : Alors écoute avant de prendre. Le Chœur Écorché garde le Poumon de cire dans sa poitrine.
>
> Joueur : Les autres frères sont-ils encore en vie ?
>
> Elianor : Tu entends leurs voix ? Non. Tu entends ce qui reste d’eux.

\[Choix de dialogue\]

- Joueur : « Comment le blesser ? »

> Elianor : Brise les trois résonateurs. Sans eux, son Poumon sera exposé. Mais ne reste pas au centre quand il inspires.

- Joueur : « Comment te protéger ? »

> Elianor : Accomplis le rite et peut-être que les murs m’oublieront. Je ne sais plus si c’est une promesse ou une menace.

\[Dans les archives\]

> Elianor : Le livre royal dit « purification ». L’ancien texte dit « couronnement ». Les deux utilisent le même sang.
>
> Joueur : Le second texte est corrompu.
>
> Elianor : C’est ce que le roi veut que tu croies.

\[Porte du grand clocher\]

> Elianor : Trois notes signifient onde sonore. Une note courte signifie lances. Si tu entends tout le chœur, cours.

\[Après le rite\]

> Elianor : Tu as ouvert les murs. Pas les yeux des frères.
>
> Elianor : Les frères ne craignaient pas ce que le rite détruirait. Ils craignaient ce qu’il réveillerait.

### Mission 3 : souvenir jouable des fresques

\[Vision dans l’archive effondrée\]

> Le roi : Tu as désobéi. Tes hommes seront sacrifiés pour sauver la couronne.
>
> Le champion : Je n’abandonnerai pas mes hommes.
>
> Lucian : Le roi a parlé. Rend ton épée.
>
> Le champion : Alors souviens-toi de ce serment.
>
> Le roi : Scelle-le. Que Gallia oublie son nom.
>
> Lucian : Je le ferai. Mais je reviendrai.

\[Autres reliques\]

- Galerie inondée : le champion murmure « Je reviendrai avec plus qu’une épée ».
- Chaussée extérieure : le roi dit « Fermez les portes. Qu’ils apprennent à mourir sans nous ».
- Sanctuaire central : Lucian dit « Pardonne-moi. Je crois encore pouvoir te sauver ».

### Mission 4 : conversation complète avec le capitaine Rovan

\[Après deux quartiers terminés\]

> Rovan : Arrête. Pose ton épée.
>
> Joueur : Je cherche le Boucher.
>
> Rovan : Bien sûr. C’est ce que tu dis à chaque fois.
>
> Joueur : Tu me connais ?
>
> Rovan : Je sais qui tu n’es pas.
>
> Rovan : Tu marches comme lui. C’est pour cela que le roi t’a laissé entrer.
>
> Joueur : De qui parles-tu ?
>
> Rovan : Le Boucher t’attend. Si tu es vraiment son ennemi, prouve-le-moi.

\[Si le joueur demande « Le roi m’envoie »\]

> Rovan : Alors il a choisi de te perdre aussi.
>
> Rovan : Cours au palais. Tu verras bien lequel de nous il attend.

Rovan fuit ensuite. Ne pas proposer de le tuer dans cette rencontre : sa fuite est nécessaire pour prévenir Lucian.

### Mission 5 : conversation complète avec le roi

\[Salle du trône\]

> Le roi : Approche. Mes jambes ne me permettent plus de me lever.
>
> Joueur : Le cinquième rite est accompli.
>
> Le roi : Alors il ne reste que la couronne.
>
> Joueur : Lucian doit encore être loin.
>
> Le roi : Lucian est déjà plus près que tu ne penses.
>
> Le roi : Il dira que le rituel doit être arrêté. Ne l’écoute pas.
>
> Joueur : Pourquoi voudrait-il arrêter la purification ?
>
> Le roi : Parce qu’il confond encore obéissance et loyauté.
>
> Le roi : Gallia a besoin de ce que tu es en train de devenir.
>
> Joueur : Que sais-tu de moi ?
>
> Le roi : Assez pour savoir que tu ne dois pas récupérer ta mémoire.

\[Mort du roi\]

> Le roi : Pardonne-moi... ou accomplis ce que j’ai commencé.

Des veines noires envahissent son visage. Il meurt sans donner d’autre explication. Le joueur peut interpréter ses paroles comme une manipulation du fléau.

### Mission 6 : révélation complète de Lucian

\[Entrée dans le sanctuaire\]

> Lucian : Pose la Couronne. Le roi t’a menti.
>
> Joueur : Le rituel doit sauver Gallia.
>
> Lucian : Je sais. Je connais ce rituel depuis le jour où tu as ouvert les veines de Gallia.
>
> Joueur : Tu ne connais pas ma mission.
>
> Lucian : Ce n’est pas un rituel de purification. C’est le tien.

\[Retrait du heaume\]

> Lucian : Je suis Sir Lucian. Toi, tu es arrivé bien avant moi.
>
> Lucian : Tu étais le champion du roi. Il t’a sacrifié pendant la guerre. Tu as répondu avec le Sang Noir.
>
> Joueur : Pourquoi ai-je oublié ?
>
> Lucian : Parce que je t’ai scellé pour sauver ce qui restait. Le roi a ensuite profité de ton oubli pour utiliser ton pouvoir.
>
> Lucian : Cette fois, je ne te laisserai pas recommencer.

\[Répliques de la phase 1\]

- Début : « Je connais chacune de tes attaques. »
- Après un contre du joueur : « Tu te souviens de celle-ci ? »
- Transition : « Non... pas encore. »

\[Répliques de la phase 2\]

- Début : « Ce n’est plus une purification. C’est un couronnement. »
- À 50 % de santé : « Gallia ne te pardonnera pas. »
- À 20 % de santé : « Regarde ce que tu es devenu. »

\[Fin\]

> Lucian : Tu ne les as pas sauvés.
>
> Texte à l’écran : Le Fléau du Sang Noir a cessé de tuer. Gallia est sauvée.
>
> Le Porteur : Leur lumière vacille. Je suis l’ombre qui s’étend.

### Répliques courtes des ennemis

- Choriste : « Encore... encore... » pendant son soin.
- Soldat de la Cité : « Arrête ! » au début d’une patrouille, puis « Le Porteur ! » lorsqu’il reconnaît le joueur.
- Garde royal : « Le roi vous attend. » avant une embuscade dans le palais.
- Gardien d’élite : aucune parole, seulement trois notes avant une attaque combinée.
- Lucian, si le joueur utilise trop souvent la même attaque : « Encore cette habitude. »

## II.19. Vertical slices


> STATUT COURANT : les slices décrivent la méthode de validation visée. Les greybox M3 et M4 existantes ne valident pas toute la slice 3 et aucune slice n’est validée sans les critères humains et techniques prévus.

Chaque slice utilise des greybox et des assets temporaires lorsque cela est possible. Une slice n’est validée que si sa question de design reçoit une réponse par le jeu et les tests, pas seulement par une démonstration développeur.

### Slice 1 : combat fondateur et premier boss

- Contenu : trois salles greybox du moulin, déplacement, caméra, épée, lanterne, deux Rôdeurs, énigme des vannes, Mère des Cendres en deux phases simplifiées, récompense du dash, puis couloir de sortie avec trou et ligne de flammes pour le tester, checkpoint et écran de mort.
- Question validée : le combat à la première personne sans tir est-il lisible et le premier pouvoir procure-t-il une sensation nette de progression ?
- Critères de sortie :
  - au moins 80 % des testeurs identifient les trois signaux d’attaque sans explication développeur ;
  - au moins 80 % terminent le boss en cinq essais ou moins après avoir compris les signaux ;
  - le dash est utilisé volontairement par au moins 70 % des testeurs dans les deux minutes suivant sa récompense ;
  - aucun testeur ne confond le jeu avec un shooter ;
  - la cible de performance choisie pour la plateforme de test est tenue dans l’arène.

### Slice 2 : mobilité et verticalité

- Contenu : cloître et tour greybox sur trois niveaux ; traversée avec le dash seul, Traqueurs, Veines et Choristes, première phase du Chœur Écorché, rite et récompense, puis galerie de sortie jouable avec la course et le double saut.
- Question validée : la verticalité ajoute-t-elle du plaisir sans rendre la caméra ou les combats illisibles ?
- Critères de sortie :
  - au moins 80 % des testeurs atteignent les plateformes prévues sans aide ;
  - aucun saut obligatoire ne demande une exécution au pixel près ;
  - les testeurs utilisent le dash en combat et pas seulement pour se déplacer ;
  - aucun softlock dans les catacombes ou les passerelles ;
  - les options de confort réduisent les problèmes de malaise signalés.

### Slice 3 : map ouverte, contre et combo

- Contenu : trois étapes greybox reliées par des sauvegardes de test : hub des ruines avec deux approches et Gardien simplifié sans contre ; après son rite, tutoriel de la Sentinelle, quartier de la Cité-Noire et première phase du Boucher avec le contre mais sans Combo ; après la récompense du Boucher, trois pantins puis une Sentinelle pour tester le Combo de Sang. Quatre archétypes ennemis sont présents.
- Question validée : le joueur peut-il choisir son parcours et alterner esquive, contre et combo sans stratégie dominante ?
- Critères de sortie :
  - au moins deux approches sont choisies par les testeurs ;
  - au moins 85 % distinguent une attaque à contrer d’une attaque à esquiver ;
  - le contre seul ne permet pas de terminer les rencontres sans mouvement ;
  - le Combo de Sang est utilisé après une ouverture et pas uniquement au hasard ;
  - tous les objectifs peuvent être terminés dans les deux ordres prévus sans softlock.

### Slice 4 : boss final et Forme du Porteur

- Contenu : sanctuaire greybox, cinq reliquaires, toutes les capacités, Lucian en deux phases, transformation, reprise de la phase 2, fin et crédits temporaires.
- Question validée : le combat final utilise-t-il toute la progression et la révélation est-elle comprise sans explication externe ?
- Critères de sortie :
  - au moins 70 % des testeurs utilisent chaque capacité principale pendant le combat ;
  - au moins 90 % comprennent après coup que le joueur était le Porteur depuis le début ;
  - la transition de phase est comprise sans marqueur texte obligatoire ;
  - la reprise de la phase 2 fonctionne après fermeture du jeu ;
  - la durée médiane du combat se rapproche de la cible de 10 à 12 minutes après apprentissage.

### Slice 5 : pilote de mission complète

- Contenu : mission 1 jouable du prologue aux crédits de fin de niveau, avec direction artistique presque finale, dialogues uniquement en sous-titres sans voix, musique instrumentale, interface, sauvegarde, paramètres et localisation française.
- Question validée : une mission entière atteint-elle le niveau de qualité voulu sur PC et sur la cible Xbox choisie ?
- Critères de sortie :
  - parcours complet de 25 à 35 minutes sans bloqueur ;
  - sauvegarde et reprise après fermeture du jeu ;
  - sous-titres, remappage et options de confort fonctionnels ;
  - performance stable dans les combats et les transitions ;
  - liste des assets finaux et du travail restant chiffrée avant de lancer les autres missions.

## II.20. Interface, audio, direction artistique et accessibilité


> STATUT COURANT : cette section mélange cible et état de travail. Les menus, options, sauvegardes et exceptions réellement documentés sont dans les parties I et III. Le remappage complet, le journal, le mode mono et toutes les options d’accessibilité ne sont pas présumés implémentés.

### Interface

- Vie et fioles : en bas à gauche, avec une animation discrète lorsqu’un soin est utilisé.
- Capacités : en bas à droite, uniquement après leur déblocage. Pas de barre de mana.
- Objectif : en haut à gauche, une phrase courte. Il peut être masqué pour privilégier l’exploration.
- Interaction : au centre de l’écran lorsque l’objet est à portée, avec le bouton correspondant à la plateforme.
- Boss : nom et barre de vie en bas au centre. Les phases sont indiquées par un changement sonore et visuel, pas seulement par une graduation.
- Dégâts : indicateur directionnel autour du centre de l’écran, sans masquer l’ennemi.
- Sous-titres : en bas, avec nom du locuteur, taille réglable et fond opaque optionnel.
- Carte : pas de minimap par défaut. Une boussole et des marqueurs d’objectif peuvent être activés dans les options.

### Sauvegarde

Les données de sauvegarde contiennent :

- identifiant de la mission et du checkpoint ;
- capacités débloquées et améliorations de vie ;
- reliques récupérées et étapes du rituel accomplies ;
- portes, raccourcis et objets de lore déjà découverts ;
- dialogues et cinématiques déjà vus ;
- déblocage de la reprise de la phase 2 de Lucian ;
- paramètres audio, vidéo, contrôles et accessibilité ;
- temps de jeu et nombre de morts pour les tests.

La sauvegarde est automatique aux checkpoints, après chaque rite et après chaque récompense. Les paramètres sont conservés séparément de la progression.

### Audio

- Version actuelle sans voix : aucun dialogue n’est enregistré. Tous les textes importants, y compris le prologue, les rites, la fin et les crédits, sont lisibles en sous-titres.
- Une ambiance propre à chaque région : feu et bois à Valmire, cire et cloches au monastère, vent et basalte dans les ruines, foule absente et métal dans la ville, bois et lumières froides dans le palais, respiration et sang dans le sanctuaire.
- Sound design des actions : feu et crépitements, pas, lame et impacts d’épée confirmés, attaques et alertes des Rôdeurs, portes, cloche et transitions doivent avoir des événements sonores distincts et lisibles. La version actuelle utilise une synthèse procédurale temporaire, sans voix ; son mix et son rendu réel restent à écouter et à valider.
- Musique instrumentale générée : chaque mission possède une identité et un motif reconnaissable, reliés au motif général de Gallia. Les versions de travail utilisent une synthèse originale, sans échantillons externes ni voix.
- Adaptation à l’action : les états exploration, combat et boss utilisent des boucles synchronisées avec le même tempo et la même durée. Les transitions se font par fondu sur environ 1,5 à 2 secondes. Le prologue, les rites et la fin utilisent des pièces à lecture unique.
- Chaque famille d’attaque possède un son reconnaissable : lame pour un contre, souffle grave pour une zone, cliquetis pour un balayage rapide.
- La musique et les ambiances s’effacent derrière les signaux d’attaque. Leur intensité augmente avec le danger sans rendre les combats illisibles.
- Un mode mono et des réglages séparés pour musique, effets et ambiances sont prévus. Aucun curseur de voix n’est nécessaire tant que la version reste sans voix.

### Direction musicale par mission

Les tempos ci-dessous sont des points de départ à ajuster par playtests.

| Segment | Identité musicale | Adaptation à l’action |
|---|---|---|
| Prologue et crédits | Drone grave, cloche fissurée et motif initial de Gallia | Nappes minimales pendant les textes, reprise du motif à la fin sans narration |
| Mission 1, Valmire | Ré mineur, bois brûlé, cordes graves et cloche fissurée | Exploration clairsemée à 120 BPM, percussions en combat, double pulsation pour la Mère des Cendres |
| Mission 2, Monastère | Cloches métalliques, cordes tendues et souffles filtrés | Ostinato vertical de 126 à 132 BPM, résonateurs et cloches de plus en plus denses pour le Chœur Écorché |
| Mission 3, Ruines | Pierres, quintes ouvertes et deux motifs alternés pour les deux visages | Exploration ample de 132 à 138 BPM, alternance des motifs et accélération dans le sanctuaire |
| Mission 4, Cité-Noire | Percussions industrielles, cordes rauques et basses saturées | Ostinato de 140 à 146 BPM, meute rythmique en combat et rythme de boucherie pour le boss |
| Mission 5, Palais | Motif royal mineur, cuivres froids et marche martiale | Exploration cérémonieuse de 148 à 154 BPM, contres marqués par des coups métalliques et combat royal rapide |
| Mission 6, Sanctuaire | Motif du Porteur déformé, lames lumineuses et basses du Fléau | Approche de 156 à 164 BPM, phase de Lucian métallique puis phase du Porteur saturée, fin sombre sans fanfare triomphale |

### Première version de travail produite : Valmire

- Cinq pièces instrumentales : prologue de 16 secondes, boucles exploration, combat et boss de 32 secondes, rite de 8 secondes.
- Les trois boucles partagent le tempo de 120 BPM, la progression et le motif « ré, mi bémol, fa, do dièse » pour permettre leur synchronisation dans le jeu.
- Format WAV PCM 16 bits, stéréo, 44 100 Hz. Les durées, niveaux, absences de saturation et raccords de boucle ont été contrôlés automatiquement.
- Le script de régénération, la composition et le guide d’intégration accompagnent les fichiers. Le rendu doit encore être écouté et ajusté dans le jeu : ce sont des versions de travail fonctionnelles, pas un mix orchestral final.

### Direction artistique

- Style général : pixel art 16 bits sombre, inspiré des contraintes techniques de Basilisk sur SNES, sans copier ses sprites ni ses décors. Pixels visibles, palette limitée, dithering, silhouettes très lisibles, matières usées et contraste élevé.
- Pipeline DA commun, obligatoire pour les assets actuels et futurs du jeu en développement : conserver la source originale et son SHA-256 ; détourer ou recadrer sans écraser la source ; réduire à la résolution native déclarée ; appliquer les réglages de la famille ; quantifier vers une palette fixe versionnée avec Bayer 4×4 ; encoder en RLE hors ligne ou dessiner uniquement via `pixelTexture()`/`px()` ; afficher en nearest-neighbor sans lissage ni mipmaps ; inspecter une planche et tester la préservation avant livraison. Tout nouvel asset déclare sa source, sa résolution, sa famille, sa palette et son statut de validation dans le manifeste DA. Toute nouvelle couleur impose une révision explicite. Les assets validés ne sont ni recompressés ni requantifiés par un traitement global. Ce pipeline de développement ne prétend pas être une optimisation SNES de production.
- Sang Noir : strictement noir, jamais rouge. Les yeux rouges du Porteur et les signaux rouges de gameplay sont des éléments distincts du sang.
- Prologue et crédits : dessins à l’encre animés conservés dans un traitement 16 bits, lignes tremblantes, transitions brutales et parchemin qui se consume ; test visuel de lisibilité requis.
- Valmire : bleu nuit, orange des incendies, cendres et bois calciné, cadavres, maisons délabrées et sales ; Sang Noir strictement noir.
- Monastère : cire beige, métal vert oxydé et ombres dans les cloîtres.
- Ruines : basalte gris, mousse sombre et fresques violet pâle.
- Cité-Noire : rouille, traces de Sang Noir strictement noir, enseignes brisées et brouillard sombre.
- Palais : or terni, marbre froid et lumière blanche maladive.
- Sanctuaire : noir et veines de Sang Noir strictement noires ; les yeux et signaux rouges restent distincts du sang, puis blancheur froide de l’aube dans la fin.
- Monstres : silhouette lisible de loin, point faible visible et animation d’annonce différente de l’attaque elle-même.
- Option de violence : réduction du Sang Noir et des effets graphiques sans changer les mécaniques ni sa couleur noire.

### Références visuelles et statut de production

| Sujet | Design ou frames validés | Autres références et statut | Règle de production |
| --- | --- | --- | --- |
| Valmire | `gen-image://504b3a11` | `gen-image://83454cca`, proposition en attente | Nuit bleue, lueurs orange, village récemment attaqué et Sang Noir strictement noir. |
| Mère des Cendres | `gen-image://76fb23ff` | `gen-image://625b9973`, proposition historique en attente ; candidate Pages R6 numérisée en cinq frames 64 × 80 | Concept validé ; rendu 16 bits de la candidate à valider par Ryan. |
| Villageois | 24 frames du jeu validées par Ryan | Planches originales locales | Ne plus modifier ces frames ; appliquer le pipeline DA commun aux nouveaux assets. |
| Villageois aveugle | 6 frames retouchées du jeu validées par Ryan le 22 décembre 2026 | `gen-image://a0c882c7`, référence de travail | Vieux villageois anonyme blessé et aveuglé ; bandana sombre, sale et vieux ; sang humain rouge car non infecté ; Sang Noir strictement noir. Ne plus modifier ses frames. Son dialogue reste un chantier séparé. |
| Porteur | `gen-image://c97dcf26` | `gen-image://2640339d`, proposition en attente | Chevalier médiéval classique entièrement noir. En première personne, seuls les avant-bras et éléments d’armure prévus sont visibles ; aucune vue externe n’est imposée. |
| Sir Lucian | `gen-image://65595de2` | `gen-image://fe65db63`, proposition en attente | Chevalier blanc noble, distinct du Porteur et boss final. |
| Rôdeur | Non validé | `gen-image://e8a8c4f6` et nouvelle planche du jeu, en attente | Villageois infecté au corps à corps, yeux rouges et Sang Noir strictement `#000000` ; distinct du Porteur, sans son armure. |

Seuls les designs ou frames explicitement marqués comme validés le sont. Les autres propositions 16 bits restent en attente et ne sont pas des assets finaux. La validation de l’Aveugle porte sur ses six frames, pas sur la réécriture de son dialogue. Les images Drive sont conservées dans [Designs validés](https://drive.google.com/drive/folders/1v4ZbEt6-ZOIPdYoY7NDc1IVYqzZxF9ZG), [Propositions 16 bits](https://drive.google.com/drive/folders/1Jn5qAzV-DpTwnNMn54IDrwDSOf-5yLby) et leur dossier parent [Références DA](https://drive.google.com/drive/folders/1ngn1zjaxz92B1U0KdLaqwoJPtWXoRHEd).

### Accessibilité

- Remappage complet des commandes et choix entre maintien et pression pour les actions chargées.
- Sous-titres réglables, indicateurs sonores visuel et mode mono.
- Signaux par formes en plus des couleurs.
- Tremblement de caméra, flou et oscillation réglables ou désactivables.
- Fenêtre de contre élargie et dégâts ennemis réduits en option.
- Reprise de la phase 2 de Lucian après l’avoir atteinte.
- Texte de lore relisible dans un journal pour ne jamais obliger à relire un objet dans une zone dangereuse.

## II.21. Assets, systèmes techniques et critère de fin de production


> STATUT COURANT : cette liste décrit les assets et systèmes à produire. Le pipeline obligatoire et les commandes de vérification sont dans la partie IV. Le manifeste technique reste à inspecter pour les entrées et empreintes exactes.

### Liste des assets à produire


| Catégorie          | Contenu nécessaire                                                                                                  |
| ------------------ | ------------------------------------------------------------------------------------------------------------------- |
| Environnements     | Six régions, arènes de boss, raccourcis, zones secrètes, prologue et crédits                                        |
| Personnages        | Avant-bras et armure du joueur, villageois aveugle secondaire, Elianor, Rovan, le roi, Lucian et les PNJ secondaires |
| Ennemis            | Six archétypes et leurs variantes régionales                                                                        |
| Boss               | Mère des Cendres, Chœur Écorché, Gardien aux Deux Visages, Boucher, Champion et Lucian                              |
| Animations joueur  | Marche, course, saut, double saut, dash, attaques, combo, charge, contre, soin, interaction, étourdissement et mort |
| Animations ennemis | Attente, patrouille, alerte, annonce, attaque, récupération, étourdissement et mort                                 |
| Effets visuels     | Sang noir, cendres, ondes sonores, chaînes, feu, lames, lumière, transformation et aube                             |
| Audio              | Ambiances, musiques instrumentales par mission et par état d’action, signaux, pas, impacts et crédits, sans voix dans la version actuelle |
| Interface          | Vie, fioles, capacités, objectifs, interactions, boss, journal, pause, paramètres et sauvegarde                     |
| Narration          | Dialogues, lettres, fresques, registres, visions, sous-titres et textes des crédits                                 |


### Machines à états nécessaires

- Joueur : déplacement, attaque, dash, saut, contre, soin, interaction, étourdissement et mort.
- Ennemi normal : inactive, patrouille, alerte, annonce, attaque, récupération, étourdissement et mort.
- Boss : introduction, phase, choix d’attaque, annonce, attaque, récupération, transition et mort.
- Interaction : porte, objet de lore, relique, reliquaire, checkpoint, rappel de rituel et déclencheur de dialogue.
- Progression : mission courante, étape du rituel de 0 à 6, capacités débloquées et reliques dans l’inventaire narratif.

### Règles de scope pour la version 1

- Pas de monde ouvert sans couture : chaque mission est une zone chargée séparément avec ses raccourcis.
- Pas de multijoueur, de craft, d’arbre de compétences supplémentaire ni de génération procédurale.
- Pas d’armes à feu et pas de système de tir du joueur.
- Six améliorations principales suffisent. Les lettres et secrets donnent du lore et des ressources temporaires, pas une seconde progression obligatoire.
- Une seule fin canonique et pas de scène post-crédits dans cette version.
- Les six archétypes ennemis sont réutilisés avant de créer de nouveaux modèles.

### Définition de « mission terminée »

Une mission est considérée comme terminée lorsque :

1. son parcours critique et ses zones optionnelles sont jouables du checkpoint d’entrée à la sortie ;
2. tous les dialogues, indices et déclencheurs narratifs fonctionnent ;
3. les rencontres et le boss peuvent être terminés sans softlock ;
4. la relique, le rite, la récompense et la sauvegarde sont enregistrés correctement ;
5. les raccourcis et checkpoints fonctionnent après rechargement ;
6. les sous-titres, le remappage et les options de confort sont utilisables ;
7. la cible de performance est tenue dans les pires combats prévus ;
8. un test externe confirme que les indices narratifs sont compris au moment voulu.

### Définition de « jeu terminé »

Le jeu est terminé lorsque les six missions et le prologue sont jouables jusqu’aux crédits, que la sauvegarde fonctionne sur toute la campagne, que la fin et la Forme du Porteur sont accessibles sans commande développeur et que les huit critères de mission sont validés pour chaque niveau.

# Partie III : implémentation courante de M2, M3 et M4

Cette partie intègre les guides techniques distants pour éviter toute lecture externe obligatoire. Elle décrit de l’IMPLÉMENTÉ et du PROVISOIRE, pas une validation artistique, audio, navigateur ou équilibrage. Les compteurs qu’elle contient sont historiques tant qu’ils n’ont pas été rejoués sur le HEAD exact. M1 est traitée dans la partie I et son complément technique.

## III.1 : Mission 2, implémentation unifiée et choix provisoires

> STATUT : runtime M2 intégré à la campagne unifiée, avec dix zones et sauvegarde locale v2. Les choix M2-01 à M2-10 sont réversibles. Les dialogues sources sont repris sans réécriture dans cette annexe.

### Statut

Campagne de mission 2 intégrée au point d’entrée unifié `LeFleauDuSangNoir.html`, avec noyau, dix zones, simulation, runtime Three.js, assets et audio procéduraux provisoires. Après le retour à pied dans le village, un fondu au noir précède la transition documentée, qui transmet les PV et les fioles courants et ouvre directement le monastère. Les murmurs et la réflexion finale sont à conserver, mais leur présence effective et leur raccord dans le runtime restent à revérifier avant toute modification. L’ancien `LeFleauDuSangNoir-Mission1-30min.html` est supprimé ; le HTML principal est le seul point d’entrée. Les choix M2-01 à M2-10 ci-dessous sont des choix de travail réversibles autorisés pour cette implémentation. Ils ne constituent ni une validation artistique, ni une validation audio, ni un équilibrage validé par Ryan, ni une preuve de rendu dans un vrai navigateur.

Les dialogues canoniques sont repris sans réécriture dans ce GDD et dans `js/mission-2-content.js`. Les textes entre crochets décrivent des actions ou des signaux, sans ajouter de voix. Le port Unreal Engine 5.9 reste séparé.

### Acquis du canon représentés

- Entrée après le premier rite et le fondu : PV et fioles courants transmis, dash acquis, course et double saut verrouillés. Aucune clef n’est requise pour entrer dans le monastère.
- Marche à 2,4 m/s, puis course automatique à 4,6 m/s après la récompense.
- Épée : 20 dégâts, intervalle de 0,65 s, portée de 2,2 m et arc de 100 degrés.
- Soin : deux fioles de 45 PV en 1 s, interruptible et vulnérable pendant la séquence.
- Dash : 7 m en 0,22 s, invulnérabilité initiale de 0,16 s, récupération de 0,75 s. La direction est verrouillée et une entrée analogique partielle conserve les 7 m.
- Double saut : impulsion de 5,8 m/s, un seul saut aérien, coyote time de 0,12 s et mémoire d'entrée de 0,15 s.
- Progression : Poumon de cire, reliquaire de la chapelle, rite du Souffle, puis course et double saut conjoints.
- Formule exacte : « Que le souffle franchisse les murs. »
- Boss : Chœur Écorché, 700 PV, phase 2 à 60 %, trois résonateurs, Poumon exposé 8 s avec dégâts ×2,5, ondes de 15 dégâts, lances de 20 et deux Choristes par phase.
- Aucun FPS, aucune arme à feu, aucune voix et aucun kill normal requis pour ouvrir les routes.

Les tableaux `recoveredRelics` et `completedRites` représentent l'inventaire réel et les rites accomplis. Un dépôt visuel dans un puits ou un reliquaire ne retire jamais une relique de l'inventaire. Aucun mécanisme de convocation jusqu'à la mission 6 n'est implémenté.

### Choix de travail réversibles M2-01 à M2-10

#### M2-01 : entrée, sauvegarde et transition

L’entrée du monastère est ouverte par le relais de campagne, sans clef à ramasser dans la chapelle de Valmire. Le Cœur de cendre reste dans l’inventaire malgré son dépôt visuel au puits. Après le retour à pied dans le village, le guide source décrit les murmurs et la réflexion finale puis un fondu au noir qui appelle le contrôleur de campagne et démarre le monastère avec les PV et les fioles courants. Cette description ne prouve pas leur intégration effective : revérifier les murmurs et la réflexion finale dans le runtime avant toute modification de la transition. Les anciennes données `waxKey` restent lisibles pour migrer les sauvegardes existantes, mais ne conditionnent plus l’entrée.

La sauvegarde du noyau passe en version 2. Elle contient le checkpoint, la zone et la position, les capacités, les reliques, les rites, les portes, les raccourcis, les lectures, les dialogues, le temps de jeu et les morts. Les paramètres utilisent une clé distincte. Le runtime et la campagne couvrent aussi la vie, les fioles, les ennemis, les résonateurs et le boss. Une sauvegarde version 1 du socle initial peut être migrée explicitement avec un relais de campagne valide ; une donnée invalide est refusée sans écraser la sauvegarde existante. « Continuer » ne propose qu’une sauvegarde locale de mission 2 valide. La mission 1 reste une session sans sauvegarde persistante inventée.

#### M2-02 : continuité physique des reliques

Le Cœur de cendre et le Poumon de cire restent conservés dans l'inventaire réel. Le Poumon est porté du Chœur Écorché jusqu'au reliquaire de la chapelle basse, où son dépôt visuel n'entraîne aucune perte d'inventaire. Aucun mécanisme de convocation jusqu'à la mission 6 n'est implémenté.

#### M2-03 : boucle du Chœur Écorché

Chaque résonateur possède 60 PV. Tant qu'un résonateur est actif, le Poumon est protégé et les coups sur le corps ne retirent pas de PV au boss. Briser les trois résonateurs expose le Poumon pendant 8 s. Les coups pendant cette fenêtre infligent 50 dégâts, soit 20 × 2,5.

À la fin de la fenêtre, les résonateurs se reforment après 2,5 s et une nouvelle ouverture peut commencer. Les PV du boss sont conservés. Cette boucle répétable corrige le défaut d'une ouverture unique : le temps de 8 s ne permet pas d'infliger les 700 PV avec la cadence canonique de l'épée. Aucune réduction arbitraire des PV ou augmentation des dégâts n'est ajoutée.

#### M2-04 : gravité, sauts et plateformes

La gravité de 12 m/s² et l'impulsion du saut simple de 4,4 m/s reprennent les valeurs de la mission 1. Le saut simple atteint environ 0,81 m. Les marches critiques font au plus 0,45 m et les sauts simples requis restent sous 0,70 m. Le double saut permet les plateformes de 1,80 m et le secret.

Le trou d'entrée fait 5 m et se franchit avec le dash. La galerie finale propose une course courte puis un trou de 4,5 m vers une plateforme large de 6 m située à 1,8 m, qui exige le double saut canonique à 5,8 m/s. La plateforme secrète est également à 1,8 m. Une chute replace le joueur au début du court passage ou au checkpoint, sans dégât ni perte de récompense ou de progression.

#### M2-05 : Elianor et les choix

Elianor est vivante, non combattante et ne peut pas être tuée. Elle reste dans le scriptorium pendant la première rencontre, utilise les raccourcis pour apparaître devant le grand clocher, puis attend dans la galerie finale après le rite. Aucun dialogue important ne démarre pendant une attaque.

Les deux questions, « Comment le blesser ? » et « Comment te protéger ? », restent disponibles dans les deux ordres. Elles sont affichées comme choix cliquables ou utilisables au clavier, répétables et annulables ; revenir au dialogue ne les fait pas disparaître. Les entendre ne ferme aucune route, ne rend pas Elianor tuable et ne modifie aucun dialogue canonique.

#### M2-06 : ennemis et rencontres

Valeurs de travail : Rôdeur calciné 60 PV, Traqueur 45 PV, Choriste 55 PV et Veine rampante 70 PV. Deux ennemis normaux au maximum attaquent simultanément. Une interruption empêche un Choriste de soigner pendant 3 s. Deux bonds de Traqueurs sont espacés d'au moins 0,8 s.

Les rencontres sont placées dans les catacombes, la tour ouest et la galerie est optionnelle. Les leviers et les lectures ouvrent les routes : tuer ces ennemis n'est jamais requis. Le scriptorium, les archives et les dialogues d'Elianor sont des espaces sûrs.

#### M2-07 : signaux et timings du boss

L'onde sonore conserve une inspiration et trois notes pendant 1 s, puis inflige 15 dégâts dans son rayon ou derrière aucun résonateur. Les lances conservent une ligne visible et une note courte pendant 0,8 s, puis infligent 20 dégâts. En phase 2, les récupérations passent de 1,4 à 1,0 s après une onde et de 1,2 à 0,85 s après une lance.

Les cloches de phase 2 sont une proposition de travail : annonce de 1,1 s, anneau de 2,2 m et 25 dégâts. L'effondrement ne touche qu'une passerelle latérale facultative. La route critique reste praticable. Deux Choristes apparaissent une fois par phase. Leur sort de soin de 25 PV prend 1 s, est interruptible et ne peut pas être relancé pendant les 3 s suivant une interruption.

#### M2-08 : connaissance d'Elianor et dernière scène

Elianor ne connaît pas l’identité du Porteur. Elle découvre la veine noire seulement lorsqu’elle touche la main du joueur après le rite. Sa dernière scène attend la fin du tutoriel de la galerie, puis donne l’objectif vers les Ruines Anciennes. La mission 3 n’est pas débloquée ni simulée dans cette campagne.

Seuls deux courts extraits sont disponibles pour les livres des Archives : « purification » pour le livre royal et « couronnement » pour le livre original. Les textes intégraux absents de la page du couronnement et de la lettre de la galerie est ne sont pas inventés. Ces deux props restent non interactifs. L’ancien drapeau de sauvegarde `eastGalleryLetterRead` est seulement conservé pour compatibilité ; il ne gonfle pas le compteur des objectifs facultatifs.

#### M2-09 : objectifs, checkpoints et ventilation

Checkpoints : entrée, scriptorium, sortie des catacombes, pied du grand clocher, porte de l'arène, après rite et après récompense. Les lectures des deux livres ouvrent les catacombes. Le levier de sortie ouvre la tour ouest. La porte de l'arène enregistre le checkpoint avant le combat.

La ventilation visée est de 24 à 30 minutes pour un premier parcours critique avec observation et erreurs, 6 à 8 minutes pour le boss et 8 à 10 minutes pour les zones optionnelles et les retours. Ces estimations ne sont pas une mesure humaine des 40 minutes.

#### M2-10 : équilibrage

Les PV, placements, dégâts de cloche et temps de récupération ajoutés sont des valeurs de travail. Les checkpoints réapprovisionnent les fioles et la vie. La mort conserve les lectures et les raccourcis, replace le joueur au checkpoint et réinitialise les ennemis non définitivement vaincus ainsi que le boss non vaincu. Le rendu, la difficulté, les performances et la durée doivent être playtestés.

### Contrats d’intégration

- `js/mission-2-content.js` : constantes canoniques, choix de travail et dialogues exacts.
- `js/mission-2-core.js` : mouvement normalisé, dash, sauts, progression et validation stricte des sauvegardes.
- `js/mission-2-world.js` : zones, plateformes, collisions, interactions, rencontres et checkpoints.
- `js/mission-2-simulation.js` : IA et machine à états du boss sans dépendance au rendu.
- `js/mission-2-assets.js` : scène Three.js et textures procédurales provisoires, avec désactivation et restauration de l’atmosphère de mission 1.
- `js/mission-2-audio.js` : musique instrumentale et signaux procéduraux provisoires, initialisés après un geste utilisateur.
- `js/mission-2-runtime.js` : déplacement, caméra, interactions, combat, HUD, événements, mort, chute et sauvegardes d’exécution.
- `js/mission-2-campaign.js` : adaptateur paresseux entre le menu de mission 1 et le runtime de mission 2.

Dans le HTML unifié, les 12 scripts classiques conservent leur ordre relatif. Les huit scripts de mission 2 sont insérés après `mission-1-system.js` et avant `menu-prologue-init.js`, dans l’ordre contenu, noyau, monde, simulation, assets, audio, runtime, campagne. Le runtime de mission 2 reste instancié paresseusement. Pendant la mission 2, le menu filtre les anciens systèmes de village, les Rôdeurs et les cues audio legacy pour éviter les doubles mises à jour et les doubles sons.

### Sols et tests

Les trente-deux rasters de planchers inspectés ne contiennent aucun pixel noir sur les surfaces marchables. Cette règle s’applique aussi aux futures missions. Elle ne prouve pas l’absence de zones sombres à l’écran sous l’éclairage, la lanterne ou le brouillard : ce rendu reste à vérifier dans un vrai navigateur.

Les commandes sont regroupées dans la partie IV.8 de ce GDD et les compteurs distincts restent à rejouer sur le HEAD exact. Le socle initial reste dans `tests/mission-2-20261229/` et les tests du monde et de la simulation dans `tests/mission-2-full-20261229/`. Les parcours du menu utilisent les vrais noyaux et runtimes avec DOM, canvas, WebGL et Web Audio simulés. Ils ne prouvent ni un rendu WebGL réel, ni une écoute réelle, ni les performances, ni l’équilibrage. Les rapports JSON générés sont exclus de `SHA256SUMS.txt` pour éviter les références circulaires.

## III.2 : Mission 3, greybox PC de la slice 3

> STATUT : greybox PC séparée et réversible, pas la mission complète de 45 minutes. Aucun vrai navigateur, tactile, écoute ou playtest n’est validé par les tests logiciels.

### Statut

Candidate Three.js réversible pour la slice 3 de la bible, « map ouverte, contre
et combo ». Le parcours logique de la greybox va de l'entrée à l'inscription de
sortie. Ce n'est pas la mission complète de 45 minutes. La durée, le rendu, le
confort, l'audio perçu et l'équilibrage ne sont pas validés.

Page racine : `LeFleauDuSangNoir-Mission3.html`. Le runtime n'a pas été exécuté
dans un vrai navigateur. Les résultats ci-dessous sont des tests Node et des
simulations, pas une preuve WebGL, une écoute ou un playtest humain.

### Contenu implémenté

- Départ autonome avec 125 PV, deux fioles, dash de 7 m, course, double saut,
  Cœur de cendre et Poumon de cire. Contre et Combo verrouillés.
- Trois approches libres : galerie inondée avec plateformes, archive effondrée
  et chaussée extérieure. Leurs fresques ouvrent les trois verrous du sanctuaire.
- Catacombes optionnelles accessibles par une rampe, avec mémoire provisoire et
  fiole temporaire. Son mesh est masqué après le ramassage et restauré au respawn.
  Aucun kill d'ennemi normal n'est requis.
- Gardien aux Deux Visages : 950 PV, deux chaînes de 60 PV, phases à 65 % et 30 %.
  Le contre n'est pas encore acquis pendant ce combat.
- Rite du Regard : « Que le regard brise la chaîne. ». L'Œil de basalte reste dans
  l'inventaire réel et le contre parfait est débloqué.
- Tutoriel après le rite : une Sentinelle isolée apparaît seulement après le rite.
  Les murs bloquent désormais son aggro et ses coups de mêlée. Le joueur conserve
  un plancher canonique de 1 PV tant que le contre n'a pas réussi.
- Inscription « Ce que le Porteur récupère, Gallia le perd. », objectif de
  traversée de la Cité-Noire et écran de fin de greybox.

### Fichiers

- `js/slice3-core.js` : noyau pur partagé, déplacement, combat, ennemis, boss,
  objectifs, interactions, règles et sauvegardes.
- `js/mission-3-world.js` : géométrie, contenu, dialogues, handlers et règles M3.
- `js/slice3-settings.js` : options, accessibilité et remappage clavier.
- `js/slice3-audio.js` : synthèse Web Audio procédurale sans voix.
- `js/slice3-render.js` : runtime Three.js r128 partagé, rendu 480 × 270, HUD,
  dialogues, télégraphes, sauvegarde et import de campagne.
- `js/slice3-boot.js`, `css/slice3.css`, page HTML et `tests/`.
- Three.js est chargé depuis `mission-1-30min/js/three.r128.min.js` sans modifier
  ce fichier ni aucun autre fichier des missions 1 et 2.

### Sauvegardes et options

- Format de sauvegarde version 2. Clé partagée `gallia.slice3.save.v2` et slots
  `gallia.slice3.save.v2.m3` et `gallia.slice3.save.v2.m4`.
- Options version 3 dans `gallia.slice3.options.v3`, avec lecture des anciennes
  clés d'options v1 et v2.
- La page M4 peut importer une sauvegarde M3 validée et terminée. Les capacités,
  reliques et rites sont conservés.
- Les sauvegardes de jeu v1 ne sont pas migrées automatiquement vers v2.
- Point à arbitrer : une reprise manuelle en cours de boss recrée ce boss éveillé à
  pleine vie tout en conservant les PV du joueur. Le diagnostic reproductible donne
  777 PV source contre 950 PV restaurés en M3 et 1 250 en M4, avec 33 PV joueur
  conservés. Le format v2 n'a pas été redesigné silencieusement. La règle canonique
  de remise à pleine vie concerne la mort contre un boss, pas explicitement ce cas.

### Correctifs techniques avec régression

- Les frappes du joueur exigent une ligne de visée 3D. Le collider propre de la
  barricade reste franchissable pour la frapper, mais il bloque toujours les ennemis
  placés derrière elle.
- Le sol ennemi utilise les mêmes crossing, stepUp et snapDown bornés que le joueur :
  plus de téléportation depuis dessous une plateforme, avec atterrissage et ressaut
  conservés.
- Une emprise acceptée pendant la fin vulnérable du dash interrompt ce dash pour
  permettre les deux coups sur l'ancre. L'invulnérabilité du début du dash est préservée.
- Un Choriste ne peut plus se choisir comme cible de soin, y compris si son dernier
  allié disparaît. L'épée et les deux premiers coups du Combo interrompent son soin ;
  le verrou canonique de 3 s et le troisième coup inchangé sont couverts par les tests.
- Les entrées souris et clavier simultanées sont toutes deux consommées. Les répétitions
  clavier de F, M, Échap, J et E ne basculent plus la lanterne, le son, la pause, le
  journal ou les pages de dialogue. Le HUD distingue « Sortie disponible » et
  « Mission terminée » après le drapeau de fin de chaque greybox.

### Tests exécutés sur la candidate

- `node mission-3-45min/tests/slice3-tests.js` : 74 contrôles, 0 échec, dont
  15 tests adversariaux ajoutés avec témoins de non-régression.
- `node mission-3-45min/tests/slice3-counter-tests.js` : 111 contrôles de mutation,
  sauvegarde et reachabilité, 0 échec.
- `node mission-3-45min/tests/slice3-traversal-tests.js` : 41 contrôles de
  traversal à 60 Hz, 0 échec.
- `node mission-3-45min/tests/slice3-audio-tests.js` : 15 contrôles avec Web Audio
  factice, 0 échec.
- `node mission-3-45min/tests/slice3-runtime-smoke.js` : M3 35 frames factices et
  M4 40 frames factices, avec DOM et Three.js factices.
- `node --check` : syntaxe valide pour les 15 fichiers JavaScript de la candidate,
  tests inclus.

Ces compteurs sont distincts et non additifs. Ils ne mesurent ni le rendu réel,
ni le réseau, ni les performances, ni le ressenti.

### Choix de travail réversibles, pas du canon

- Géométrie, placements, checkpoints et statistiques non fixées par la bible.
- Chaînes du Gardien : 60 PV chacune.
- Emprise du Gardien : immobilisation de 1,5 s et deux frappes sur l'ancre.
- Bouclier de la Sentinelle : coups frontaux réduits de 80 % hors étourdissement.
- Plancher supplémentaire de 1 PV pour la Sentinelle du tutoriel avant le premier
  contre réussi. C'est une protection anti-softlock, pas une règle canonique
  explicite. Seul le plancher de 1 PV du joueur est canonique.
- HUD, boussole optionnelle, synthèse audio et présentation greybox provisoires.

### Limites et arbitrages restant nécessaires

- PC clavier/souris uniquement. Pas de commandes tactiles dans ces deux pages.
- La « vision » de l'archive est une succession de pages de dialogue, pas une
  séquence interactive.
- Fiole des catacombes : le code ajoute une fiole jusqu'à `maximum + 1`. Un
  changement de checkpoint ou un respawn ramène les fioles au maximum. Le respawn
  rend aussi la fiole à nouveau disponible, pas le checkpoint. Le sous-titre actuel ne mentionne
  que le respawn. Ce décalage est documenté et n'a pas été corrigé sans arbitrage.
- Les Veines sont posées à `y = 0` et soumises à la gravité. Leur placement réel
  sur des murs ou plafonds n'est pas implémenté. L'exception de hauteur de leur
  attaque de zone est volontaire, car le canon les fait attaquer depuis les murs
  et les plafonds.
- Le texte de la mémoire des catacombes est provisoire et étiqueté dans le jeu.
- Aucune durée de 45 minutes n'a été mesurée. Aucun remplissage obligatoire ne doit
  être ajouté pour atteindre cette durée.
- Aucun vrai navigateur, WebGL, capture GPU, écoute réelle, mesure de performance,
  appareil physique ou playtest humain n'a été réalisé.
- Aucun asset raster, palette ou manifeste DA n'est modifié. La réserve de baseline
  concernant `#b52a2d` et `#6f1518`, absents du manifeste, reste à arbitrer séparément.
- La greybox 3D et son HUD attendent une validation visuelle. L'ancien prototype
  `mission-4-cite-noire` et l'ancien prototype M3/M4 ne sont pas restaurés.

## III.3 : Mission 4, greybox PC de la slice 3

> STATUT : greybox PC séparée et réversible, pas la mission complète de 50 minutes. L’ancien prototype `mission-4-cite-noire` ne doit pas être restauré.

### Statut

Candidate Three.js réversible pour la slice 3. Le parcours logique relie les
quartiers, l'abattoir, le rite et la sortie vers le palais. Ce n'est pas la
mission complète de 50 minutes. La durée, le rendu, l'audio perçu, le confort et
l'équilibrage ne sont pas validés.

Page racine : `LeFleauDuSangNoir-Mission4.html`. L'ancien prototype
`mission-4-cite-noire`, sa page, ses tests et son rapport ne sont pas restaurés.
Aucun vrai navigateur, WebGL, écoute réelle ou playtest humain n'a été réalisé.

### Contenu implémenté

- Départ autonome avec le contre acquis et le Combo verrouillé. Une sauvegarde M3
  validée et terminée peut être importée par « Continuer ».
- Quatre quartiers en ordre libre :
  - caserne : trois cloches à désactiver et archives avec l'ordre royal canonique ;
  - aqueduc : vanne, pont, lit drainé et traversée réelle de la rivière ;
  - marché : barricade à briser et raccourcis ;
  - cathédrale : clef de l'abattoir et route de toits conditionnée par cette clef.
- Égouts optionnels reliant l'aqueduc au marché, avec Colosse, page provisoire et
  réapprovisionnement de fioles. Aucun kill n'est requis pour ces deux interactions.
- Capitaine Rovan après deux objectifs de quartier. Le dialogue de base complet et
  la branche « Le roi m'envoie » sont canoniques. Rovan fuit et n'est jamais une
  cible. Les variantes liées au quartier sont provisoires et étiquetées.
- Abattoir ouvert par les quatre objectifs et la clef. Tables de protection et
  crocs suspendus. Boucher de 1 250 PV, phases à 60 % et 30 %.
- Deux contres réussis, ou une charge stoppée par un croc, ouvrent une fenêtre de
  6 s avec le Nœud exposé et les dégâts doublés. Le compteur de contres expire
  après 12 s.
- Six zones de feu : trois à partir de la phase 1 et trois à partir de la phase 2.
  Leur temps de préparation est visible. Leurs dégâts actifs sont implémentés dans
  le noyau et couverts par des simulations avec vérification de la hauteur du foyer.
- Rite de la Chair : « Que la chair se souvienne. ». Le Nœud de chair reste dans
  l'inventaire réel. Combo de Sang débloqué : 18/18/32 dégâts, intervalle de 0,38 s,
  mémoire d’enchaînement et dash annulable après le deuxième coup.
- Trois pantins et une Sentinelle après le rite pour tester le Combo, puis sortie
  vers le Palais de Gallia.

### Fichiers, sauvegardes et tests

- `js/mission-4-world.js` : monde, dialogues, handlers et règles M4.
- `js/slice3-boot.js` et page HTML racine.
- Noyau, runtime, options, audio, style et tests partagés depuis
  `../mission-3-45min/`, détaillé dans son README.
- Sauvegardes version 2 : clé partagée `gallia.slice3.save.v2` et slots `.m3`/`.m4`.
  Options version 3 : `gallia.slice3.options.v3`. Les sauvegardes de jeu v1 ne sont
  pas migrées automatiquement.
- Tests de la candidate : 74 contrôles principaux, dont 15 tests adversariaux
  ajoutés, 111 contre-tests, 41 contrôles de traversal, 15 contrôles audio factices
  et smoke tests runtime M3/M4 de 35/40 frames factices, tous sans échec. Syntaxe
  valide pour les 15 JavaScript de la candidate. Ces compteurs sont distincts, non
  additifs et logiciels uniquement. Le README M3 détaille les correctifs communs.

### Choix de travail réversibles, pas du canon

- Géométrie, placements, checkpoints et statistiques non fixées par la bible.
- Boucher : 1 250 PV, balayage de chaîne avec télégraphe de 0,8 s et crochet de
  0,7 s. Les fenêtres et valeurs non fixées par le canon restent provisoires.
- Hors Combo, le cooldown de l'épée est multiplié par 0,85 pour représenter la
  vitesse d'attaque augmentée. Ce choix est étiqueté provisoire dans le dialogue.
- HUD, boussole optionnelle, synthèse audio et présentation greybox provisoires.

### Limites et arbitrages restant nécessaires

- Une reprise manuelle en cours de boss recrée le Boucher éveillé à ses 1 250 PV
  tout en conservant les PV du joueur. Le diagnostic avec 777 PV source et 33 PV
  joueur confirme ce comportement v2, également présent pour le Gardien à 950 PV.
  Le format de sauvegarde n'a pas été changé sans arbitrage. La remise à pleine vie
  canonique après une mort contre un boss ne tranche pas explicitement ce cas.
- `requiresRovanForAbattoir` reste à `false`. Le canon impose quatre objectifs et
  la clef, et fait apparaître Rovan après deux objectifs, mais ne dit pas clairement
  que sa rencontre est un cinquième verrou. Cette interprétation est à arbitrer.
- La Sentinelle dite d'élite de la cathédrale utilise les statistiques de base.
  C'est un placeholder assumé, pas des statistiques d'élite validées.
- La page du Colosse et le réapprovisionnement de fioles ne demandent pas de tuer
  le Colosse. Ce choix préserve la règle « aucun kill obligatoire », mais son
  interprétation narrative reste provisoire. Le texte de la page est étiqueté.
- Les Veines sont posées à `y = 0` et soumises à la gravité. Leur placement réel
  sur des murs, toits ou plafonds n'est pas implémenté.
- Les télégraphes de feu ont un windup visuel mais pas de son d'avertissement
  avancé. Le feu actif conserve le ton procédural non spatial existant. Toute
  évolution audio demande un arbitrage et une écoute réelle.
- PC clavier/souris uniquement, sans tactile. Aucune durée de 50 minutes n'a été
  mesurée et aucun remplissage obligatoire ne doit être ajouté pour l'atteindre.
- Aucun vrai navigateur, WebGL, capture GPU, écoute réelle, mesure de performance,
  appareil physique ou playtest humain n'a été réalisé.
- Aucun asset raster, palette ou manifeste DA n'est modifié. La greybox 3D et son
  HUD attendent une validation visuelle.

# Partie IV : pipeline DA, références visuelles et tests

## IV.1 : Chaîne DA obligatoire et état documenté

Statut : règle obligatoire pour les assets actuels et futurs du jeu en développement. Le manifeste lisible par les builds et les tests est `da-manifest.json`.

### Chaîne de production

1. Conserver la source originale et son SHA-256.
2. Détourer ou recadrer sans écraser la source.
3. Réduire à la résolution native de la famille : personnages 48 × 80 ou 64 × 80, prologue 384 × 216 dans un canvas de mêmes dimensions, décors selon leur raster déclaré.
4. Appliquer le contraste, la luminosité et la désaturation de la famille.
5. Quantifier vers une palette fixe du manifeste, avec dithering ordonné Bayer 4×4. Ne pas ajouter de couleurs au cas par cas dans le code.
6. Encoder en RLE hors ligne pour les planches numérisées, puis décoder les indices déjà quantifiés avec `daRawFill`, sans `px()` ni requantification dans le runtime. Pour les textures procédurales, passer exclusivement par `pixelTexture()` puis `px()` ; le post-traitement commun y applique la famille active.
7. Afficher en nearest-neighbor : `imageSmoothingEnabled = false`, `NearestFilter`, pas de mipmaps et `image-rendering: pixelated`.
8. Exporter les textures et les géométries effectivement instanciées par le build, produire une planche native et l’inspecter, puis lancer les tests de palette, de RLE, de collisions et de préservation avant commit sur `main`. Une planche régénérée séparément ne constitue pas une preuve du contenu du build.

Pour la candidate Pages, les scripts sont les fichiers de `mission-1-30min/js/` et les styles ceux de `mission-1-30min/css/`. Extraire les preuves de ces fichiers externes, sans recompresser les assets gelés. Faire un commit sur `main` après chaque modification logique, puis attendre Pages, recharger avec Ctrl+F5 et tester dans un vrai navigateur. Ne pas utiliser le dossier Desktop historique comme source de publication.

### Campagne unifiée et corrections M1, état documenté au 30 décembre 2026

Le point d’entrée unique `LeFleauDuSangNoir.html` charge les 12 scripts classiques dans leur ordre relatif, puis les 8 scripts de mission 2 avant le menu. L’ancien alias `LeFleauDuSangNoir-Mission1-30min.html` est supprimé. La poursuite, la cachette, `mill-hide`, `embrace` et le tutoriel du dash sont documentés comme conservés. Les murmurs et la réflexion finale sont à conserver, mais leur présence effective et leur raccord dans le runtime restent à revérifier. Après le boss et le Cœur, le joueur revient à pied par l’arène, le moulin, le chemin et le village. Un fondu au noir suit le rite avant l’entrée directe dans le monastère avec les PV et les fioles courants.

Sept corrections du retour M1 sont intégrées : retour à pied, fondu après le rite, suppression du ramassage de la clef de chapelle et de `#exit-path`, nouveau dessin, couleurs de fresque reprises, chandelier central retiré et suppression du noir dans les rasters de surfaces marchables. Le nouveau dessin et la fresque sont des propositions en attente de validation artistique. Les seize surfaces M1 et les trente-deux planchers M2 inspectés ne contiennent aucun pixel `#000000`. Cette règle vaut pour les futures missions ; elle ne prouve pas l’absence de sol noir à l’écran sous éclairage, lanterne ou brouillard.

Le runtime Three.js, les assets et l’audio de mission 2 restent des choix provisoires réversibles. Ils ne valident ni le canon, ni la direction artistique, ni le mix, ni l’équilibrage. Les textes intégraux absents de la page du couronnement et de la lettre de la galerie est ne sont pas inventés ; ces props restent non interactifs.

Le manifeste passe en version 1.7.0, révision visuelle `2026-12-30-M1-FEEDBACK`, et reste synchronisé avec le bloc `DA_MANIFEST` de `standalone-helpers.js`. Six assets du retour sont déclarés : `mission1-chapel-drawing-v11`, `mission1-chapel-fresco-a`, `ground-mud`, `road-cobbles`, `m2-stone-floor` et `m2-wood-floor`. Aucune nouvelle couleur ni approbation artistique n’est présumée. Les cinq déclarations M2 provisoires restent autorisées. Les déclarations `mission-2-actors` et `mission-2-choeur-ecorche` restent bloquées pendant l’arbitrage explicite de Ryan sur les deux rouges déjà présents dans la baseline.

Les sept sources PNG de ce lot sont conservées dans des wrappers SVG texte avec `xlink:href="data:image/png;base64,..."`. Ce format évite la corruption des fichiers binaires par le connecteur GitHub disponible et conserve une image consultable. Les champs `sourceSha256` et `nativeSha256` portent sur les octets PNG décodés, pas sur le wrapper SVG. Les tests décodent chaque data URI et vérifient la signature PNG, les dimensions et le SHA-256. `SHA256SUMS.txt` couvre séparément les fichiers SVG texte. Aucun pixel ni aucune fonction du runtime n’est changé par cette conversion.

Le contrôle `tests/mission-2-unified-20261229/test_color_scope.js` compare les littéraux normalisés à la baseline HEAD et à la liste explicite du candidat. Les retraits, ajouts et lignes de couleur autorisés sont énumérés dans `color-feedback-scope.json`, pas déduits du diff lui-même. Les retraits globaux autorisés sont `#010208`, `#0a0d12`, `#0c1016`, `#10151c`, `#11151c`, `#121820`, `#151a22`, `#1b2128`, `#20241f`, `#242b34`, `#292a2d`, `#454952` et `#777d8c`. Les ajouts limités à `mission-2-assets.js` sont `#303741`, `#44382e`, `#454c52`, `#886a58` et `#ffffff`. Le blanc neutre `#ffffff` n’est contrôlé que sur les trois lignes explicitement listées, deux dans `standalone-app-prefix.js` et une dans `mission-2-assets.js`.

`prologue-frames.js`, `rodeur-system.js` et `three.r128.min.js` sont comparés par SHA-256. Dans `standalone-helpers.js`, seuls `DA_MANIFEST`, `getGroundTexture`, `getRoadTexture` et le bloc borné `MISSION1 CHAPEL FEEDBACK DIGITIZED` peuvent différer. Le Sang Noir reste `#000000` et les 33 frames, palettes et assets gelés restent préservés.

Les rapports DA et couleurs sont des preuves logicielles. Ils ne mesurent pas les couleurs calculées dynamiquement, le rendu sous lanterne, le WebGL réel, l’écoute, les performances ou le playtest humain. Le déploiement Pages doit être vérifié séparément sur le commit exact.

## IV.2 : Rôdeurs R4, peau et feedback documentés

> Les coordonnées des yeux R4 sont supersédées par R5. La peau R4 et le feedback restent des références d’implémentation provisoires. Les compteurs sont à rejouer sur le HEAD exact.

- La demande de Ryan refuse la peau verdâtre, signale des yeux mal cadrés et l'absence de juice aux coups. Le correctif visuel R4 est limité à la peau et aux yeux dans la candidate de la mission 1. Le feedback des coups a été traité dans une modification logique séparée, sans changer les positions logiques, les collisions ou les dégâts.
- Le feedback confirmé ajoute un flash de 0,16 s, un recul visuel et cinq éclats. Les Rôdeurs et le boss utilisent le Sang Noir `#000000` ; les PNJ utilisent l'éclat neutre `#d2d0d0` déjà présent. Preuves logicielles : 90/90 contrôles du feedback en `PASS_SOFTWARE_ONLY` et 21/21 contre-tests. Le rendu navigateur, les captures avant/après et le ressenti restent à valider.
- La peau utilise seulement six couleurs déjà présentes : `85 #1d2424` vers `73 #26201c`, `86 #293330` vers `75 #3a3028`, `87 #38453d` vers `77 #4e4034`, `88 #4b5848` vers `78 #58483a`, `89 #626b55` vers `56 #72635a`, puis `90 #7b8063` vers `64 #90827e`. La palette reste à 100 couleurs, sans ajout ni retrait.
- Les orbites front sont `[22,9]` et `[27,9]`, avec les iris `[23,9]` et `[26,9]`. De profil, l’orbite est `[29,8]` et l’iris `[30,8]`. Les couleurs restent `#6f1518` et `#b52a2d`, sans highlight `#f05a44` et sans œil de dos.
- Les 33 frames gelées, les transparences, les vêtements, les 45 masques de Sang Noir R3, les PV, les dégâts et les 12 scripts sont préservés. Les 1 806 pixels modifiés comprennent 1 781 pixels classés peau et 40 classés yeux ; ces catégories se chevauchent et ne s’additionnent pas.
- Le manifeste passe en 1.3.0, révision 2026-12-26-R4. Les preuves fraîches sont syntaxe 12/12, assets 621/621 en `PASS_LOGICIEL_SEULEMENT`, runtime simulé 338/338 en `PASS_SOFTWARE_ONLY` et contre-tests 11/11. Ces compteurs sont distincts et non additifs.
- La [planche native R4](../assets/images/Jeu/planche-rodeurs-r4.svg) est régénérée par `tests/r4/render_rodeur_r4.py` depuis les frames du build. Ses quatre PNG ont été ouverts et inspectés comme rendus logiciels : peau gris-brun, yeux recentrés sur la planche, aucun œil de dos et progression du sang visible. Le stage 3 reste très massif, provisoire et non validé artistiquement. Aucun rendu WebGL ou navigateur n’est validé.

## IV.3 : Rôdeurs R5, dernier déplacement des yeux documenté

> R5 est une correction technique provisoire, pas une validation du design global. Conserver les trois avertissements de support `#493833`.

- Ryan signale encore des yeux mal centrés sur sa capture et demande de les déplacer légèrement en haut à gauche. R5 interprète cette demande comme un décalage d’un pixel natif vers la gauche et un vers le haut (`x-1`, `y-1`) sur les frames front/side et leurs variantes de sang. Cette interprétation technique n’est pas une validation artistique humaine.
- Les orbites front passent à `[21,8]` et `[26,8]`, avec les iris `[22,8]` et `[25,8]`. De profil, l’orbite passe à `[28,7]` et l’iris à `[29,7]`. Les rouges `#6f1518` et `#b52a2d` sont conservés, sans highlight `#f05a44` et sans œil de dos.
- Soixante pixels changent sur les 15 frames de base et 180 sur les 45 variantes, uniquement dans l’union des anciennes et nouvelles coordonnées d’yeux. Le dos, la peau gris-brun R4, les 33 frames gelées, les transparences, les vêtements, les 45 masques de Sang Noir R3, les dialogues, les PV, les dégâts et les 12 scripts sont préservés. La palette reste à 100 couleurs.
- Trois nouveaux iris gauches reposent sur le brun de visage R4 existant `#493833` : `rodeur-front-0`, `rodeur-front-2` et `rodeur-front-attack`, coordonnée `[22,8]`. Ces trois supports sont des avertissements explicitement documentés et autorisés sans nouvelle couleur, pas un PASS artistique masqué.
- Le manifeste passe en 1.4.0, révision 2026-12-27-R5. Les entrées R4 restent comme historique. Preuves fraîches sur le snapshot R5 : syntaxe 12/12, assets 752/752 en `PASS_LOGICIEL_SEULEMENT_AVEC_3_AVERTISSEMENTS`, runtime simulé 338/338, contre-tests R5 12/12, feedback 90/90 et contre-tests feedback 21/21. Ces compteurs sont distincts et non additifs.
- La [planche native R5](../assets/images/Jeu/planche-rodeurs-r5.svg) est régénérée par `tests/r5/render_rodeur_r5.py` depuis les frames du build. Sa régénération est identique et ses quatre PNG ont été ouverts et inspectés comme rendus logiciels. Le décalage y est visible, sans œil de dos. Cela ne prouve ni le rendu WebGL, ni le cadrage dans le navigateur, ni l’acceptation artistique.
- Aucun dialogue n’est modifié dans ce chantier visuel R5. L’arbitrage éditorial du 27 décembre 2026 est appliqué séparément dans `door-man`, avec synchronisation de la bible et de l’audit ; l’indice `house2-table` reste inchangé.

## IV.4 : Franchissement du quatrième fuyard

- Le sprite `arrival-villager-3`, distinct du repère d’interaction `#door-man`, suit une traversée smoothstep de 0,65 s, de `(3.678, -6.2)` à `(5.158, -6.2)`. Avec le vrai `buildEnvironment` et THREE r128, la porte mesure `x=4.673` et la façade `x=4.708` : le centre visible franchit la façade puis termine 0,45 m derrière elle avant le masquage. La première itération, qui s’arrêtait à `x=4.628` devant la façade, est conservée comme historique dans l’audit et n’est plus présentée comme une entrée réussie.
- La porte reste ouverte pendant la traversée puis se referme une fois. Aucun intérieur jouable, asset, dialogue, couleur ou mécanique n’est ajouté. Pause, reset, hors écran, persistance et retour de zone sont couverts. Une mort pendant la traversée annule la cachette ; si le seuil est déjà franchi, la résolution de collision replace le corps à 0,22 m devant la façade et synchronise sa position logique.
- Preuves logicielles : test ciblé 28/28, runtimes R3, R4 et R5 341/341 chacun, syntaxe 12/12, feedback 90/90, rotation du cadavre 65/65 et contre-tests 9/9, dont 7/7 mutations détectées. Les compteurs sont distincts et non additifs. Ces simulations ne valident ni WebGL, ni le rendu réel, ni les performances, ni le JavaScript servi par Pages.

## IV.5 : Animation R6 de la Mère des Cendres

> La planche R6 est validée et intégrée. Le rendu en jeu reste non validé. Les anciens harnais et compteurs ne sont pas des preuves courantes sans rejeu.

- Ryan a validé la planche dérivée puis demandé son intégration. La source conserve le PNG exact de SHA-256 `226e501fc52f5eed6be42cd9aa16d09a863f81b8e4cd8a8d087b97ae7d0be77e`, avec `gen-image://ed2f9800` pour `idle`, `walk` et `ashRain`, `gen-image://629e859f` pour `groundSlam`, et le design original `gen-image://76fb23ff`. L’ancienne entrée R5 est conservée dans `mission1Candidate.mereAnimation.supersededR5Entry`.
- Le manifeste passe en 1.5.0, révision 2026-12-27-R6-MERE. La Mère utilise cinq frames natives 64 × 80 : `idle`, `walk`, `ashRain`, `groundSlam` et `dead`, avec la palette `surface+fire` de 43 couleurs, Bayer 4×4, RLE hors ligne et `daRawFill`, sans `px()` ni requantification runtime. La frame `dead` et la relique sont préservées exactement.
- Les bras intégrés aux sprites remplacent visuellement les mains 3D séparées, dont les groups logiques sont conservés mais masqués. Le mapping utilise `walk` seulement après un déplacement réel mesuré, `ashRain` pendant `rain`, `sweep` et `fireline`, `groundSlam` pendant le windup et la pose d’impact, puis `idle` sinon. L’ancre du cœur suit chaque frame. Les dégâts, timings, cibles logiques, 450 PV, deux invocations et télégraphes ne changent pas.
- Les cinq PNG extraits du RLE réel ont été ouverts et inspectés logiciellement. Limites sources conservées : les doigts d’`ashRain` touchent le bord haut du quadrant, les griffes du pied gauche de `groundSlam` touchent le bord gauche, et trois petites composantes isolées de un à deux pixels subsistent dans `ashRain`. Aucun pixel manquant n’a été inventé.
- Preuves logicielles distinctes et non additives : test ciblé 69/69, syntaxe 12/12, runtime R5 simulé 341/341, rotation du cadavre 65/65 et feedback applicable sans baseline obsolète 84/84. Les rapports d’assets et de contre-tests sont dans `tests/mere-animation-20261227/reports/`. Aucun vrai navigateur, WebGL, GPU ou playtest humain n’est validé. Les anciens harnais R3/R4/R5 qui imposent l’ancien helper, le système inchangé et le manifeste R5 sont non applicables sans arbitrage.

## IV.6 : Familles DA, exceptions et déclaration des nouveaux assets

- `surface` : décors, props, épée et textures procédurales générales ; 32 couleurs fixes.
- `fire` : feux et lanterne ; 12 couleurs fixes, désaturation plus faible pour conserver les lueurs orange.
- Personnages numérisés : palette de personnages versionnée séparément, actuellement 100 couleurs après l’ajout provisoire des Rôdeurs.
- Prologue : union des palettes `surface` et `fire`, quantification hors ligne en RLE.

Les 24 frames de villageois, les 6 frames du villageois aveugle validé et les 3 rasters de cadavres sont exclus du post-traitement et doivent rester identiques. Les 15 frames de base R5 dérivées de R4 et les 45 variantes de sang des Rôdeurs sont également exclues du filtre global car déjà quantifiées hors ligne. Seules les corrections ciblées demandées par Ryan sont appliquées, leur design global reste en attente de validation par Ryan.

Le Sang Noir est strictement `#000000`. Les clés `blood` et `puddle` ne sont jamais requantifiées. Le sang humain rouge est réservé au villageois aveugle non infecté. La proposition R2 utilisait seulement `#6f1518` et `#b52a2d` pour les yeux, sans highlight `#f05a44`. R3, R4 puis R5 conservent ces couleurs et déplacent seulement les pixels selon les corrections ciblées ci-dessus. Ils ne doivent apparaître ni de dos ni sur Sir Lucian dans le prologue.

### Pour tout nouvel asset

Déclarer dans `da-manifest.json` sa source, sa résolution, sa famille, sa palette et son statut de validation avant intégration. Toute nouvelle couleur demande une révision explicite du manifeste et des tests. Ne jamais contourner `px()` avec des `fillRect` dans une fabrique de texture procédurale. Pour une planche numérisée, utiliser uniquement le décodeur RLE déclaré qui appelle `daRawFill` avec les couleurs déjà quantifiées, sans `px()` ni nouveau littéral de couleur. Ne jamais modifier une clé préservée pour « améliorer » le rendu global.

## IV.7 : Références visuelles et statuts des assets

Date : 27 décembre 2026

### Designs Drive validés

- [01 : Mère des Cendres : design validé](https://drive.google.com/file/d/1ArLTb7SgbXCrVHmrc_4pbEsialHgaxkh/view?usp=drivesdk)
- [02 : Valmire nocturne : design validé](https://drive.google.com/file/d/13xEXWNAahFKii-wlUX3z6pbCuDJ5MoRY/view?usp=drivesdk)
- [03 : Porteur du Fléau : design validé](https://drive.google.com/file/d/1NVoOlnKYYPWGN8blpO2_b6v6p9qVLDa1/view?usp=drivesdk)
- [04 : Sir Lucian : design validé](https://drive.google.com/file/d/1F4iu5QtNXofVFVEE8VYkD_873ms_Z7gQ/view?usp=drivesdk)

### Propositions 16 bits et références de travail

Leurs copies JPG locales ont été supprimées. Seuls les liens Drive et les planches de `assets/images/Jeu` sont conservés localement.

- Rôdeur : [ancienne proposition Drive](https://drive.google.com/file/d/1WxbSJ68yYrMUQ5v2VrSG7WSTd1KuqI9J/view?usp=drivesdk), dont le fond était trop clair. L’[ancienne planche R2](../assets/images/Jeu/apercu-rodeurs-proposition.png), la [planche native R3](../assets/images/Jeu/planche-rodeurs-r3.svg) et la [planche native R4](../assets/images/Jeu/planche-rodeurs-r4.svg) sont historiques. La [planche native R5](../assets/images/Jeu/planche-rodeurs-r5.svg), décodée depuis les frames du build, conserve la peau gris-brun R4 et décale les yeux d’un pixel natif en haut à gauche, avec les 45 variantes de Sang Noir préservées. Trois supports bruns `#493833` existants sont documentés comme avertissements. Le design global, le stage 3 très massif et le rendu navigateur restent en attente de validation. Le principe est arbitré : ancien villageois infecté, corps à corps, yeux rouges, Sang Noir strictement `#000000`, distinct du Porteur.
- Mère des Cendres : [proposition Drive historique](https://drive.google.com/file/d/13QvC0dhz-jjlgZrfBwJQsPrTGjD3_16k/view?usp=drivesdk). Ryan a validé la [planche dérivée R6](../assets/images/References/mere-poses-ciblees-validees-20261227.svg) puis demandé son intégration. La [planche native R6](../assets/images/Jeu/mere-animation-native-r6.svg) contient cinq frames 64 × 80 extraites du RLE du build, avec bras intégrés et cadavre préservé. Les contacts des bords sources et le rendu navigateur restent à arbitrer.
- Villageois aveugle : [référence Drive](https://drive.google.com/file/d/18T_8Ng_GrpHrcuQAFTjin_shL-qyoJxv/view?usp=drivesdk). Les six frames retouchées du jeu sont validées par Ryan et ne doivent plus être modifiées ; voir [leur planche locale](../assets/images/Jeu/apercu-villageois-aveugle.png). Cette validation ne porte pas sur le dialogue, qui reste à réécrire.
- Valmire nocturne : [proposition Drive](https://drive.google.com/file/d/1ftF6iEdrnhtaHMNyMeIJw1_vTXEo7ln4/view?usp=drivesdk), en attente de validation pour sa version 16 bits.
- Porteur du Fléau : [proposition Drive](https://drive.google.com/file/d/1cDJzmCP-PPSlcI-PoFGMOnBoExmTO1EH/view?usp=drivesdk), en attente de validation pour sa version 16 bits.
- Sir Lucian : [proposition Drive](https://drive.google.com/file/d/1uTYlYd6JxP7B3EPaMAzql0Fw3KBR5KTT/view?usp=drivesdk), en attente de validation pour sa version 16 bits.

### Frames locales validées ou préservées

- 24 frames de villageois : validées par Ryan, préservées byte pour byte.
- 6 frames du villageois aveugle : design validé par Ryan le 22 décembre 2026, préservées byte pour byte.
- 3 rasters de cadavres : préservés byte pour byte.
- 15 frames de base R5 et 45 variantes de sang de Rôdeur : peau gris-brun R4, yeux décalés en haut à gauche et saignement progressif demandés par Ryan, design global non validé. Les 60 rasters sont déclarés dans le manifeste 1.4.0 avec leurs empreintes RGBA et les masques R3 préservés. Les trois supports `#493833` sont consignés comme avertissements, sans nouvelle couleur.

Ces 33 frames validées ou préservées, les 72 couleurs initiales et les 85 couleurs de la palette précédente ne doivent pas être modifiés par un traitement global. La palette totale du jeu compte 100 couleurs avec les Rôdeurs provisoires.

### Notes de production

- Direction 16 bits sombre inspirée des contraintes techniques de Basilisk SNES, sans copie de sprites ou de décors.
- Le [pipeline DA commun](DA-PIPELINE.md) et le [manifeste](da-manifest.json) sont obligatoires pour les assets actuels et futurs du jeu : source conservée, résolution native, palette fixe déclarée, Bayer 4×4, RLE ou `pixelTexture()`/`px()`, nearest-neighbor, planche et tests.
- Les concepts et aperçus ne sont pas des sprites SNES optimisés de production. Leur rendu réel reste à valider dans un navigateur. La planche R5 est une preuve logicielle reproductible par `tests/r5/render_rodeur_r5.py`, pas une capture WebGL. La planche native R6 de la Mère est de même extraite du helper, pas une capture navigateur. Ses cinq PNG ont été inspectés séparément et la régénération est identique. Les aplats noirs du stage 3 sont très massifs et restent un choix provisoire.
- Le villageois aveugle est un vieux villageois anonyme, blessé et aveuglé après une attaque. Son bandana est sombre, sale et vieux ; son sang humain est rouge car il n’est pas infecté. Témoin optionnel, sans mission ni clef.
- Valmire se déroule de nuit, après une attaque d’habitants transformés en monstres. Conserver cadavres, incendies, maisons délabrées et Sang Noir strictement noir.
- Le Porteur est un chevalier médiéval noir que le joueur incarne à la première personne. Sir Lucian est un chevalier blanc noble distinct. Le Rôdeur est un ennemi distinct, sans l’armure du Porteur.
- Le nouveau prologue utilise trois tableaux digitisés en lecture automatique, sans chapitre, compteur ni boutons. Voir [l’aperçu local](../assets/images/Jeu/apercu-prologue-digitise.png) ; son rendu réel reste à valider.

## IV.8 : Commandes de test et limites d’exécution

Les commandes ci-dessous sont des références à adapter à une copie candidate alignée sur le HEAD distant. Remplacer les chemins `/chemin/...` par une baseline exacte lorsque la commande en exige une. Ne jamais injecter de mutant dans la candidate. Les rapports générés et les copies jetables doivent rester hors des fichiers préservés selon le guide correspondant.

La consolidation documentaire ne prétend pas avoir exécuté toutes ces suites. Pour chaque chantier, exécuter seulement les tests pertinents, puis consigner les résultats sur le commit exact. Les anciens compteurs ne sont pas additifs et ne deviennent pas courants sans rejeu.

### Campagne unifiée M1 et M2, bloc 1

```bash
node tests/mission-2-full-20261229/test_logic.js
node tests/mission-2-full-20261229/countertests.js
node tests/mission-2-campaign-20261229/test_campaign.js
node tests/mission-2-unified-20261229/test_handoff_envelope.js
node tests/mission-2-unified-20261229/countertests_handoff.js
node tests/mission-2-unified-20261229/test_mission1_restoration.js
node tests/mission-2-unified-20261229/test_menu_integration.js
node tests/mission-2-unified-20261229/countertests_menu.js
node tests/mission-2-unified-20261229/countertests_legacy_scripts.js
GALLIA_FEEDBACK_BASELINE="/chemin/vers/HEAD" node tests/mission-2-unified-20261229/countertests_entrypoint_20261230.js
node tests/mission-2-unified-20261229/test_m1_feedback_20261230.js
node tests/mission-2-unified-20261229/countertests_m1_feedback_20261230.js
node tests/mission-2-unified-20261229/test_visual_feedback_20261230.js
node tests/mission-2-unified-20261229/countertests_visual_feedback_20261230.js
node tests/mission-2-unified-20261229/test_da_manifest.js
node tests/mission-2-full-20261229/run_syntax.js
node tests/mission-2-20261229/run_syntax.js
node tests/mission-2-full-20261229/verify_sha256sums.js
```

### Campagne unifiée M1 et M2, bloc 2

```bash
node tests/mission-2-unified-20261229/test_color_scope.js --before "/chemin/vers/HEAD" --after "$PWD"
node tests/mission-2-20261229/preservation.js --before "/chemin/vers/HEAD" --after "$PWD"
GALLIA_FEEDBACK_BASELINE="/chemin/vers/HEAD" GALLIA_FEEDBACK_ALLOWLIST="$PWD/tests/mission-2-unified-20261229/candidate-paths.txt" node tests/mission-2-unified-20261229/countertests_feedback_scope_20261230.js
node tests/mission-2-full-20261229/verify_sha256sums.js
```

### Monde et simulation M2, bloc 1

```bash
node tests/mission-2-full-20261229/test_logic.js
node tests/mission-2-full-20261229/countertests.js
node tests/mission-2-full-20261229/run_syntax.js
node tests/mission-2-full-20261229/verify_sha256sums.js
```

### Village, témoin et chemin M1, bloc 1

```bash
python3 tests/r5/run_syntax.py --candidate "$PWD" --report tests/village-moulin-20261228/reports/syntax.json
node tests/village-moulin-20261228/test_village_moulin.js
python3 tests/village-moulin-20261228/countertests.py
LEFLEAU_SOUND_REPORT="$PWD/tests/village-moulin-20261228/reports/sound-design.json" node tests/sound-design-20261228/test_sound_design.js
node tests/pnj-fuyard-20261227/test_door_entry.js "$PWD" "$PWD/tests/village-moulin-20261228/reports/door-entry.json"
python3 tests/village-moulin-20261228/preservation.py --before /chemin/vers/la/baseline-5681bbc --after "$PWD" --report tests/village-moulin-20261228/reports/preservation.json
```

### Animation R6 de la Mère, bloc 1

```bash
python3 tests/r5/run_syntax.py \
  --candidate . \
  --report tests/mere-animation-20261227/reports/syntax.json

node tests/mere-animation-20261227/test_mere_animation.js \
  . tests/mere-animation-20261227/reports/animation-tests.json /chemin/vers/baseline

python3 tests/mere-animation-20261227/test_assets_and_render.py \
  --candidate . --baseline /chemin/vers/baseline \
  --source-board /chemin/vers/mere-poses-ciblees-assemblee.png \
  --report tests/mere-animation-20261227/reports/assets-and-render.json \
  --proof-dir /tmp/mere-r6-proof

# Régénération séparée des SVG et PNG de preuve, sans lanceur de tests :
python3 tests/mere-animation-20261227/test_assets_and_render.py \
  --candidate . --render-only \
  --source-board /chemin/vers/mere-poses-ciblees-assemblee.png \
  --proof-dir /tmp/mere-r6-proof

node tests/r5/test_runtime.js \
  . tests/mere-animation-20261227/reports/runtime-r5.json

node tests/boss-carcasse-20261227/test_dead_rotation.js \
  . tests/mere-animation-20261227/reports/dead-rotation.json

node tests/r5/test_hit_feedback.js \
  . tests/mere-animation-20261227/reports/feedback-tests.json

python3 tests/mere-animation-20261227/run_countertests.py \
  --candidate . --baseline /chemin/vers/baseline \
  --report tests/mere-animation-20261227/reports/countertests.json
```

### Cadavre de la Mère, bloc 1

```bash
node tests/boss-carcasse-20261227/test_dead_rotation.js . tests/boss-carcasse-20261227/reports/dead-rotation.json
python3 tests/boss-carcasse-20261227/run_countertests.py --candidate . --baseline /chemin/baseline-77258e6 --work /chemin/jetable-carcasse --report tests/boss-carcasse-20261227/reports/countertests.json
python3 tests/r5/run_syntax.py --candidate . --report tests/boss-carcasse-20261227/reports/syntax.json
node tests/r5/test_runtime.js . tests/boss-carcasse-20261227/reports/runtime-tests.json
node tests/r5/test_hit_feedback.js . tests/boss-carcasse-20261227/reports/feedback-tests.json
```

### Cadavre de la Mère, bloc 2

```bash
python3 tests/boss-carcasse-20261227/test_preservation.py --baseline /chemin/baseline-77258e6 --candidate . --report /chemin/hors-candidate/preservation-tests.json
```

### Quatrième fuyard, bloc 1

```bash
node tests/pnj-fuyard-20261227/test_door_entry.js . tests/pnj-fuyard-20261227/reports/door-entry.json
python3 tests/pnj-fuyard-20261227/run_countertests.py --baseline /chemin/baseline-parent --candidate . --work /chemin/jetable-pnj --report tests/pnj-fuyard-20261227/reports/countertests.json
python3 tests/r5/run_syntax.py --candidate . --report tests/pnj-fuyard-20261227/reports/syntax.json
node tests/r3/test_runtime.js . tests/r3/reports/runtime-tests.json
node tests/r4/test_runtime.js . tests/r4/reports/runtime-tests.json
node tests/r5/test_runtime.js . tests/r5/reports/runtime-tests.json
node tests/r5/test_hit_feedback.js . tests/pnj-fuyard-20261227/reports/feedback-tests.json /chemin/baseline-parent
node tests/boss-carcasse-20261227/test_dead_rotation.js . tests/pnj-fuyard-20261227/reports/dead-rotation.json
python3 tests/pnj-fuyard-20261227/test_preservation.py --baseline /chemin/baseline-parent --candidate . --report /chemin/hors-candidate/preservation-tests.json
```

### Retour M1 du 31 décembre 2026

```bash
node tests/mission-1-feedback-20261231/test_css_ground_20261231.js
node tests/mission-1-feedback-20261231/countertests_css_ground_20261231.js
node tests/mission-1-feedback-20261231/test_mill_door_20261231.js
node tests/mission-1-feedback-20261231/countertests_mill_door_20261231.js
node tests/mission-1-feedback-20261231/test_mill_path_ground_20261231.js
node tests/mission-1-feedback-20261231/countertests_mill_path_ground_20261231.js
```

### Greybox M3 et M4

```bash
node mission-3-45min/tests/slice3-tests.js
node mission-3-45min/tests/slice3-counter-tests.js
node mission-3-45min/tests/slice3-traversal-tests.js
node mission-3-45min/tests/slice3-audio-tests.js
node mission-3-45min/tests/slice3-runtime-smoke.js
```

Exécuter aussi `node --check` sur les 15 JavaScript de la candidate, tests inclus, selon le périmètre documenté dans la partie III.

### Limites communes

Ces suites utilisent Node, Python, des DOM, canvas, renderer, Pointer Events et Web Audio simulés ou des rendus logiciels selon les cas. Elles ne prouvent ni vrai navigateur, ni WebGL interactif, ni GPU, ni appareil physique, ni console réelle, ni chargement, FPS, frame time ou mémoire, ni écoute réelle, ni playtest humain. Les déclarations DA bloquées, les textes M2 absents et les points ouverts de la partie V restent à arbitrer.

## IV.9 : Audit obligatoire de fin de travail

Recharger le skill `amelioration-lefleau` à la fin de chaque travail sur le jeu et appliquer les 19 contrôles ci-dessous à la version exacte modifiée et publiée. Cette liste est recopiée ici pour que le GDD reste autonome. Ne pas la modifier silencieusement. Toute évolution doit être proposée à Ryan puis acceptée explicitement.

Statuts autorisés : PASS, ÉCHEC, BLOQUÉ et NON APPLICABLE justifié. Joindre une preuve à chaque PASS. Corriger les échecs techniques reproductibles et effectuer les contre-tests. Ne jamais transformer un outil manquant en demande de playtest humain.

1. Conformité à la demande. Vérifier chaque point demandé et chaque capture fournie, sans fonctionnalité, couleur, décor ou canon non arbitré.
2. Périmètre du diff. Relire chaque fichier modifié. Vérifier l’absence de changement étranger, de modification de l’ancien Desktop et de régression dans les fichiers préservés.
3. Tests sur la version exacte. Exécuter la syntaxe et les tests pertinents sur les fichiers réellement modifiés. Conserver commandes et rapports. Distinguer tests exécutés, réussis, échoués et ignorés.
4. Compteurs sans ambiguïté. Ne pas additionner des méta-contrôles aux tests sous-jacents. Expliquer ce que chaque compteur mesure réellement.
5. Invariants du projet. Vérifier les 33 frames, les palettes et assets gelés, le Sang Noir `#000000`, l’ordre des 12 scripts, le correctif de souris, les PNJ et dialogues, les cinq Rôdeurs principaux de 45 PV, les deux invocations, le boss de 450 PV et l’absence de kill obligatoire, de FPS, d’arme à feu et de voix. Pour un chantier documentaire, une preuve de non-modification par diff peut suffire, sans la présenter comme un rejeu.
6. Pipeline DA et documentation. Comparer couleurs, littéraux, assets et empreintes avant/après. Vérifier le manifeste DA, `DA-PIPELINE.md` ou son contenu intégré ici, `SHA256SUMS.txt` et les documents concernés. Toute nouvelle couleur ou tout nouvel asset non arbitré constitue un échec.
7. Vrai navigateur automatisé. Tester l’artefact exact dans un vrai navigateur avec WebGL. Relever erreurs console, avertissements et requêtes en échec. Conserver les captures. Une simulation DOM, Canvas, WebGL ou Web Audio ne satisfait pas ce point.
8. Inspection visuelle réelle. Comparer des captures navigateur avant/après depuis des points de vue comparables. Inspecter couleurs, textures, éclairage, objets flottants, intersections, lisibilité du HUD et style 16 bits.
9. Cohérence visuelle globale. Ouvrir et regarder les captures comme un ensemble. Comparer objets, mobilier, personnages, décors, effets, HUD et transitions aux références validées. Vérifier unité 16 bits, taille des pixels, densité, palettes, proportions, perspectives, luminosité, ombres, contrastes et lisibilité, y compris entre intérieurs et extérieurs.
10. Cohérence du monde et continuité des états. Suivre les PNJ, portes, objets et changements d’état entre extérieur et intérieur. Vérifier positions, entrées, sorties, despawns et états après exploration. Corriger la continuité technique reproductible ou soumettre le choix de design à Ryan.
11. Parcours fonctionnel automatisé. Tester déplacements, interactions E, entrées, collisions, PNJ, dialogues, capture du pointeur, combat et progression sur le périmètre demandé, sans extension non autorisée.
12. Performance et chargement. Mesurer si possible temps de chargement, FPS, frame time et mémoire sur la cible PC. Vérifier les erreurs réseau. Toute grandeur non mesurée doit être marquée « non mesurée ».
13. Publication réelle. Vérifier le commit sur `main`, son diff et ses blobs. Attendre le déploiement Pages puis comparer les HTML, CSS, JavaScript et assets effectivement servis avec le commit. Une réponse HTTP 200 ou un blob GitHub ne suffit pas. Pour un long document, comparer aussi sa fin, par empreinte ou par segments.
14. Correction et contre-test. Corriger les bugs techniques reproductibles avant tout test humain. Rejouer les tests, contrôles visuels et non-régressions concernés. Ne pas déclarer le travail terminé tant qu’un échec connu reste sans explication.
15. Rapport de preuve. Produire un rapport lié au commit exact avec commandes, résultats, captures, limites et liens utiles. Distinguer audit statique, simulation, vrai navigateur automatisé, écoute réelle et playtest humain.
16. Restitution concise. Répondre avec les rubriques Constat, Cause probable, Action, Validation et Reste à tester, sans sur-vendre les résultats.
17. Demande humaine minimale. Ne demander à Ryan que les arbitrages artistiques, audio, équilibrage ou ressentis qui restent réellement humains, avec étapes précises et périmètre limité. Ne pas demander un playtest pour compenser un outil manquant.
18. Mémoire durable. Mettre à jour les préférences, interdits et règles réutilisables confirmés. Ne pas figer dans Knowledge des HEAD, hashes ou états de déploiement qui doivent être revérifiés sur GitHub. Le GDD reste le point d’entrée unique.
19. Feedback perceptible des coups. Pour toute modification du feedback, comparer des captures du vrai navigateur avant/après depuis des points de vue comparables, avec console et repères temporels. Vérifier flash, recul et particules sans déplacement logique induit. Si le navigateur ou les captures manquent, consigner BLOQUÉ.

### Journal minimal de fin d’audit

- Version et commit audités.
- Contrôles PASS et preuve de chacun.
- Contrôles ÉCHEC, corrections et contre-tests.
- Contrôles BLOQUÉ et raison précise.
- Contrôles NON APPLICABLE et justification.
- Preuves et captures, en distinguant rendu logiciel et vrai navigateur.
- Validations humaines encore nécessaires.
- Évolutions de l’audit à proposer à Ryan, sans modification silencieuse de la checklist.

### Format de restitution

Utiliser exactement les rubriques Constat, Cause probable, Action, Validation et Reste à tester. Donner les commits, les changements, les tests réellement exécutés, les preuves, les limites et les validations restantes. Ne déclarer comme effectuées que les actions réellement réalisées.

# Partie V : Arbitrages ouverts, dettes techniques et interdits

## 5.1 Arbitrages humains encore ouverts

- Dialogue de l’Aveugle : Ryan doit réécrire puis valider le texte. Conserver ses six frames gelées et son rôle de témoin facultatif sans mission, clef, solution d’énigme, checkpoint ou récompense.
- Design global des Rôdeurs et aplats très massifs du stade de sang 3.
- Propositions R2 de toits, HUD, épée, lanterne et prologue, ainsi que le nouveau dessin et les nouvelles couleurs de la fresque de la chapelle.
- Espace sûr et enseignement réel du Pas de cendre dans la campagne courante. Ne pas rouvrir automatiquement l’ancien tutoriel trou et flammes.
- Présentation physique des reliques dans M6 et éventuelle convocation rituelle. L’inventaire réel est conservé, mais aucun mécanisme de convocation n’est implémenté.
- Choix Unreal C++ ou Blueprint, template Blank ou First Person, console cible et outils définitifs à confirmer par les vertical slices.
- Choix provisoires M2 : gravité, plateformes, placements, boucle du Chœur Écorché, checkpoints, assets, audio, équilibrage et durée.
- Déclarations DA `mission-2-actors` et `mission-2-choeur-ecorche`, bloquées pendant l’arbitrage explicite de Ryan sur les rouges déjà présents dans la baseline.
- Textes intégraux absents de la page du couronnement et de la lettre de la galerie est. Ne pas les inventer.
- Reprise manuelle en cours de boss dans les greybox M3 et M4 : le boss est recréé éveillé à pleine vie tout en conservant les PV du joueur. Le format v2 n’a pas été redesigné silencieusement.
- M3 : texte provisoire de la mémoire des catacombes, vision sous forme de pages de dialogue, placement réel des Veines sur les murs et plafonds, sous-titre incomplet de la fiole temporaire et statistiques de la Sentinelle du tutoriel.
- M4 : nécessité éventuelle de Rovan pour ouvrir l’abattoir, statistiques de la Sentinelle dite d’élite, interprétation narrative du Colosse optionnel, placement des Veines, texte provisoire de sa page et avertissement sonore avancé des zones de feu.
- Durées réelles, sensation de combat, lisibilité, collisions perçues, confort tactile, accessibilité, performances et équilibrage de toutes les missions.
- Rendu WebGL, transitions, éclairages, brouillard, lisibilité des sols sous lanterne et cohérence visuelle dans un vrai navigateur.
- Écoute réelle, équilibre des pas, transitions musicales, fondus, ducking, spatialisation et mix final.
- Validation sur appareil tactile physique et validation de toute manette ou console avant de la déclarer supportée.

## 5.2 Dettes techniques et preuves à revérifier

- `tests/test-mere-assets.js:172:66` est documenté comme lisant un ancien schéma `mission1Candidate.newAssets.find(...)` alors que le manifeste courant utilise `embeddedManifestSync.newEmbeddedAssets`. L’erreur historique est un `TypeError` après 34 contrôles réussis. Cela confirme un défaut d’outillage documenté, pas un défaut du jeu. Revérifier l’existence et le contenu du harnais sur le HEAD avant toute correction.
- Des divergences de `SHA256SUMS.txt` ont été constatées lors de l’audit du GDD initial : deux documents modifiés avaient des empreintes différentes et le nouveau GDD n’était pas listé. Ne pas déclarer le manifeste vert sans rejeu complet sur le HEAD exact. Ne pas le resynchroniser silencieusement dans un chantier qui ne l’autorise pas.
- Les déploiements Pages documentés sont souvent partiels. Un run Actions réussi, une réponse HTTP 200 ou un blob GitHub ne prouve pas que tous les fichiers servis correspondent au commit. Comparer les contenus, y compris la fin des longs documents.
- Les anciens compteurs de tests mesurent des périmètres et des commits différents. Ils ne sont ni additifs ni automatiquement courants. Rejouer les suites pertinentes sur la candidate exacte et conserver les rapports.
- Les murmurs « Il est venu avant la cloche. » et « Alors il était déjà ici. », ainsi que la réflexion finale, sont des textes à préserver. Leur présence et leur raccord effectifs dans le runtime doivent être revérifiés avant toute modification de la transition M1 vers M2. Ne pas les déclarer implémentés sur la seule foi d’un document.

## 5.3 HISTORIQUE à ne pas réappliquer sans nouvel arbitrage

- Ancienne copie Desktop, anciens textes Drive, anciens canvas comme source de canon et ancien prototype `mission-4-cite-noire`.
- Ancien alias `LeFleauDuSangNoir-Mission1-30min.html` et ancienne page autonome présentée comme campagne courante.
- Clef de cire à trouver dans Valmire, ramassage d’une clef dans la chapelle et condition `waxKey` pour entrer dans M2.
- `exit`, `#exit-path`, `exit-finish`, retour au menu après le rite et téléportation directe au puits.
- Ancien tutoriel de sortie avec trou de cinq mètres et ligne de flammes.
- Suppression de `mill-hide`, suppression de la poursuite, ajout d’ennemis pendant cette poursuite ou remplacement de `embrace` par `groundSlam`.
- Rôdeurs dans la rue ou les maisons de Valmire, kill obligatoire et tutoriel d’épée conditionné à un coup dans `house1`.
- Portes ou icônes flottantes, visée d’arme, entrée physique continue à travers les maisons et nouveaux décors 3D extérieurs non demandés.
- Ancienne jauge de vie et texte numérique hors F3 dans la candidate M1.
- FPS, tir, arme à feu, narration vocale, voix enregistrée, multijoueur, craft, arbre de compétences supplémentaire, génération procédurale et scène post-crédits.
- Sang Noir rouge, modification globale des 33 frames gelées, recompression ou requantification globale des palettes et activation des déclarations DA bloquées sans accord.
- Généralisation de la tueabilité des PNJ secondaires M1 à Rovan, Elianor, Lucian ou aux autres missions.

## 5.4 Règles de mise à jour du GDD unique

1. Toute nouvelle décision de Ryan est intégrée dans la table d’arbitrages, la mission concernée et les points ouverts, dans le même chantier.
2. Une valeur implémentée ne devient pas canon parce qu’elle existe dans le code. Lui donner explicitement le statut VALIDÉ PAR RYAN après arbitrage.
3. Une correction technique ne réécrit pas le design pour masquer un bug. Documenter la cause, la correction et le contre-test.
4. Une validation de planche ne valide pas automatiquement son rendu en jeu. Une simulation ne valide pas un navigateur. Un calcul audio ne valide pas une écoute.
5. Les archives restent conservées pour la traçabilité. Ne pas les utiliser comme source concurrente et ne pas les supprimer dans un chantier de consolidation.
6. Avant chaque tâche, relire le GDD distant et inspecter le HEAD, le code et les assets concernés. Ne pas se fier à une photographie d’état ancienne.

## 5.5 Critère de fin

Appliquer la définition de « mission terminée » et la définition de « jeu terminé » de la partie II.21. En complément, aucun échec technique reproductible connu ne doit rester sans correction ou sans explication explicite, les assets doivent être déclarés avec leur statut réel, les textes doivent porter leur statut exact et les validations navigateur, visuelles, audio, performance et playtest doivent être documentées séparément.

## 5.6 Traçabilité des sources consolidées

Ces liens sont des archives facultatives. Leur lecture n’est pas requise pour travailler depuis ce GDD.

- [Ancienne bible canonique](bible-canonique.md)
- [Ancien audit de synchronisation](audit-synchronisation.md)
- [Ancien pipeline DA](DA-PIPELINE.md)
- [Ancien index de projet](projet-gallia.md)
- [Ancien guide M1](../mission-1-30min/README.md)
- [Ancien guide M2](../mission-2-40min/README.md)
- [Ancien guide M3](../mission-3-45min/README.md)
- [Ancien guide M4](../mission-4-50min/README.md)
- [Ancien guide de campagne unifiée](../tests/mission-2-unified-20261229/README.md)
- [Manifeste DA technique](da-manifest.json)
- [Point d’entrée du jeu](../LeFleauDuSangNoir.html)
