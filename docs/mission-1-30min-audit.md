# Audit de la mission 1 : interactions, moulin et Mère des Cendres

**Runtime audité :** [`4268e1e`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/4268e1e24c865e37b05602fde65a3e7e731f7b79), après [`9a93ee0`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/9a93ee0826ce6608d84c176a8d70d0b185dabe2f). **Nature des preuves :** tests statiques, simulations Node avec DOM, renderer et Web Audio factices, vrais algorithmes de collision et de déplacement dans le harnais, inspections logicielles et lectures Pages partielles. **Aucun navigateur réel, WebGL interactif, console réelle, capture GPU, écoute réelle, mesure de performance ou playtest humain n’est disponible.**

Le commit documentaire ne contient pas son propre SHA. Le HEAD de `main` après publication et le journal post-push séparé font foi pour l’identification du lot documentaire. Les statistiques GitHub des commits runtime sont autoritaires : `9a93ee0` compte **512 ajouts et 149 suppressions sur six scripts**, `4268e1e` compte **100 ajouts et 69 suppressions sur quatre scripts**. Les diffs locaux utilisent un autre algorithme et ne sont pas confondus avec ces statistiques.

## Constat

Ryan a signalé des portes interactives depuis le milieu de la route, des objets sélectionnables dans le dos, un refuge trop petit, une sortie de chemin au milieu du parcours, des icônes et portes flottantes, un extérieur de moulin ressemblant à une maison étirée, des barricades qui ressemblent à des maisons, une cachette volant au-dessus du sol, une énigme peu explicite, un design de boss refusé et un besoin de retour de force visuel sur ses coups.

## Cause probable

Les anciennes cibles utilisaient surtout des zones de proximité et des représentations `legacyIcon`. Plusieurs supports visuels et colliders n’étaient pas pensés comme un ensemble dans la scène complète. Le moulin extérieur reprenait un volume fermé trop étiré. L’énigme renvoyait à une note non canonique au lieu d’afficher la séquence du registre. L’ancien `drawMere` procédural ne reprenait pas la référence validée. Le balayage ne distinguait pas le saut et les coups du boss ne déclenchaient pas d’impulsion de caméra dédiée.

## Action

### Interactions et chemin dans `9a93ee0`

- Rayon divisé par deux sur les **18 portes physiques**, sorties comprises. Sélection **E** par proximité et cône de regard, cible la plus centrée en cas de concours. Aucune visée d’arme ajoutée.
- `#path-refuge` double de volume, avec interaction réduite sur son seuil. Seules `#mill-door` et `#mill-path-exit` sont automatiques, avec verrou de réentrance. `exit-path` reste manuel après le rite. `exit-finish` est une action entre deux barrières R2.
- Icônes `legacyIcon` et anneaux de guidage monde absents des dix zones inspectées. Les identifiants F3 restent des outils de développement.
- `millExterior` ouvert en L de **36 × 40 m**, sans plafond de maison étirée et sans nouveau décor 3D non arbitré. Façade, roue et props R2 existants.
- `#mill-barricade-1` et `#mill-barricade-2` sont des poutres et poteaux. Modèle et collider se déplacent ensemble et libèrent le passage. `#mill-hide` est une trappe à charnière au contact du plancher. Les portes de retour et d’arène sont adossées à des murs et le jeton est posé sur son tonneau.
- Énigme explicite **œil, main, cœur**, vanne suivante **1/3, 2/3, 3/3**. Ancienne note non canonique supprimée. Seules `arena-door` et `path-mill-sign` changent ; les deux pages du registre sont préservées.

### Boss et finitions dans `4268e1e`

- Ancien `drawMere` supprimé. Trois frames natives **64 × 80**, RLE hors ligne décodé par `daRawFill` sans `px()`, **43 couleurs existantes**, billboard **4 × 5 m**, Cœur **[34,31]**.
- Balayage de **18 dégâts** évitable uniquement par un saut d’au moins **0,35 m** ou en sortant du cône. Pluie, étreinte et ligne de feu restent dangereuses pendant un saut.
- Chaque `bossStrike` remplace une impulsion de tremblement de **0,32 s**, avec enveloppe quadratique. `shakeEnabled` la désactive et la réinitialise.

## Validation

Les catégories suivantes sont distinctes et **ne sont pas additionnées** :

