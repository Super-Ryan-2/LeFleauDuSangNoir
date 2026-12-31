# LeFléauDuSangNoir

## Document unique courant

Commencer par le [GDD unique et autonome](docs/GDD.md) et le lire intégralement sur `main`. Il contient toute la conception et les consignes de travail du jeu : prologue, six missions, dialogues, maps, PNJ, ennemis, boss, statistiques, capacités, menus, contrôles, sauvegarde, audio, direction artistique, pipeline DA, état d’implémentation, commandes de test, critères de fin et arbitrages ouverts.

Pour une tâche suivante, relire la partie 1 du GDD, la mission concernée et les sections de production et de test correspondantes. Aucun autre document de design n’est nécessaire. Les sections ci-dessous sont des archives de traçabilité.

Inspecter le code, les assets, `docs/da-manifest.json`, `SHA256SUMS.txt` et les rapports techniques pour connaître l’implémentation réelle et exécuter les vérifications. Ils ne définissent pas le canon. Toute nouvelle décision de Ryan doit être intégrée au GDD dans le même chantier.

- [Ouvrir le GDD unique](docs/GDD.md).
- [Lancer la campagne unifiée](LeFleauDuSangNoir.html).
- Consulter les sections IV et V du GDD pour les tests, la publication, les dettes techniques et les validations restantes.

## Archive : introduction précédente

Ce dossier contient le jeu LeFléauDuSangNoir et ses documents de développement dans l’univers de Gallia. Commence par le [GDD opérationnel](docs/GDD.md), puis lis `AGENTS.md`. Le GDD consolide les choix validés de la mission 1 et distingue le canon, l’implémenté, le provisoire et l’historique. Lis ensuite `docs/bible-canonique.md` et `docs/audit-synchronisation.md` pour le canon et les corrections, ainsi que `docs/projet-gallia.md` pour l’ancien index de contexte. Pour tout travail sur un asset, lis aussi `docs/DA-PIPELINE.md` et `docs/da-manifest.json`. En cas de contradiction, la demande explicite la plus récente de Ryan et la section courante de `AGENTS.md` priment sur les sections historiques.

## Archive : Campagne unifiée courante au 30 décembre 2026

Le point d’entrée unique de la campagne Three.js est `LeFleauDuSangNoir.html`. L’ancien alias `LeFleauDuSangNoir-Mission1-30min.html` est supprimé et ne doit pas être recréé. La page charge les 12 scripts classiques dans leur ordre relatif, puis les 8 scripts de mission 2 avant `menu-prologue-init.js`.

La mission 1 conserve les 33 frames, les palettes et les assets gelés, le Sang Noir `#000000`, les cinq Rôdeurs principaux à 45 PV, les deux invocations et la Mère des Cendres à 450 PV. La poursuite scriptée, la cachette, `embrace`, les murmures et la réflexion finale sont conservés. Après le boss et le Cœur, le joueur revient à pied par l’arène, le moulin, le chemin et le village jusqu’au puits. Le rite est suivi d’un fondu au noir avant la mission 2 avec les PV et les fioles courants. Le ramassage de la clef dans la chapelle, `#exit-path` et le chandelier central sont supprimés. Le nouveau dessin et les nouvelles couleurs de la fresque restent des propositions à valider par Ryan. Les rasters des surfaces marchables de M1 et M2 ne contiennent aucun pixel noir ; la même règle s’applique aux futures missions. Cette mesure ne prouve pas le rendu éclairé à l’écran, qui reste à tester dans un vrai navigateur.

La mission 2 possède maintenant un runtime Three.js, dix zones, des assets et un audio procéduraux provisoires, une campagne et une sauvegarde locale. Son entrée ne demande plus de clef ramassée dans la chapelle : le relais ouvre directement le monastère et les anciennes données `waxKey` ne conditionnent plus l’accès. Elianor est essentielle et non tuable ; ses deux choix sont visibles, répétables et annulables. Les reliques restent dans l’inventaire réel malgré leurs dépôts visuels. « Continuer » charge seulement une sauvegarde locale de mission 2 valide ; aucune sauvegarde persistante de mission 1 n’est inventée.

La gravité, les plateformes, les placements, la boucle du boss, les checkpoints, les assets et l’audio restent des choix réversibles, pas du canon validé. Les textes intégraux absents de la page du couronnement et de la lettre de la galerie est ne sont pas inventés ; ces deux props restent non interactifs. Le manifeste DA 1.7.0 documente cinq déclarations M2 provisoires et six assets du retour M1, sans nouvelle couleur ni approbation artistique présumée. Les déclarations des acteurs et du Chœur restent bloquées pendant l’arbitrage de Ryan.

