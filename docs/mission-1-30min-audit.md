# Audit technique de la mission 1, candidate `fc11a1f`

## Périmètre et commits

Demandes R3 de Ryan : rendre les PNJ tuables, leur faire fuir le joueur dans les maisons, recaler les yeux rouges des Rôdeurs et ajouter un saignement noir progressif comme jauge de vie visuelle.

Parent documentaire : `26105a3ccf0057c9bc31b7a5e09d30bfdca8e7e3`. Candidate runtime : [`fc11a1f387230eb6752f3e458c1537063dc73e04`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/fc11a1f387230eb6752f3e458c1537063dc73e04). Le périmètre est limité à la candidate Pages de la mission 1. Les cinq autres missions, Rovan, Lucian et la fin ne sont pas modifiés.

- [`b911919`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/b911919f08022e3c3ec0356276efe9cfa362b5ff) (30/6, 3 fichiers) : Corrige le sol du moulin et la saisie des PV.
- [`73726b5`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/73726b5f1672c003dfa2c3f599b0fd40351f269e) (38/72, 4 fichiers) : Remplace la cachette du moulin par une note et texture les vannes.
- [`1307c7d`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/1307c7decd6f85eb8e81cc86997060a84e138c19) (285/54, 4 fichiers) : Corrige l’arène, les attaques et la relique de la Mère.
- [`37511de`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/37511de4d6a9c2a6d3495613852e628c8b235b26) (62/120, 5 fichiers) : Termine le rite par un fondu au noir.
- [`cfd1345`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/cfd1345eb82fba75de8b25236061d21d127d757c) (416/17, 3 fichiers) : Ajoute un mode tactile mobile à la mission 1.
- [`fc11a1f`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/fc11a1f387230eb6752f3e458c1537063dc73e04) (9065/89, 21 fichiers) : Rend les PNJ tuables, ajoute la fuite intérieure et corrige les Rôdeurs R3.

Le runtime publié contient **9 065 ajouts, 89 suppressions et 21 fichiers**. Son parent, son diff et ses 21 blobs ont été revérifiés sur `main` et correspondent aux fichiers locaux. Le lot documentaire est séparé, limité à dix fichiers, sans JavaScript, HTML ou asset. Il référence `fc11a1f` et ne contient pas le SHA de son propre commit.

## Constat, cause probable et action R3

- **Constat :** les PNJ de la candidate n’avaient pas de PV ni de mort, les fuyards intérieurs ne réactaient pas au joueur, les iris R2 étaient mal alignés et les Rôdeurs ne montraient pas de dégât cumulatif.
- **Cause probable :** les cibles d’épée et les états des PNJ étaient limités aux ennemis, le déplacement intérieur suivait seulement le relais de zone, et les textures Rôdeurs ne possédaient qu’une frame par état d’animation.
- **PNJ :** cinq cibles tuables, quatre fuyards et le villageois aveugle, avec 45 PV chacun. Trois coups de 20 dégâts provoquent une mort de 0,9 s. Aucun kill ne conditionne objectif, clef ou récompense. L’interaction de l’Aveugle est désactivée après sa mort, sans modifier ses six frames ou ses cinq pages de dialogue.
- **Fuite :** dans une maison accessible, direction directement opposée au joueur, vitesse 2,35 m/s, rayon 0,24 m, collisions et substeps. Pause figée, continuité aux sorties et réentrées, aucun doublon et aucune téléportation du quatrième fuyard.
- **Yeux :** iris front `[23,10]` et `[26,10]`, orbites `[23,9]` et `[26,9]`, iris side `[29,9]` et orbite `[29,8]`. Cinquante pixels modifiés, aucun œil de dos. Correction ciblée demandée par Ryan, pas validation du design global.
- **Sang :** 15 frames de base et 45 variantes, soit 60 rasters RLE partagés par sept acteurs. Principaux `45/25/5/0 PV` vers stages `0/1/2/3`, invocations `25/5/0 PV` vers `0/2/3`. Sang strictement `#000000`, PV et dégâts inchangés. Les aplats du stage 3 sont très massifs et provisoires.
- **Préservation :** 33 frames gelées, 100 couleurs sans ajout ni retrait, 12 scripts, cinq Rôdeurs de 45 PV, deux invocations et boss de 450 PV. Aucun FPS, arme à feu, voix ou kill obligatoire.

## Preuves logicielles R3

Syntaxe **12/12**, assets/RLE/préservation/manifestes **431/431** en `PASS_LOGICIEL_SEULEMENT`, runtime Node simulé **338/338** en `PASS_SOFTWARE_ONLY` et contre-tests jetables **9/9**. Les rapports sont dans `tests/r3/reports/`. La planche native contient 60 frames et le SVG se régénère à l’identique octet pour octet.

Les compteurs mobiles `cfd1345` sont conservés dans `docs/mission-1-30min-validation.json` comme historiques, non rejoués sur R3. Tous les compteurs sont distincts et non additifs. Les tests utilisent Node et Python avec THREE, DOM, canvas et renderer factices.

## Échec d’outillage connu

`tests/test-mere-assets.js:172:66` lit encore `mission1Candidate.newAssets.find(...)`, alors que le manifeste courant utilise `embeddedManifestSync.newEmbeddedAssets`. Le test échoue après **34 contrôles réussis** avec `TypeError: Cannot read properties of undefined (reading 'find')`.

- **Défaut du jeu confirmé :** non.
- **Défaut du harnais local confirmé :** oui, identifiant `QUICK-ASSET-HARNESS-SCHEMA`.
- **Ancien 43/43 :** retiré comme preuve courante.
- **Correctif :** non appliqué, le fichier n’a pas été modifié sans autorisation explicite de Ryan.
- **Conséquence :** aucun playtest humain demandé tant que ce blocage n’est pas corrigé ou explicitement arbitré.

## Publication et contrôles bloqués

Le commit runtime, son parent, son diff et ses 21 contenus sont vérifiés sur GitHub. Pages à `fc11a1f` reste **PASS_PARTIAL** : le nouveau `tests/r3/reports/native-sheet.json` est servi et comparé exactement, **14 624 octets**, SHA-256 `c05cd46bfc8b37e50bd41144be4f66d106dc7d727bf454ea6efd1cf3205aba51`. Le SVG R3 est reconnu mais son contenu n’est pas lisible comme texte par l’outil. HTML seulement extrait, HTML brut et libellés non comparés, zéro JavaScript servi comparé et `runtimeDeploymentProven: false`. Ne pas rouvrir les URL JavaScript précédemment refusées.

Aucun vrai navigateur, WebGL interactif, appareil mobile, console réelle, capture GPU, écoute réelle, mesure de performance ou playtest humain n’est disponible. Les contrôles navigateur, inspection visuelle réelle, cohérence visuelle globale, performance et publication Pages complète restent bloqués. Le JSON servi prouve ce fichier seulement, pas le JavaScript du jeu.

## Reste à tester

Aucun playtest humain n’est demandé tant que l’échec du harnais local n’est pas corrigé ou explicitement arbitré. Le périmètre humain R3 pour les PNJ, la fuite, les yeux et le saignement reste à arbitrer par Ryan, sans élargir silencieusement les six points PC et le point tactile déjà définis. Ne pas étendre à toute la mission ou à une validation de performance.

L’audit final des **18 contrôles** doit être exécuté après le push documentaire sur le HEAD exact et consigné dans un rapport post-push séparé.