| Catégorie | Résultat | Limite |
| --- | --- | --- |
| Assets de la Mère | **34 PASS** | RLE, palette et pixels, pas rendu GPU |
| Runtime simulé | **91 PASS**, 44 rendus factices, `finalMode: "playing"` | DOM, renderer et Web Audio factices |
| Préservation | **17 PASS** | Comparaisons statiques et simulées |
| Invariants finaux | **98 PASS** | Méta-contrôles relisant aussi les rapports, non additifs |
| Continuité PNJ | **123 PASS**, aucun avertissement Three.js | Continuité perçue non mesurée |
| Chemins village et refuge | **7 PASS**, 4/4 parcours | Grille 1 m et vrai `movePlayer` simulé |
| Interactions moulin | **72 PASS** | Runtime simulé avec vraies fonctions du jeu |
| Chemins moulin | **38 PASS**, 21/21 parcours, 3 transitions automatiques | Pas de fluidité ou confort réel mesuré |
| Scène moulin | **23 PASS**, `PASS_PARTIAL_SOFTWARE_ONLY` | Boxes Three.js, pas capture WebGL |
| Contre-tests | **14 boss**, **16 moulin**, **3 finaux** détectés | Copies jetables, puis rejeux candidat 2, 3 et 3 suites |

Sont préservés : les **33 frames validées**, les **15 frames provisoires de Rôdeur**, les palettes et assets gelés, le Sang Noir `#000000`, l’ordre des **12 scripts**, les dialogues non concernés, les **cinq Rôdeurs de 45 PV**, les **deux invocations** et le **boss de 450 PV**. Aucun kill requis, FPS, arme à feu ou voix n’est ajouté.

L’inspection logicielle du boss est **PASS_PARTIAL_SOFTWARE_ONLY** : silhouette, crâne, bras, griffes et Cœur sont proches de la référence, mais les détails fins restent simplifiés et les pieds de la frame de mort approchent le bord inférieur. L’inspection du moulin mesure les contacts et relations dans les scènes complètes, sans juger les textures, la lumière, l’occlusion ou la cohérence artistique réelle.

## Publication et Pages

Le HEAD runtime `4268e1e` a été relu sur `main`. À ce commit, la CSS `menu-prologue-style.css`, l’ancien guide et `SHA256SUMS.txt` servis par Pages ont été comparés à l’identique par SHA-256. Le HTML est seulement extrait, pas comparé brut. Les JavaScript servis ne sont pas tous comparés et les URL déjà refusées n’ont pas été réessayées. Le texte « Error creating WebGL context » est un signal environnemental non reproduit, pas un bug confirmé.

Le futur lot documentaire est limité à **11 fichiers** : `README.md`, `AGENTS.md`, `SHA256SUMS.txt`, `mission-1-30min/README.md` et les sept documents `docs/` listés dans le manifeste. Aucun JavaScript ou HTML n’y est inclus. Sa vérification post-push et le journal final des **18 contrôles** sont produits séparément et liés au HEAD documentaire, sans auto-référence dans les fichiers poussés.

## Reste à tester

- Contrôles **7, 8, 9, 12 et 13** du journal : navigateur réel et console, inspection visuelle réelle, performance, accessibilité et confort réels, comparaison Pages complète. Ils restent **BLOQUÉ** tant que les outils correspondants ne sont pas disponibles.
- Rendu WebGL, lanterne, occlusion, caméra, lisibilité des interactions, continuité perçue, timing du saut, confort du tremblement, audio réel, FPS, frame time, mémoire et durée humaine.
- Acceptation artistique de Ryan pour le `millExterior`, les barricades, la trappe et la Mère des Cendres. Les simulations ne ferment pas ces questions.
- Playtest humain par défaut sur le village et le chemin **jusqu’au refuge**. Séparément, boss limité au sprite, au timing du saut et au confort du tremblement. Ne pas étendre au rite, à la sortie ou à toute la mission.

## Incidents d’outillage, distincts des défauts du jeu

Les avertissements Node `UNDICI-EHPA` sont environnementaux. Un exécutable `git` local indisponible a été contourné par le calcul Python des blobs Git. Une erreur de chemin lors de la création de la baseline documentaire a été corrigée avant toute publication. Les anciens erreurs de harnais et lectures `open_url` refusées sont consignées dans les rapports de test ; elles ne sont pas présentées comme des défauts confirmés du jeu. Aucun incident d’outillage n’a modifié le runtime pendant la préparation documentaire.