Les preuves et commandes sont dans [tests/mission-2-unified-20261229/README.md](tests/mission-2-unified-20261229/README.md). Le [rapport d’audit du point d’entrée unique](docs/entrypoint-main-20261230-audit.md) consigne les 19 contrôles et leurs blocages. La suppression de l’ancien alias est publiée dans [a40b794](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/a40b79425a0749d94ccce1f953e214ea73bee62c), puis les tests et la documentation dans [29933ee](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/29933ee906c75cb6d251182d17a98934f8a62afd). Au code HEAD `29933ee`, [publication.json](tests/mission-2-unified-20261229/reports/publication.json) consigne 86 chemins contrôlés, soit 85 blobs existants et une suppression, 21/21 fichiers runtime, 5/5 WAV et 10/10 comparaisons WAV baseline/HEAD ; ces périmètres se chevauchent. Pages reste partiel : l’ancien alias répond encore avec le même texte extrait que le HTML principal et que la mesure précédente, tandis que Actions affiche le run #209 `Pending`. Le HTML brut, les CSS, JavaScript et assets servis ne sont pas comparés et `runtimeDeploymentProven` reste `false`. Le commit documentaire final est vérifié séparément après push, sans auto-référencer son SHA. Les tests Node simulent le DOM, le canvas, WebGL et Web Audio. Ils ne valent ni vrai navigateur, ni rendu GPU, ni écoute réelle, ni mesure de performance, ni playtest humain.

## Archive : Historique de la mission 1 au 24 décembre 2026

Les six commits runtime de cette passe sont :
- [`b911919`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/b911919f08022e3c3ec0356276efe9cfa362b5ff) (30/6, 3 fichiers) : Corrige le sol du moulin et la saisie des PV.
- [`73726b5`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/73726b5f1672c003dfa2c3f599b0fd40351f269e) (38/72, 4 fichiers) : Remplace la cachette du moulin par une note et texture les vannes.
- [`1307c7d`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/1307c7decd6f85eb8e81cc86997060a84e138c19) (285/54, 4 fichiers) : Corrige l’arène, les attaques et la relique de la Mère.
- [`37511de`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/37511de4d6a9c2a6d3495613852e628c8b235b26) (62/120, 5 fichiers) : Termine le rite par un fondu au noir.
- [`cfd1345`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/cfd1345eb82fba75de8b25236061d21d127d757c) (416/17, 3 fichiers) : Ajoute un mode tactile mobile à la mission 1.
- [`fc11a1f`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/fc11a1f387230eb6752f3e458c1537063dc73e04) (9065/89, 21 fichiers) : Rend les PNJ tuables, ajoute la fuite intérieure et corrige les Rôdeurs R3.

