# Audit de cohérence de LeFléauDuSangNoir

**Santé :** la bible intégrale est intégrée et les contradictions vérifiées ont été corrigées. Les 24 frames de villageois et les 6 frames du villageois aveugle sont validées ; avec les 3 rasters de cadavres, ces 33 assets sont gelés. La version Three.js R2 de LeFléauDuSangNoir, jeu en développement continu, applique le pipeline DA commun, une carte agrandie, cinq Rôdeurs provisoires, un sound design procédural et des corrections des yeux, toits, HUD, prologue, épée et lanterne. Ses planches sont extraites directement des scripts inline du HTML, puis rendues logiciellement. Restent explicitement ouverts la validation visuelle de toutes les propositions R2, le rendu réel dans un navigateur, la continuité des reliques, l’emplacement de la clef de cire, la réécriture du dialogue de l’Aveugle, les autres validations 16 bits, les écoutes et les playtests humains.

**État technique courant :** la candidate Pages ajoute bien un bouton **Mobile tactile** en complément du PC, avec commandes simulées 41/41. Cela ne constitue pas une validation sur appareil mobile. L’ancien résultat d’assets 43/43 est retiré : le harnais local échoue après 34 contrôles réussis sur un ancien schéma de manifeste. Aucun défaut du jeu n’est confirmé par cette erreur, et aucun playtest n’est demandé tant qu’elle n’est pas traitée ou arbitrée.

## Périmètre et méthode