À cette étape historique, la candidate était [mission 1 sur GitHub Pages](https://super-ryan-2.github.io/LeFleauDuSangNoir/LeFleauDuSangNoir-Mission1-30min.html). Sur PC, il fallait faire **Ctrl+F5**, choisir **« Jouer la mission 1 »** et cliquer dans le jeu. Sur mobile, il fallait recharger sans cache puis choisir **« Mobile tactile »** : la mission 1 démarrait directement, sans prologue. Ces instructions décrivent l’historique R3, pas la campagne unifiée courante.

Le mode tactile ajoute un joystick, le glissement pour la caméra et les boutons **Épée, E, Saut, Dash, Soin, Lampe et Pause**. Il utilise les Pointer Events multi-touch avec capture et réutilise les systèmes existants. Le mode PC et le pointer lock sont préservés. Les commandes sont masquées pendant les dialogues, pauses et blackouts ; la reprise et le respawn restent contrôlables. « Recommencer le prologue » est masqué dans la pause mobile pour éviter un retour involontaire au mode PC.

Le runtime `fc11a1f` concerne seulement la candidate de la mission 1. Les cinq PNJ présents, quatre fuyards et le villageois aveugle, ont 45 PV et meurent après trois coups de 20 dégâts, avec une mort de 0,9 s. Dans les maisons accessibles, ils fuient directement à l’opposé du joueur à 2,35 m/s avec collisions et continuité aux seuils. Aucun kill ne conditionne un objectif, une clef ou une récompense. Les six frames et les cinq pages de dialogue de l’Aveugle sont inchangées.

Les yeux R3 sont recalés à la demande de Ryan. Le saignement utilise 45 variantes noires ajoutées aux 15 frames de base, soit 60 rasters RLE partagés, sans changer les PV ni les dégâts. Les 33 frames gelées, les 100 couleurs, le Sang Noir `#000000`, les 12 scripts, les cinq Rôdeurs de 45 PV, les deux invocations et le boss de 450 PV sont préservés. Le design global des Rôdeurs, les aplats très massifs du stage 3 et le rendu navigateur restent en attente de validation.

Preuves R3 rejouées sur les fichiers du runtime : syntaxe **12/12**, assets/RLE/préservation/manifestes **431/431** en `PASS_LOGICIEL_SEULEMENT`, runtime Node simulé **338/338** en `PASS_SOFTWARE_ONLY` et contre-tests jetables **9/9**. La planche native contient 60 frames et se régénère à l’identique. Ces compteurs sont distincts des compteurs mobiles précédents et non additifs.

Compteurs mobiles historiques `cfd1345`, non rejoués sur R3 : syntaxe **12/12**, contrôle statique mobile **18/18**, tactile simulé **41/41** avec 90 rendus factices, runtime feedback **26/26**, menu/F3/rite PC **24/24** avec 107 rendus factices et supplément final **91/91** avec 44 rendus factices, ces trois derniers avec `finalMode: "playing"`. Préservation **17/17**, continuité **123/123**, chemins **7/7 avec 4/4**, interactions moulin **72/72**, chemins moulin **38/38 avec 21/21 et trois transitions automatiques**, scène **23/23** en `PASS_PARTIAL_SOFTWARE_ONLY`. Contre-tests finaux **10/10 + 5/5**, moulin **16/16 + 3/3**, détections boss **20/20**. Le rejeu boss est **2/3** uniquement parce que le harnais d’assets historique échoue, avec `baseUnchanged: true` et `knownAssetHarnessFailureOnly: true`.

**Erratum assets :** `tests/test-mere-assets.js:172:66` lit encore `mission1Candidate.newAssets.find(...)`, alors que le manifeste courant utilise `embeddedManifestSync.newEmbeddedAssets`. Le test sort en échec après **34 contrôles réussis** sur `TypeError: Cannot read properties of undefined (reading 'find')`. L’ancien résultat **43/43 est retiré comme preuve courante**. Aucun défaut du jeu n’est confirmé par cette erreur, mais le harnais n’a pas été corrigé sans l’accord de Ryan. L’ancien invariant documentaire **95** lisait d’anciens rapports `stage4` ; il n’est pas rejoué ni revendiqué comme preuve fraîche. Tous les compteurs sont distincts et non additifs.

Preuves logicielles et dépôt seulement. Aucun vrai navigateur, WebGL interactif, appareil mobile, console réelle, capture GPU, écoute réelle, mesure de performance ou playtest humain n'est disponible. Pages à `fc11a1f` reste **PASS_PARTIAL** : le nouveau `tests/r3/reports/native-sheet.json` est servi et comparé exactement, **14 624 octets**, SHA-256 `c05cd46bfc8b37e50bd41144be4f66d106dc7d727bf454ea6efd1cf3205aba51`. Le SVG R3 est reconnu mais son contenu n’est pas lisible comme texte par l’outil. HTML seulement extrait, HTML brut et libellés non comparés, zéro JavaScript servi comparé et `runtimeDeploymentProven: false`. Ne pas rouvrir les URL JavaScript précédemment refusées.

Le lot documentaire est séparé, limité à dix fichiers, sans JavaScript, HTML ou asset. Il référence le runtime `fc11a1f` et ne contient pas le SHA de son propre commit. Le HEAD de `main` fait foi. Aucun playtest humain n'est demandé tant que l'échec du harnais local n'est pas traité ou explicitement arbitré.

## Archive : Mission 2 : runtime intégré et limites

Le dossier `mission-2-40min/` contient le noyau de progression, dix zones avec collisions, les rencontres, la machine à états du Chœur Écorché, le runtime Three.js, les assets, l’audio et l’adaptateur de campagne. Le double saut canonique reste à 5,8 m/s, le dash conserve 7 m avec une entrée analogique normalisée et les reliques restent dans l’inventaire réel malgré leur dépôt visuel.

L’intégration logicielle ne valide pas encore le rendu, la durée, l’équilibrage ou le mix. Les choix réversibles de gravité, plateformes, placements, boucle de boss et checkpoints restent à valider en jeu. Les dialogues repris dans le contenu sont ceux de la bible, sans voix. Voir le [README de mission 2](mission-2-40min/README.md), le [guide de tests complet](tests/mission-2-full-20261229/README.md) et le [guide de la campagne unifiée](tests/mission-2-unified-20261229/README.md).

## Archive : Missions 3 et 4 : slice 3 greybox PC, chantier séparé

`LeFleauDuSangNoir-Mission3.html` et `mission-3-45min/`, puis `LeFleauDuSangNoir-Mission4.html` et `mission-4-50min/`, forment deux pages Three.js séparées pour la slice 3 de la bible (« map ouverte, contre et combo »). Mission 3 : trois approches libres, catacombes optionnelles, sanctuaire à trois verrous, Gardien aux Deux Visages, rite du Regard, tutoriel du contre et inscription de sortie. Mission 4 : quatre quartiers libres, égouts et Colosse optionnels, Rovan non tuable, clef et abattoir, Boucher avec six zones de feu actives, rite de la Chair, Combo de Sang et toits vers le palais. Les parcours logiques vont jusqu'aux écrans de fin, mais ce sont des greybox PC réversibles, pas les missions complètes de 45 et 50 minutes. Périmètre, choix de travail et limites : README de [mission 3](mission-3-45min/README.md) et [mission 4](mission-4-50min/README.md).

L'ancien prototype M3/M4 précédent (commits `f788d59` à `084b191`, récupérables dans l'historique) reste supprimé à la demande de Ryan. Le noyau pur, les options, l'audio, le runtime, la feuille de style et les tests sont partagés depuis `mission-3-45min/` ; les deux pages chargent `mission-1-30min/js/three.r128.min.js` sans le modifier. Aucun fichier des missions 1 et 2, aucune frame gelée, palette, asset partagé, manifeste DA ou document canonique n'est modifié par ce chantier.

Quatorze défauts techniques ont été reproduits sur la baseline puis corrigés dans le [commit `df1742c`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/df1742c588ab7ab505002f373ff75fb11394795e) : attaque Combo fantôme après une entrée souris/clavier simultanée, mesh de fiole visible après ramassage, épée à travers un mur, ennemi téléporté sur une plateforme, dash figé pendant une emprise, auto-soin du Choriste dans deux cas, soin non interrompu par Combo2, HUD de fin trompeur et cinq répétitions clavier F, M, Échap, J et E. Les témoins du même côté, la barricade frappable, le verrou de trois secondes du Choriste, le troisième coup du Combo et l'invulnérabilité du début du dash sont couverts par les contre-tests.

Tests exécutés sur la candidate sous Node, logiciels uniquement : 74 contrôles principaux, dont 15 tests adversariaux ajoutés, 111 contre-tests de mutation et de reachabilité, 41 contrôles de traversal, 15 contrôles avec Web Audio factice, puis smoke tests runtime avec DOM et Three.js factices sur 35 frames M3 et 40 frames M4. Le harnais A/B externe passe de 1 réussite et 14 échecs sur la baseline à 15/15 sur la candidate. `node --check` passe sur les 15 JavaScript de la candidate, tests inclus. Ces compteurs sont distincts et non additifs. Ils ne mesurent ni le rendu, ni le réseau, ni les performances.

Aucun vrai navigateur, WebGL, capture GPU, écoute réelle, mesure de performance, appareil tactile ou playtest humain n'a été réalisé. Les durées de 45 et 50 minutes ne sont pas validées. Rovan reste facultatif pour ouvrir l'abattoir, la Sentinelle d'élite utilise des statistiques de base, les Veines ne sont pas réellement placées sur les murs et plafonds, la vision de l'archive reste des pages de dialogue et le sous-titre de la fiole des catacombes ne décrit pas tous les resets. Les sauvegardes de jeu v1 ne sont pas migrées vers le format v2. Une reprise manuelle en cours de boss recrée le boss éveillé à pleine vie tout en conservant les PV du joueur ; ce comportement v2 est documenté et reste à arbitrer, sans refonte silencieuse du format. Ces points et les textes provisoires restent à arbitrer.