- **Date :** 22 décembre 2026, avec harmonisation et passes de correction les 23 et 24 décembre 2026.
- **Source principale :** canvas « Gallia : bible de jeu complète », version lue intégralement, empreinte SHA-256 `82ffaf7a5224335fb803cad4a3dff1bf3651ea65abd2760aa8b8b8a1ef69e27b`.
- **Destination :** [Bible canonique complète](knowledge://knowledge/gallia-horror/bible-canonique.md), créée à partir de cette version avec des corrections ciblées, puis indexée dans [LeFléauDuSangNoir](knowledge://knowledge/gallia-horror/KNOWLEDGE.md).
- **Autres références :** arbitrages narratifs, audio et direction artistique déjà présents dans Apprentissages.
- **Anciennes versions techniques :** le canvas « Gallia : prototype jouable de Valmire » a été consulté uniquement pour vérifier son statut de dérivé technique, jamais comme source de design. Le canvas « Le Fléau du Sang Noir : prologue et mission 1 » a ensuite été étendu et audité séparément, sans devenir une source de canon.
- **Exclusion :** aucun ancien texte Drive n’a été utilisé ou réintroduit. Seules les références des images créées pour le projet sont conservées.
- **Nature du contrôle :** audit documentaire statique, tests automatisés du noyau, DOM simulé et Canvas 2D instrumenté sous Node, extraction des scripts inline du HTML et rendus logiciels des textures, géométries et échantillons du prologue. Cela prouve le contenu exporté du build, mais ne remplace ni un vrai navigateur, ni un playtest humain, ni une inspection du projet Unreal, ni la validation visuelle des images par Ryan ou sur Xbox.

## Constats par ordre d’impact

### 1. P0 : l’origine du Fléau et la cause de l’amnésie brouillaient le twist

- **Sources :** sections 3, 10 et 18 de la bible source ; rubrique « Vérité narrative » de l’index.
- **Problème :** « Personne n’en connaît l’origine » contredisait les connaissances du roi, de Lucian et du Porteur. Dans le dialogue de la mission 6, la perte de mémoire semblait causée par le roi, alors que le canon indique que le sceau de Lucian en est la cause et que le roi exploite ensuite l’oubli.
- **Correction appliquée puis révisée par Ryan :** le prologue public dit maintenant « Personne ne sait réellement d’où vient le Fléau. Il a d’abord attaqué et contaminé les récoltes, puis il est devenu une maladie qui s’est répandue parmi les habitants. » Cette formulation décrit la connaissance publique incomplète au début du jeu ; elle ne nie pas la vérité cachée du Porteur, de Lucian et du roi. Lucian explique plus tard qu’il a scellé le Porteur pour sauver ce qui restait, puis que le roi a profité de son oubli.
- **Statut :** corrigé, sans changer l’identité du joueur ni la révélation finale.

### 2. P0 : une capacité était utilisée avant son déblocage et les boss étaient trop restrictivement qualifiés

- **Sources :** sections 2, 9, 14 et 16 ; progression des missions dans l’index.
- **Problème :** la Frappe du Fléau était censée ouvrir les gardes du Champion alors qu’elle n’est débloquée qu’après sa défaite. Par ailleurs, « boss créature » pour les cinq premières missions convenait mal au Champion de Gallia, qui est un gardien corrompu.
- **Correction appliquée :** la Frappe sert désormais aux ennemis post-Champion, à la porte blindée et à Lucian en phase 2, avec interdiction explicite pendant le combat du Champion. Les cinq premiers boss sont décrits comme « gardiens d’une relique ».
- **Statut :** corrigé, progression inchangée.

### 3. P1 : la continuité physique des reliques n’est pas arbitrée

- **Sources :** dépôts des reliques dans les sections 4 et 6 à 9 ; réunion dans les sections 10 et 17 ; inventaire narratif et sauvegarde dans les sections 20 et 21.
- **Problème :** les missions 1 à 5 déposent les reliques sur des puits, reliquaires ou autels, puis la mission 6 semble les transporter jusqu’aux reliquaires du sanctuaire. Le texte ne dit pas si elles sont conservées, récupérées ou convoquées à distance.
- **Action appliquée :** un encart « Point à trancher » a été ajouté dans la section 2. Aucune règle d’inventaire n’a été inventée.
- **Statut :** **ouvert**. Ryan doit choisir entre conservation dans l’inventaire, récupération physique ou convocation rituelle à distance, puis harmoniser les scènes et la sauvegarde.

### 4. P1 : les rencontres différaient entre le bestiaire et les plans détaillés

- **Sources :** sections 10, 15 et 17, missions 1, 3, 4 et 6.
- **Corrections appliquées :** les Veines rampantes ont été ajoutées au bestiaire de la mission 3 et les Choristes à celui de la mission 4, conformément aux plans. Les gardiens de la mission 6 apparaissent maintenant après le troisième reliquaire dans les deux sections.
- **Arbitrage mission 1 appliqué :** cinq Rôdeurs principaux de 45 points de vie sont rencontrés séparément, avec un en zone 2, un en zone 3, un en zone 4 et deux en zone 6. Les sections 15 et 17 portent maintenant cette même répartition. La Mère des Cendres invoque deux Rôdeurs affaiblis supplémentaires, une seule fois en phase 2.
- **Arbitrage boss du 23 décembre 2026 :** à la demande explicite de Ryan, le balayage de braise peut être évité par un saut d’au moins 0,35 m, sans rendre les autres attaques inoffensives pendant un saut. Chaque coup du boss déclenche une impulsion de tremblement bornée et désactivable. La candidate Pages remplace aussi l’ancien dessin procédural par une numérisation en trois frames de la référence validée ; son rendu 16 bits, le timing du saut et le confort du tremblement restent à valider par Ryan.
- **Statut :** corrections vérifiées appliquées et **comptage des Rôdeurs clos**. Le noyau de cette ancienne version canvas teste ce total de cinq rencontres principales et deux invocations uniques ; l’équilibrage reste à valider par playtests. Le nouvel arbitrage du balayage est intégré à la bible, sans déclarer la candidate Pages validée.

### 5. P1 : la direction artistique et les fiches personnages devaient être synchronisées avec les arbitrages récents

- **Sources :** sections 3, 4, 5 et 20 ; rubriques « Direction artistique », « Fin et crédits » et « Scénario des six missions » de l’index.
- **Corrections appliquées :**
  - style général remplacé par un pixel art 16 bits sombre, inspiré des contraintes techniques de Basilisk SNES sans copie de sprites ou décors, avec pixels visibles, palette limitée et dithering ;
  - Sang Noir strictement noir, jamais rouge ; yeux rouges et signaux de gameplay distingués du sang ; brouillard de la Cité-Noire assombri et Veine rampante décrite comme noire avec contour visuel ;
  - la fiche du villageois aveugle précise qu’il est un témoin secondaire optionnel, blessé et aveuglé pendant l’attaque, avec un bandana sombre, sale et vieux ; son sang humain est rouge car il n’est pas infecté, tandis que le Sang Noir reste strictement noir ;
  - Valmire se déroule de nuit après une attaque d’habitants transformés, avec cadavres, incendies, maisons délabrées et sales, bleu nuit et lueurs orange ;
  - les indices de reconnaissance du Porteur et « il était déjà ici » sont conservés ;
  - les références visuelles distinguent les quatre designs validés des six propositions 16 bits en attente. Le Porteur noir, Lucian blanc et le Rôdeur sont distingués, et la visibilité limitée aux avant-bras en première personne est explicitée ;
  - l’encre animée du prologue et des crédits est conservée dans un traitement 16 bits plutôt que supprimée.
- **Validations encore ouvertes :** validation des autres propositions 16 bits et de toutes les corrections R2 (Rôdeurs, toits, HUD, épée, lanterne et prologue), puis test de lisibilité dans un vrai navigateur. Le pipeline commun de résolution, palette, Bayer 4×4 et nearest-neighbor est défini pour le jeu en développement, sans constituer une optimisation SNES de production. Les planches R2 sont extraites du build, mais leurs rendus logiciels ne valent pas validation visuelle par Ryan.
- **Statut :** arbitrages intégrés ; les assets ne sont pas déclarés finalisés.

### 6. P1 : la séquence finale contenait des raccords temporels et spatiaux ambigus

- **Sources :** sections 10, 17 et 18, approche du sanctuaire, révélation, transition de phase et fin.
- **Problème :** Lucian demandait de « poser les reliques » alors qu’elles formaient déjà la Couronne. La formule était achevée pendant la transition, puis le rituel semblait de nouveau être achevé à la fin. La fin passait du sanctuaire à la salle du trône sans transition et qualifiait de « neutre » un texte volontairement trompeur.
- **Corrections appliquées :** « Pose la Couronne » dans les deux scripts ; formule achevée pendant la transition de phase, puis « geste final du rituel » après Lucian ; retour explicite du Porteur dans la salle du trône, Lucian resté dans le sanctuaire et texte officiel volontairement trompeur.
- **Statut :** corrigé. Lucian reste épargné, l’aube reste trompeuse, les survivants s’agenouillent et aucune scène post-crédits n’est ajoutée.

### 7. P1 : la source de vérité, la stack et le statut des anciennes versions prêtaient à confusion

- **Sources :** ancienne rubrique « Intégration à Vibe Code » de l’index ; préambule de la bible et sections 20 et 21 ; écran d’accueil, récompense et message de fin de l’ancienne version.
- **Problème :** l’index renvoyait à une copie de plugin et faisait du canvas la source concurrente. Unreal Engine 5.9 et Blender pouvaient être pris pour le choix définitif. L’ancienne version canvas débloque le dash après un seul Rôdeur, contrairement à la bible qui le place après la Mère des Cendres et le rite.
- **Corrections appliquées :** Apprentissages est déclaré source unique, avec la bible et cet audit comme lectures obligatoires. La stack de travail actuelle est Three.js dans Vibe Work ; Unreal et Blender sont mis de côté pour cette phase et les outils définitifs resteront liés aux vertical slices. L’état des projets réels doit être revérifié avant tout portage. Les anciennes versions canvas sont classées comme preuves techniques non canoniques. Le dossier local LeFléauDuSangNoir est désormais le jeu principal en développement.
- **Statut :** règles corrigées dans Apprentissages. Cette correction documentaire initiale ne modifiait ni le canvas source ni l’ancienne version ; l’extension autonome ultérieure est consignée séparément au constat 9.

### 8. P2 : plusieurs libellés pouvaient laisser croire à une mécanique ou à une voix différente

- **Sources :** section 17, porte du monastère, sortie de la Cité-Noire et souvenirs du sanctuaire ; section 20, version audio de travail.
- **Corrections appliquées :** « Tutoriel du dash » devient « Réutilisation du dash » puisqu’il est acquis en mission 1 ; le raccourci de la mission 4 mène vers la sortie de la Cité-Noire ; une phrase de souvenir est lue en sous-titres plutôt qu’entendue ; la synchronisation audio visait alors la version Unreal envisagée.
- **Statut :** corrections éditoriales appliquées, sans changement de mécanisme.

### 9. Ancienne version canvas autonome : prologue et mission 1 audité

- **Périmètre :** canvas « Le Fléau du Sang Noir : prologue et mission 1 », candidat publié avec SHA-256 `2cd422b7aab258023b9e19ac2c1e9c8cbcc869fed8187e266eb5f8cfc544d918`. Le parcours va du menu au prologue, traverse les neuf zones de Valmire et se termine à la sortie vers le Monastère des Veines.
- **Tests automatisés :** 12/12 tests du noyau, 14/14 tests DOM simulé, 6/6 tests de rendu Canvas instrumenté et 33/33 contrôles statiques passent sous Node, avec vérification de la syntaxe JavaScript. Les tests couvrent deux parcours intégraux et les deux choix de dialogue, les sauvegardes et reprises, les morts hors boss et contre le boss, le soin interruptible, le dash, la reachabilité des interactions, le reflet unifié du puits, les cinq Rôdeurs principaux, les deux invocations, les quatre attaques du boss et les piliers protecteurs.
- **Cohérence vérifiée à cet audit historique :** les trois textes étaient alors identiques à la bible ; le joueur reste le Porteur et Lucian reste distinct ; aucun œil rouge n’apparaît dans le prologue ; le Sang Noir reste noir ; la récompense suit le boss et le rite ; les options et la progression utilisent des stockages distincts ; aucun asset distant, élément audio/vidéo externe ou réseau n’est requis. Ce canvas séparé n’a pas été synchronisé avec le deuxième texte public R2 arbitré ensuite. Sa copie locale et ses tests ont ensuite été retirés du dossier de travail à la demande de Ryan, sans supprimer le canvas.
- **Direction artistique :** cette ancienne version reprend Valmire bleu nuit/orange, la Mère squelettique au cœur orange et le Porteur noir. Ses géométries et ses sprites procéduraux restent techniques ; le villageois aveugle et les Rôdeurs ne valident pas les propositions 16 bits en attente.
- **Limites :** les DOM et Canvas sont simulés dans Node, sans rendu dans un vrai navigateur. Aucun playtest humain, test tactile ou manette physique, mesure de performance ou validation Xbox/Unreal n’a été réalisé. Le parcours condensé ne valide ni la durée cible ni la sensation de combat. La synthèse Web à 120 BPM ne possède pas les fondus, le ducking et le mix final du pack WAV.
- **Statut :** ancienne version technique complète sur son périmètre condensé selon les tests simulés, pas une vertical slice de production validée. Les canvas « gallia-scenario » et « gallia-prototype » sont inchangés.

### 10. P1 : le guide de Valmire est devenu un témoin optionnel

- **Sources :** arbitrage direct de Ryan du 22 décembre 2026, sections 4, 5, 6, 10, 17, 18 et 20 de la bible, ainsi que les sources de la version HTML autonome.
- **Arbitrage :** le vieil homme n’a plus de nom affiché et n’est plus un guide. Le joueur doit enquêter sur Valmire ; parler au villageois aveugle pour connaître son témoignage est facultatif.
- **Corrections appliquées :** suppression de sa mission obligatoire, de la clef qu’il remettait, de son aide sonore dans le moulin et de son rôle d’indice principal dans le twist. Les indices environnementaux et les autres villageois portent la révélation. Son bandana est sombre, sale et vieux. Son sang humain est rouge parce qu’il n’est pas infecté, sans modifier le Sang Noir strictement noir.
- **Dialogue :** l’ancien texte n’est plus présenté comme validé. Il est conservé dans un fichier de travail pour réécriture par Ryan, sans remplacement rédigé à sa place.
- **Vérification technique du HTML Three.js :** l’état actuel est consigné au constat 11. Les 24 frames de villageois, les 6 frames de l’Aveugle et les 3 rasters de cadavres sont préservés à l’identique, ainsi que les 72 couleurs initiales et les 85 couleurs de la palette précédente. Ryan a validé le design des six frames de l’Aveugle ; cela ne vaut ni test dans un vrai navigateur ni validation de son dialogue.
- **Statut :** arbitrage intégré à la bible et aux sources du jeu en développement. **Restent ouverts :** l’emplacement précis de la clef de cire, la réécriture puis l’intégration du dialogue et le test du rendu réel dans un navigateur.

### 11. P1 : pipeline DA commun, prologue automatique, carte agrandie, Rôdeurs et sound design

- **Sources :** arbitrages directs de Ryan du 22 décembre 2026, manifeste `da-manifest.json`, guide `DA-PIPELINE.md` et rapports de la version Three.js.
- **DA commune :** la source originale et son SHA-256 sont conservés ; les assets passent par une résolution native déclarée, une palette fixe versionnée, Bayer 4×4 et le nearest-neighbor. Une planche numérisée utilise un RLE hors ligne décodé par `daRawFill` sans `px()` ni requantification ; une texture procédurale utilise exclusivement `pixelTexture()`/`px()`. Tout nouvel asset doit être déclaré dans le manifeste avec sa source, sa résolution, sa famille, sa palette et son statut. Les 33 frames préservées, les 72 couleurs initiales et les 85 couleurs précédentes ne sont pas modifiées. La palette totale atteint 100 couleurs avec les 15 frames provisoires de Rôdeur.
- **Prologue R2 :** trois rasters digitisés de 384 × 216 et une palette de 43 couleurs, dont le RLE reste SHA-256 `934d0d5e43a8aa6246a057690f24bb9b799d794f688abc14e0344f4ef5fa0f00`. Les premier et troisième textes sont inchangés ; le deuxième dit : « Personne ne sait réellement d’où vient le Fléau. Il a d’abord attaqué et contaminé les récoltes, puis il est devenu une maladie qui s’est répandue parmi les habitants. » Il s’agit de la connaissance publique incomplète, sans changer la vérité cachée. Les durées restent 16,5, 11,5 et 17,5 secondes, avec un fondu de 1,15 seconde. Chapitre, compteur, boutons et avancement manuel sont supprimés ; Échap ne fait que mettre en pause. Seuls le recadrage, les braises et le fondu sont animés : grain, tracking et lignes noires arbitraires sont désactivés. L’aperçu natif de neuf échantillons est SHA-256 `aac0dcfa5c9d8b277a611aca92ff1cd0f6903ada92825332beaa477f804acdb3`. Le rendu réel reste à inspecter dans un navigateur.
- **Carte et combat :** bounds x ±16, z −36…40, spawn `[0, 1.6, 38]`, entrée à z 7,2, 14 maisons, 13 colliders, 67 obstacles, 27 arbres, 35 props, 6 feux et 14 cadavres. Cinq Rôdeurs de corps à corps sont intégrés avec des valeurs provisoires de 45 PV, 18 dégâts et un télégraphe de 0,8 s. L’épée conserve 20 dégâts, une portée de 2,2, un arc de 100° et un cooldown de 0,65 s. Aucun kill ne conditionne l’objectif ou une récompense. Le design visuel des Rôdeurs reste **en attente de validation par Ryan**.
- **Audio :** drone, feu, crépitements, pas, épée, impacts confirmés, Rôdeurs, portes, cloche et transitions sont synthétisés procéduralement, sans voix. Les événements sont simulés ; aucune écoute réelle ni validation du mix n’a été réalisée.
- **Corrections visuelles R2 :** les iris des Rôdeurs sont replacés d’après les repères mesurés sur la source, aux pixels front `[23,9]` et `[26,9]`, side `[30,9]`, avec `#b52a2d` et une orbite `#6f1518`, sans highlight `#f05a44` ni œil de dos. Dix maisons ordinaires ont chacune deux vrais pans 3D partageant leur faîtage, soit 20 pans ; cela ne relie pas des maisons différentes. Le HUD devient une jauge horizontale unie de 132 × 6 pixels CSS, sans `REC · SP`, préfixe terminal ni segments lumineux. L’épée 64 × 96 et la lanterne 24 × 32 sont redessinées sans changer leurs mécaniques. Toutes ces propositions R2 attendent la validation de Ryan.
- **Build R2 testé avant l’harmonisation du 23 décembre 2026 :** SHA-256 `1e000f004e2312fd18172917a1aea3dc68a082aebbeab477a28596f2e62a7f73`, 2 273 845 octets, 91 textures, 190 797 opérations et 245 meshes/sprites. Les planches sont produites à partir des scripts inline extraits du HTML, pas d’une reconstruction séparée. PASS pour le noyau, le runtime simulé, 190 contrôles statiques, 29 contrôles de combat isolés, 26 964 contrôles de police avec 109 caractères sources, 362 contrôles des assets natifs avant/après et 20 contrôles du canvas React inchangé. Les 33 frames préservées et les rasters RLE du prologue sont identiques avant/après. Les collisions couvrent 208 parcours et 880 cas adversariaux, avec 0 échec et 0 chevauchement non résolu à la sonde supplémentaire.
- **Version actuelle après renommage :** `LeFléauDuSangNoir.html`, SHA-256 `77b61510496ee0e326ea46e6a16cdeb4507a1a17f6dc377b8e430ad5fb359247`, 2 273 754 octets. Les changements depuis le build testé sont limités au renommage, aux libellés, à des commentaires et au statut documentaire du manifeste ; aucune nouvelle campagne de tests n’a été exécutée sur ce fichier exact.
- **Statut :** version de travail dont le build précédent a été testé par exports natifs et simulation, sans validation de production. Restent ouverts la validation de toutes les propositions visuelles R2 par Ryan, le rendu réel du prologue et du jeu, l’écoute, les performances, le playtest, le dialogue de l’Aveugle, la clef de cire et la continuité des reliques.

### 12. Socle précédent conservé

Les commits `9a93ee0` et `4268e1e` constituent le socle de la passe précédente. Leur lot documentaire `1d74805` est la baseline exacte de ce nouveau lot. Les anciens compteurs, la trappe `#mill-hide`, les transitions `exit-path`/`exit-finish` et le périmètre village/refuge sont historiques et ne décrivent plus la candidate courante.

### 13. P1 : sol, note, Mère, relique, F3 et rite, passe précédente

- **Sources :** retour direct et trois captures de Ryan du 24 décembre 2026 ; baseline documentaire `1d74805` ; commits runtime :
- [`b911919`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/b911919f08022e3c3ec0356276efe9cfa362b5ff) (30/6, 3 fichiers) : Corrige le sol du moulin et la saisie des PV.
- [`73726b5`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/73726b5f1672c003dfa2c3f599b0fd40351f269e) (38/72, 4 fichiers) : Remplace la cachette du moulin par une note et texture les vannes.
- [`1307c7d`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/1307c7decd6f85eb8e81cc86997060a84e138c19) (285/54, 4 fichiers) : Corrige l’arène, les attaques et la relique de la Mère.
- [`37511de`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/37511de4d6a9c2a6d3495613852e628c8b235b26) (62/120, 5 fichiers) : Termine le rite par un fondu au noir.
- **Constats et causes :** deux plans de sol se chevauchaient sur 6,12 m² à `y=-0,02` ; `#mill-hide` imposait une cachette et les vannes étaient blanches ; la hauteur de 4,2 m plaçait la tête dans le plafond et `embrace` ne frappait pas des deux mains ; le billboard de mort restait vertical, disparaissait après 2,5 s et gardait temporairement le halo ; le rafraîchissement F3 réinitialisait le champ depuis `playerHealth` ; la candidate précédente enchaînait sur une sortie et un tutoriel.
- **Actions :** trois segments de sol d'union 105,48 m² sans recouvrement à 0,001 m près ; note facultative et vannes texturées ; arène de 7 m et `groundSlam` à deux mains ; cadavre horizontal persistant à `y=0.08` et `digitizedRelic` 17 × 27 ; `devHealthDraft` persistant ; récompense puis fondu de 2,4 s, noir de 0,8 s et retour au menu. Zone `exit`, `exit-path`/`exit-finish` et ancien tutoriel supprimés. Le retour au menu est un choix d’implémentation.
- **Régression corrigée :** `resetRiteFade()` utilisait `opacity = "0"`, qui rendait aussi transparents les noirs de mort et de prologue. La version courante utilise `blackout.style.opacity = ""` et le contre-test `normal-blackout-transparent` détecte la mutation.
- **Preuves historiques :** les compteurs de cette passe ne sont plus des preuves courantes. L’ancien résultat d’assets est retiré par l’erratum du constat 14 ; les compteurs à jour et leurs limites sont consignés dans `docs/mission-1-30min-audit.md` et `docs/mission-1-30min-validation.json`.
- **Préservation :** 33 frames validées, 15 frames provisoires de Rôdeur, palettes et assets gelés, Sang Noir `#000000`, ordre des 12 scripts, dialogues non concernés, cinq Rôdeurs de 45 PV, deux invocations et boss de 450 PV. Aucun kill requis, FPS, arme à feu ou voix ajouté.
- **Limites :** inspections `PASS_PARTIAL_SOFTWARE_ONLY`. Aucun navigateur réel, WebGL interactif, console réelle, capture GPU, écoute réelle, mesure de performance ou playtest humain. Pages avant ce lot : cinq textes exacts, préfixe CSS exact, HTML extrait, zéro JavaScript comparé et déploiement runtime non prouvé.
- **Statut :** corrections techniques publiées sur le dépôt, rendu réel et acceptation artistique non validés. Test humain limité aux six demandes, sans extension au village/refuge, à une sortie ou à toute la mission.

### 14. P1 : mode tactile navigateur ajouté et erratum du harnais d’assets

- **Source :** demande directe de Ryan du 24 décembre 2026, « Vu que c'est sur navigateur fait en sorte que ça soit également jouable sur mobile en appuyant sur un bouton dans le menu principal ».
- **Constat et cause probable :** la candidate navigateur était utilisable au clavier et à la souris, mais le menu ne proposait pas de mode tactile dédié et les entrées reposaient sur le pointer lock. Les systèmes d’action existants pouvaient être réutilisés sans modifier le noyau.
- **Action :** commit [`cfd1345`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/cfd1345eb82fba75de8b25236061d21d127d757c), trois fichiers runtime, bouton `mobile-game` « Mobile tactile » lançant directement la mission 1 sans prologue. Joystick, glissement caméra et boutons Épée, E, Saut, Dash, Soin, Lampe et Pause ; Pointer Events multi-touch avec capture, safe-areas, reprise et respawn contrôlables. Commandes masquées pendant dialogues, pauses et blackouts. Mode PC et pointer lock préservés.
- **Régression de relecture corrigée :** « Recommencer le prologue » est masqué dans la pause mobile avec `restartPrologueButton.classList.toggle("hidden", mobileMode)`, tout en restant visible sur PC. Les 41 contrôles tactiles incluent ces deux cas.
- **Preuves :** Syntaxe **12/12**, contrôle statique mobile **18/18**, tactile simulé **41/41** avec 90 rendus factices, runtime feedback **26/26**, menu/F3/rite PC **24/24** avec 107 rendus factices et supplément final **91/91** avec 44 rendus factices, ces trois derniers avec `finalMode: "playing"`. Préservation **17/17**, continuité **123/123**, chemins **7/7 avec 4/4**, interactions moulin **72/72**, chemins moulin **38/38 avec 21/21 et trois transitions automatiques**, scène **23/23** en `PASS_PARTIAL_SOFTWARE_ONLY`. Contre-tests finaux **10/10 + 5/5**, moulin **16/16 + 3/3**, détections boss **20/20**. Le rejeu boss est **2/3** uniquement parce que le harnais d’assets historique échoue, avec `baseUnchanged: true` et `knownAssetHarnessFailureOnly: true`.

**Erratum assets :** `tests/test-mere-assets.js:172:66` lit encore `mission1Candidate.newAssets.find(...)`, alors que le manifeste courant utilise `embeddedManifestSync.newEmbeddedAssets`. Le test sort en échec après **34 contrôles réussis** sur `TypeError: Cannot read properties of undefined (reading 'find')`. L’ancien résultat **43/43 est retiré comme preuve courante**. Aucun défaut du jeu n’est confirmé par cette erreur, mais le harnais n’a pas été corrigé sans l’accord de Ryan. L’ancien invariant documentaire **95** lisait d’anciens rapports `stage4` ; il n’est pas rejoué ni revendiqué comme preuve fraîche. Tous les compteurs sont distincts et non additifs.
- **Erratum assets :** l’ancien **43/43** n’est plus une preuve actuelle. `tests/test-mere-assets.js:172:66` appelle `docsManifest.mission1Candidate.newAssets.find(...)` alors que le schéma courant porte `embeddedManifestSync.newEmbeddedAssets`. Le `TypeError` est un défaut d’outillage confirmé, pas un défaut du jeu confirmé. Aucun correctif n’a été appliqué sans l’autorisation de Ryan.
- **Préservation :** trois fichiers runtime changés seulement, 16 runtimes comparés, 12 scripts dans l’ordre, noyaux contenu/système/helpers/prefixe strictement inchangés, **445 couleurs uniques avant et après**, aucune ajoutée ou supprimée. Les 33 frames, les 15 frames provisoires de Rôdeur, les cinq Rôdeurs de 45 PV, les deux invocations et le boss de 450 PV sont préservés.
- **Pages et limites :** CSS menu servi exact de 22 403 octets, HTML seulement extrait avec marqueur courant, HTML brut et libellés non comparés, zéro JavaScript servi comparé et `runtimeDeploymentProven: false`. Aucun vrai navigateur, appareil mobile, WebGL interactif, console réelle, GPU, mesure de performance ou playtest humain.
- **Statut :** `PASS_PARTIAL_AVEC_ECHEC_DU_HARNAIS_LOCAL`. Ne pas demander de playtest humain tant que l’échec du harnais local n’est pas corrigé ou explicitement arbitré. Après cela, limiter le test aux six points PC et au point tactile du guide.

## Vérifications structurelles et chiffrées

- Les **21 sections** du canvas sont présentes, avec le prologue, les **six missions**, les crédits, les dialogues, les plans, le bestiaire, les six boss, les contrôles, les statistiques, les cinq vertical slices, les assets et les critères de production.
- La chaîne des reliques et des récompenses a été revérifiée : Cœur de cendre et dash, Poumon de cire et course avec double saut, Œil de basalte et contre, Nœud de chair et Combo de Sang, Sceau de fer et Frappe du Fléau, puis Couronne et Forme du Porteur.
- Les durées totalisent **240 minutes, soit 4 heures** : 5 + 30 + 40 + 45 + 50 + 45 + 25. Les six séquences de Valmire totalisent également **30 minutes**.
- La cadence du Combo de Sang est cohérente avec les valeurs affichées : réduction de **41,54 %**, arrondie à 42 %, et cadence **1,71 fois** plus rapide, arrondie à 1,7.
- Les **10 références `gen-image://`** sont conservées : quatre designs validés et six propositions 16 bits. Les liens vers les deux dossiers d’images et leur dossier parent sont préservés.
- Le twist reste intact : le joueur est le Porteur depuis le début, Sir Lucian est distinct et le boss final, et le jeu ne dit jamais « vous êtes Sir Lucian ».
- Les interdits principaux sont toujours présents : pas d’arme à feu ni de logique FPS, pas de voix dans cette version, Sang Noir jamais rouge et pas de scène post-crédits. Le sang humain rouge du villageois aveugle est une exception explicitement distincte, car il n’est pas infecté.
- Tous les liens Knowledge entre l’index, la bible et l’audit résolvent vers un fichier existant.
- Lors de l’intégration documentaire initiale, les empreintes du canvas source et de l’ancienne version technique étaient inchangées. Le candidat de l’ancienne version canvas étendue est identifié par son propre SHA-256 au constat 9 ; les canvas « gallia-scenario » et « gallia-prototype » restent inchangés.

## Limites et suites nécessaires

1. Trancher la continuité des reliques, puis harmoniser les scènes, l’inventaire et la sauvegarde sans déduire une règle des anciennes versions techniques.
2. Faire valider ou corriger les quatre planches natives R2 et chaque proposition visuelle concernée, inspecter le jeu dans un vrai navigateur en identifiant précisément le fichier chargé, puis appliquer le pipeline DA commun aux autres assets non préservés avec une planche extraite du build et une validation explicite pour chacun.
3. Relancer les contrôles automatisés sur la candidate Pages, puis la tester dans un vrai navigateur PC avec clavier et souris et sur un appareil mobile réel avec le bouton **Mobile tactile**. Valider ensuite les durées, les valeurs de combat, la lisibilité, les collisions, le multi-touch et les parcours par playtests humains. Ne pas présumer la prise en charge de manette sans test dédié.
4. Écouter le sound design procédural et intégrer le pack WAV avec ses transitions, ses fondus, son ducking et son mix dans la cible de production.
5. Conserver Three.js dans Vibe Work comme stack de travail actuelle ; Unreal et Blender sont mis de côté pour cette phase. Revérifier les outils réels avant tout portage et ne pas présumer l’existence d’un projet Unreal complet.
6. Choisir l’emplacement de la clef de cire dans Valmire, puis intégrer et valider le témoignage optionnel après la réécriture de Ryan. Ne pas modifier les six frames validées de l’Aveugle pendant ce travail.