Le [rapport d'audit post-travail](docs/mission-3-4-slice3-audit.md) consigne les 19 contrôles, les preuves, les corrections et les blocages sur le commit audité.

## Archive : Contenu

- `LeFleauDuSangNoir-Mission3.html` et `mission-3-45min/`, puis `LeFleauDuSangNoir-Mission4.html` et `mission-4-50min/` : slice 3 greybox PC des missions 3 et 4, avec parcours logiques jusqu'aux écrans de fin, correctifs techniques et tests Node partagés, sans validation navigateur ni durée validée.
- `LeFleauDuSangNoir.html` : point d’entrée unique de la campagne ; l’ancien alias `LeFleauDuSangNoir-Mission1-30min.html` est supprimé.
- `mission-2-40min/` : noyau, monde, simulation, runtime Three.js, assets, audio, campagne et tests de la mission 2.
- `mission-1-30min/` : sources JavaScript et CSS de la mission 1 et du menu commun.
- `assets/images/Jeu` : 5 planches PNG du jeu, avec leurs statuts détaillés dans `docs/index-references-DA.md`.
- `assets/images/References` : 4 designs Drive validés. Les propositions 16 bits n’ont plus de copie JPG locale, mais leurs liens Drive restent documentés.
- `Mission 1` : dialogue de l’Aveugle à réécrire, puis notes, scénario exact et gameplay de la mission.
- `docs` : [GDD opérationnel](docs/GDD.md), bible canonique, audit, index du projet, index DA, sources des images, pipeline DA commun et manifeste des palettes.
- `assets/audio/Gallia_Valmire_Music` : 5 WAV, script de génération, composition, guide d’intégration et vérifications techniques.
- `SHA256SUMS.txt` : empreintes des fichiers de cet espace de travail.

L’ancien HTML autonome incorpore ses assets. La candidate Pages charge ses scripts et styles locaux depuis `mission-1-30min/`, sans média distant. Les PNG de `assets/images/Jeu` sont des planches de contrôle et d’aperçu, pas des fichiers à charger séparément. Les quatre planches R2 sont produites à partir des scripts inline extraits de l’ancien HTML, puis rendues logiciellement. Ce ne sont pas des captures de navigateur.

## Archive : Statuts à respecter

La bible et l’audit sont les références de design, sous réserve des arbitrages explicites plus récents de Ryan. LeFléauDuSangNoir est le jeu en développement, appelé à être amélioré continuellement. La campagne unifiée enchaîne la mission 1 restaurée et la mission 2 dans le même point d’entrée. Le tutoriel du dash, les murmures et la réflexion finale sont conservés; après le rite, le fondu au noir et le relais direct vers la mission 2 remplacent l’ancienne sortie `#exit-path` selon les arbitrages du 30 décembre. Le code et les simulations ne remplacent ni le vrai navigateur ni le playtest.

Les **24 frames de villageois**, les **6 frames du villageois aveugle** et les **3 rasters de cadavres** sont préservés à l’identique. Ryan a validé le design des villageois et des six frames de l’Aveugle : ne plus les modifier. Cette validation ne porte pas sur le dialogue de l’Aveugle ni sur un rendu dans un vrai navigateur.

Le principe des Rôdeurs est arbitré, mais **leur design visuel reste en attente de validation**. Les corrections R2 des yeux, toits, HUD, épée, lanterne et prologue sont également des propositions en attente de ton accord. Les autres propositions 16 bits conservent le statut indiqué dans les index. Le Sang Noir reste strictement `#000000` ; le sang humain rouge est réservé à l’Aveugle non infecté.

Les tests consignés pour la version Three.js sont simulés sous Node et Python. Les exports prouvent le contenu des scripts inline ou externes du build ; les aperçus sont ensuite des rendus logiciels. Ils ne prouvent ni le rendu dans un vrai navigateur, ni une écoute réelle, ni les performances, ni un playtest humain.

Pour le détail des compteurs, de l’erratum assets et des limites de la candidate `fc11a1f`, voir l’état courant ci-dessus, le [rapport de mission](docs/mission-1-30min-audit.md) et le [rapport de validation](docs/mission-1-30min-validation.json). Les anciens compteurs d’assets et d’invariants documentaires ne sont pas repris comme preuves actuelles.

Aucun fichier `.uproject` ou `.blend` n’a été trouvé dans les sources rassemblées ici. Ce dossier n’est donc pas présenté comme un projet Unreal ou Blender complet. La stack de travail actuelle est Three.js dans Vibe Work.

## Archive : Ancienne version autonome : Valmire en sprites 2D

Cette section historique décrit l’ancienne version autonome autrefois appelée `LeFléauDuSangNoir.html`. Ce nom désigne maintenant le point d’entrée unifié de la campagne ; ne pas appliquer ces anciennes descriptions au build courant. L’ancienne version autonome incorporait Three.js r128 et sa licence MIT et possédait sa propre adaptation impérative du jeu. Les sections suivantes sont conservées comme historique technique, pas comme documentation de la campagne unifiée.

### Prologue automatique

**Nouvelle partie** lance une cinématique de trois tableaux digitisés en 384 × 216, sans voix. Les premier et troisième textes sont inchangés. Le deuxième devient : « Personne ne sait réellement d’où vient le Fléau. Il a d’abord attaqué et contaminé les récoltes, puis il est devenu une maladie qui s’est répandue parmi les habitants. » Cette phrase décrit la connaissance publique incomplète au début du jeu ; elle ne change pas la vérité cachée révélée plus tard. Les tableaux durent 16,5, 11,5 et 17,5 secondes, puis un fondu au noir de 1,15 seconde précède la première personne. Leurs rasters RLE sont inchangés.

La lecture et le redémarrage sont automatiques. Il n’y a **ni chapitre, ni compteur, ni bouton, ni avancement par clic, Entrée ou Espace**. Les anciens libellés « IMAGE EN COURS », « PASSER LE PROLOGUE » et `I / III` ont été supprimés. **Échap ouvre seulement la pause.** Le menu conserve ses propres boutons ; cette suppression concerne le prologue.

En R2, seuls le recadrage, les braises et le fondu sont animés. Les réseaux de lignes noires arbitraires, le grain et le tracking pendant la cinématique sont supprimés.

Le fichier `assets/images/Jeu/apercu-prologue-digitise.png` montre neuf échantillons produits par les fonctions extraites du HTML et les trois textes. Il s’agit d’un rendu logiciel, pas d’une validation du rendu réel dans ton navigateur.

### Carte agrandie et exploration

La première personne commence dehors de Valmire au point `[0, 1.6, 38]`. Les limites de la version actuelle sont x ±16 et z −36…40, avec une entrée du village à z 7,2. Le décor compte 14 maisons et 13 colliders, 67 obstacles circulaires, 27 arbres, 35 props, 6 feux et 14 cadavres.

En R2, chacune des 10 maisons ordinaires possède deux vrais pans 3D qui partagent exactement les deux sommets de leur faîtage, soit 20 pans. Les murs latéraux montent jusqu’aux égouts et les pignons avant/arrière sont conservés. Cela relie les deux pans d’une même maison ; cela ne crée pas de passerelle entre des maisons différentes. Chapelle, moulin et ruines sont inchangés.

Quatre villageois génériques fuient vers des maisons à l’entrée, disparaissent puis referment les portes avec un impact procédural. Leur fuite accélère quand le joueur approche. Leur marche est synchronisée avec la distance réellement parcourue, avec une respiration discrète au repos et une pose figée pendant la pause. L’objectif passe de `ENTRER DANS VALMIRE` à `ENQUÊTER SUR VALMIRE`. La pause fige la fuite ; le démarrage, la réinitialisation et le retour au menu restaurent les villageois et les portes.

La scène canonique de la témoin est intégrée sur une façade existante : ouverture, observation, murmure « Éteins ta lumière... il verrait... », fermeture brutale avec le claquement existant, puis corps aux veines noires sur le seuil. Les sous-titres restent non modaux sur PC et tactile. Le corps n’ajoute ni cible ni examen obligatoire, et `door-shadow` ainsi que son texte sont inchangés.

Cette expansion agrandit le jeu sans changer la structure canonique très linéaire de la mission. Elle ne prétend pas implémenter toute la mission, la Mère des Cendres, les reliques ou la progression canonique.

### Rôdeurs et combat

Cinq Rôdeurs provisoires sont placés dans la carte : trois sur le chemin du moulin, puis deux à l’extérieur du moulin. Aucun n’occupe les maisons ou la rue du village. Le premier aggro sur le chemin affiche un tutoriel d’épée facultatif, sans kill requis. Ce sont d’anciens villageois infectés, avec une allure de mort-vivant, des yeux rouges sur les frames avant et de profil, aucun œil rouge au dos et du Sang Noir strictement noir. Ils attaquent au corps à corps et sont distincts du Porteur, sans son armure.

En R2, les iris sont replacés d’après les repères mesurés sur la source : pixels front `[23,9]` et `[26,9]`, side `[30,9]`, iris `#b52a2d`, orbite `#6f1518` au-dessus. L’ancien highlight `#f05a44` est supprimé. Les 15 frames restent une proposition, pas un design figé.

Leur design visuel n’est **pas validé**. Juge `assets/images/Jeu/apercu-rodeurs-proposition.png`, extraite du HTML R2, avant de figer ces 15 frames.

Valeurs de travail, à ajuster par playtests :

- Rôdeur : 45 PV, vitesse 1,1, aggro à 8 unités, portée 1,2, télégraphe 0,8 s, cooldown 1,4 s, récupération 0,65 s, 18 dégâts et deux télégraphes simultanés maximum.
- Épée : 20 dégâts, portée 2,2, arc 100°, cooldown 0,65 s. Trois coups touchés tuent un Rôdeur. Un coup manqué ne déclenche pas de son d’impact.
- Aucun kill de Rôdeur ne conditionne l’objectif, une mission, une clef ou une récompense.

### Assets natifs et autres corrections R2

- `assets/images/Jeu/assets-natifs-build-r2.png` présente les **91 textures réellement instanciées** par le build, avec leurs dimensions et leur statut. SHA-256 : `337a0f8645f0d23fe1d62593d96bb2700a4fabd398bdfc1b572a9fd82ded538a`.
- `assets/images/Jeu/corrections-natives-r2.png` compare les anciens et nouveaux toits, épée, lanterne et HUD. SHA-256 : `9d12c1cc19249b09896b87539a1be37b0eac8030bfdc34a99bf36cdacbd7fb63`.
- Le HUD ne contient plus `REC · SP`, ni préfixe terminal, ni segments lumineux. La proposition est une jauge horizontale unie de 132 × 6 pixels CSS, couleur `#8a8068`, pilotée par `style.width`.
- L’épée native 64 × 96 a une longue lame, une garde, une poignée et un pommeau. La lanterne native 24 × 32 a un anneau, un chapeau, des montants, une croisée et une base médiévaux. Leurs mécaniques ne changent pas.

Ces éléments R2 sont des **propositions en attente de ta validation**. Les planches distinguent textures extraites, géométries projetées et reconstitution HTML/CSS ; aucune n’est présentée comme une capture de navigateur.

### Sound design procédural

Le jeu synthétise sans voix un drone, le feu et ses crépitements, des pas espacés de 1,45 unité de monde, le souffle de l’épée, des impacts uniquement sur les coups confirmés, les alertes et télégraphes des Rôdeurs, les portes, la cloche et les transitions.

Le son démarre après un geste utilisateur et peut être coupé dans les options. Les événements ont été vérifiés avec un Web Audio simulé. **Aucune écoute réelle ni validation du mix n’a été effectuée.** Cette synthèse temporaire ne remplace pas le pack WAV ni le mix final.

### Pipeline DA commun pour les assets actuels et futurs

`docs/DA-PIPELINE.md` et `docs/da-manifest.json` constituent la règle de production du jeu :

1. Conserver la source originale et son SHA-256.
2. Détourer ou recadrer sans écraser la source.
3. Réduire à la résolution native déclarée et appliquer les réglages de la famille.
4. Quantifier vers une palette fixe versionnée avec un dithering ordonné Bayer 4×4.
5. Encoder en RLE hors ligne ou dessiner exclusivement via `pixelTexture()` puis `px()` pour les textures procédurales.
6. Afficher en nearest-neighbor, sans lissage ni mipmaps.
7. Extraire les textures, géométries et opérations effectivement instanciées par les scripts inline ou les fichiers JavaScript externes du build, puis produire et inspecter une planche native. Ne pas utiliser une planche reconstruite séparément comme preuve du build.
8. Lancer les tests de palette, de RLE et de collisions, ainsi que les comparaisons natives avant/après, avant livraison.

Les familles `surface` et `fire` contiennent respectivement 32 et 12 couleurs fixes. La palette des personnages compte 100 couleurs avec les Rôdeurs provisoires. Les 72 couleurs initiales et les 85 couleurs précédentes sont conservées.

Tout nouvel asset doit déclarer dans le manifeste sa source, sa résolution, sa famille, sa palette et son statut de validation. Toute nouvelle couleur impose une révision explicite du manifeste et des tests. Les 33 frames préservées et les Rôdeurs déjà quantifiés hors ligne sont exclus du filtre global ; ne jamais modifier une clé préservée pour « améliorer » le rendu.

### Villageois aveugle et dialogue

Le villageois anonyme reste près de la chapelle. Son bandana brun-gris est sale, vieux et sombre ; son sang humain rouge et ses coulures sont confinés à ses six frames validées. Il ne rejoint pas la fuite.

Sa conversation en cinq pages est **optionnelle** : elle ne donne ni mission, ni clef, ni solution d’énigme, ni récompense, et ne change pas l’objectif. Les cinq textes sont conservés sans réécriture dans `Mission 1/dialogue-villageois-aveugle.md`. Modifier ce Markdown ne met pas automatiquement le HTML à jour : renvoie ta version pour intégration.

### Commandes

- WASD : se déplacer.
- Souris : regarder ; clic pour capturer le pointeur, ou maintien et glissement si la capture est refusée.
- Clic gauche : attaque d’épée pendant le jeu.
- F : lanterne.
- E : interagir uniquement lorsqu’une cible est disponible, puis faire défiler et fermer un dialogue.
- Échap : pause. Pendant le prologue, aucune autre commande ne fait avancer la cinématique.

Les options règlent le son procédural, le grain, les feux, la lanterne, les tremblements, les clignotements, le champ de vision et la taille des textes.

### Vérifications du 22/12/2026

Version R2 actuelle après renommage et harmonisation des libellés : **2 273 754 octets**, SHA-256 `77b61510496ee0e326ea46e6a16cdeb4507a1a17f6dc377b8e430ad5fb359247`.

Résultats PASS consignés pour le build R2 testé avant ces changements de nom et de libellés :

- Noyau : 91 textures et 190 797 opérations, dont 49 textures de personnages digitisées ; 33 frames préservées et 15 frames de Rôdeur.
- Environnement : 164 plans dont 158 statiques et 6 dynamiques, 245 meshes/sprites ; runtime avec 178 décors statiques et 20 pans de toit.
- Assets natifs avant/après : 362/362 contrôles. Seules les textures R2 déclarées changent ; les 33 frames préservées et les rasters RLE du prologue restent identiques.
- Runtime simulé : prologue automatique, entrées manuelles ignorées, redémarrage automatique, entrée frame 771, Aveugle accessible frame 1496, combat intégré, cooldown, coup manqué sans impact, mort/reset, objectif indépendant des kills et pas espacés de 1,45 unité.
- Combat isolé : 29/29 contrôles.
- Contrôles statiques : 190/190.
- Police : 26 964/26 964 contrôles, 109 caractères sources ; cela ne prouve pas son rendu à l’écran.
- Canvas React existant : 20/20 contrôles, inchangé.
- Collisions : 208 parcours et 880 cas adversariaux ; sonde supplémentaire à 0 échec et 0 chevauchement non résolu.
- Prologue : 15 contrôles de frames, neuf échantillons natifs totalisant 174 opérations et anciennes commandes manuelles ignorées.
- Planches Rôdeur et prologue : SHA-256 `ce8644408723559adde3b96d1bb5aaac0c1d486cfa3cfc35334a8a1997f59e14` et `aac0dcfa5c9d8b277a611aca92ff1cd0f6903ada92825332beaa477f804acdb3`.

### Limites de validation

Ces résultats ne constituent pas une nouvelle validation du fichier actuel. DOM, Canvas, WebGL et Web Audio sont simulés. Les exports prouvent le contenu du build, mais les aperçus logiciels ne valident ni l’éclairage réel, ni la mise en page CSS, ni le WebGL, ni la police à l’écran. Aucun test dans un vrai navigateur, aucune écoute réelle, aucune mesure de performance et aucun playtest humain n’a été réalisé.

Ta capture contient deux barres verticales absentes des builds examinés. Elle peut provenir d’un autre build ou d’un cache, sans que cette cause soit affirmée. Si la différence persiste, vérifie d’abord quel fichier est ouvert et quelle version le navigateur a chargée.

Le rendu du prologue, des décors et des personnages, la capture du pointeur, les collisions, la frappe, les Rôdeurs, le HUD, les menus, le sound design et les performances restent à tester par Ryan. Toutes les propositions visuelles R2 attendent ton accord. Cette version ne valide ni la durée cible, ni la sensation de combat, ni la mission canonique complète.

## Archive : Organisation retenue

La campagne Pages utilise uniquement `LeFleauDuSangNoir.html` à la racine et ses sources dans `mission-1-30min/` et `mission-2-40min/`. L’ancien alias de mission 1 est supprimé et ne doit pas être recréé. `assets/images` ne contient que `Jeu` et `References`. L’ancien dossier de travail local reste historique et n’est pas une source de publication. Les six propositions JPG locales ont été supprimées à ta demande ; leurs références Drive restent dans les index. Le dossier `Mission 1` accueille les dialogues, notes, scénario exact et gameplay de la mission.

Le canvas séparé « Le Fléau du Sang Noir : prologue et mission 1 » existe toujours dans Vibe. Cette réorganisation locale ne l’a pas supprimé ; ne pas le modifier sans demande explicite.

## Archive : Audio

Les WAV du pack sont en PCM 16 bits, stéréo, 44 100 Hz. Le guide `LISEZ_MOI.txt` du pack explique leur usage et leur intégration conseillée. Les fondus, le ducking et le mix final restent à produire et à écouter dans le jeu. Le sound design procédural du HTML Three.js est un ajout temporaire distinct, également à écouter.
