# Pipeline DA commun : LeFléauDuSangNoir

**Statut :** règle obligatoire pour les assets actuels et futurs du jeu en développement. Le manifeste lisible par les builds et les tests est `da-manifest.json`.

## Chaîne de production

1. Conserver la source originale et son SHA-256.
2. Détourer ou recadrer sans écraser la source.
3. Réduire à la résolution native de la famille : personnages 48 × 80 ou 64 × 80, prologue 384 × 216 dans un canvas de mêmes dimensions, décors selon leur raster déclaré.
4. Appliquer le contraste, la luminosité et la désaturation de la famille.
5. Quantifier vers une palette fixe du manifeste, avec dithering ordonné Bayer 4×4. Ne pas ajouter de couleurs au cas par cas dans le code.
6. Encoder en RLE hors ligne pour les planches numérisées. Pour les textures procédurales, passer exclusivement par `pixelTexture()` puis `px()` ; le post-traitement commun y applique la famille active.
7. Afficher en nearest-neighbor : `imageSmoothingEnabled = false`, `NearestFilter`, pas de mipmaps et `image-rendering: pixelated`.
8. Exporter les textures et les géométries effectivement instanciées par le build, produire une planche native et l’inspecter, puis lancer les tests de palette, de RLE, de collisions et de préservation avant commit sur `main`. Une planche régénérée séparément ne constitue pas une preuve du contenu du build.

Pour la candidate Pages, les scripts sont les fichiers de `mission-1-30min/js/` et les styles ceux de `mission-1-30min/css/`. Extraire les preuves de ces fichiers externes, sans recompresser les assets gelés. **Faire un commit sur `main` après chaque modification logique**, puis attendre Pages, recharger avec Ctrl+F5 et tester dans un vrai navigateur. Ne pas utiliser le dossier Desktop historique comme source de publication.

## Révisions du village, des portes et des intérieurs du 23 décembre 2026

- Ryan a refusé la proposition 3D extérieure et les barrières ajoutées sans demande. Le commit `e318f0cbc149aebabae200325e5be30a5a383710` restaure les anciens blocs R2 des arbres, props, feux et portes des villageois, ainsi que l’atlas d’icônes, depuis `27f3b48bbf442b6f3d01c4f15673f1a6b53bf9a8`. Les 19 arbres et rochers ajoutés au chemin, `buildMillPathDetails` et les nouvelles barrières 3D restent supprimés.
- Ryan refuse ensuite les images de porte flottantes et demande le retrait de la porte de Valmire. Les commits `6d0001dae54ea6f18f32f5d8c7cbcf2a4f4abf51` et `68974e69b0c6b28ce5d6765c2f9727ca08f928a0` suppriment la cible `gate`, le drapeau `gateOpen` et les représentations flottantes. Sept seuils conservent **E** avec `hideIcon: true`. Les vraies portes R2 des villageois sont préservées et aucune entrée physique continue n’est ajoutée.
- Le retour de Ryan sur la capture précédente refuse aussi la qualité des objets procéduraux et le manque de couleurs. L’approche procédurale est conservée, mais n’est plus déclarée meilleure. Le commit `8639703783e382a4a2d67844afc0cbcc996c1266` limite la correction sRGB à `house1`, `house2`, `house3` et `chapel`, sans changer la branche extérieure ni les matériaux du chemin. Cette révision attend son jugement dans le jeu.
- Cinq textures natives **16 × 16** mutualisées, `wood`, `stone`, `metal`, `fabric` et `charred`, sont dessinées avec `pixelTexture()` et `px()`. Elles utilisent `NearestFilter`, sans mipmaps, et sont des multiplicateurs de détail en `THREE.LinearEncoding`, pas des albedos sRGB. Les planches, pieds, pierres, bûches, cendres, anses et pieds du chaudron sont détaillés sans nouveau littéral de couleur par rapport aux sources précédentes et aux palettes `surface` et `fire`. Les anciens littéraux hors palettes sont conservés, pas étendus.
- Le village élargi, l’exploration facultative et le chemin extérieur restent en place. Le chemin compte dix cibles espacées et seule sa sortie est obligatoire. Aucune lecture ou attente obligatoire n’est ajoutée pour remplir la durée.

Les contrôles courants comprennent **1 020 assertions système**, **132 contrôles runtime simulés avec 143 rendus factices**, **262 audits statiques**, **13 contre-tests**, **33 contrôles de planche intérieure** et **21 contrôles de planche du Sang Noir**. Les compteurs mesurent des catégories différentes et ne sont pas additionnés. Les planches sont inspectées logiciellement, mais ne constituent ni captures WebGL, ni validation des couleurs sous la lanterne, ni validation artistique par Ryan. Les blobs prouvent le contenu du dépôt GitHub, pas tous les JavaScript effectivement servis par Pages. Ryan doit tester les PNJ, F3, le Sang Noir et les prompts, puis le village et le chemin **jusqu’au refuge seulement**.

## Candidate Pages : Sang Noir, F3 et continuité

- `first-person-sword-blood` est un calque procédural 64 × 96 aligné sur `first-person-sword`, limité à `#000000`, avec 21 paliers mutualisés et nearest-neighbor sans mipmaps. La pointe porte une petite trace à vie pleine, la garde est franchie progressivement et seul 0 PV atteint le manche. L’ancienne jauge `hud-health-r2` est déclarée obsolète. Le tremblement sous 25 % est une animation d’interface, pas une nouvelle texture, et respecte le confort.
- Le mode F3 et ses repères sont du code d’interface et de débogage explicitement demandé par Ryan. Ils n’ajoutent ni asset numérisé, ni famille de palette, ni couleur. Les identifiants `#id` sont des libellés de développement, pas des interactions supplémentaires.
- Le relais des villageois réutilise les frames préservées et ne crée aucun nouveau sprite. Les états `idle/entering/inside`, la zone active et `worldTime` évitent les copies prématurées, les pops à la place finale, les doublons et les réapparitions après sortie, réentrée, pause ou respawn.
- Le bloc `assets` du manifeste documenté reproduit le manifeste embarqué dans `standalone-helpers.js`. Les statuts de publication courants et les déclarations F3, PNJ et prompts sont portés par `mission1Candidate`, sans réécrire rétroactivement l’instantané embarqué.

## Familles et exceptions

- `surface` : décors, props, épée et textures procédurales générales ; 32 couleurs fixes.
- `fire` : feux et lanterne ; 12 couleurs fixes, désaturation plus faible pour conserver les lueurs orange.
- Personnages numérisés : palette de personnages versionnée séparément, actuellement 100 couleurs après l’ajout provisoire des Rôdeurs.
- Prologue : union des palettes `surface` et `fire`, quantification hors ligne en RLE.

Les **24 frames de villageois**, les **6 frames du villageois aveugle validé** et les **3 rasters de cadavres** sont exclus du post-traitement et doivent rester identiques. Les 15 frames de Rôdeur sont également exclues du filtre global car déjà quantifiées hors ligne, mais leur design reste **en attente de validation par Ryan**.

Le Sang Noir est strictement `#000000`. Les clés `blood` et `puddle` ne sont jamais requantifiées. Le sang humain rouge est réservé au villageois aveugle non infecté. Dans la proposition R2, les yeux des Rôdeurs utilisent seulement `#6f1518` et `#b52a2d` ; l’ancien highlight `#f05a44` est supprimé. Ils ne doivent apparaître ni de dos ni sur Sir Lucian dans le prologue.

## Pour tout nouvel asset

Déclarer dans `da-manifest.json` sa source, sa résolution, sa famille, sa palette et son statut de validation avant intégration. Toute nouvelle couleur demande une révision explicite du manifeste et des tests. Ne jamais contourner `px()` avec des `fillRect` dans une fabrique de texture. Ne jamais modifier une clé préservée pour « améliorer » le rendu global.


## Révision visuelle R2 du 22 décembre 2026

- **Rôdeurs :** les iris reprennent les repères mesurés sur la source. Un pixel `#b52a2d` par iris, une orbite `#6f1518` au-dessus, aucun highlight `#f05a44` et aucun œil de dos. Pixels finaux : front `[23,9]` et `[26,9]`, side `[30,9]`. Le RLE est décodé comme un flux continu et les runs sont fractionnés aux limites de lignes.
- **Toits :** les façades `house-0..2` conservent leurs pignons verticaux sous le toit ; les murs latéraux sont rectangulaires jusqu’aux égouts et les tuiles sont portées par la géométrie séparée. Chaque maison ordinaire possède deux vrais pans 3D qui partagent exactement les deux sommets du faîtage. Les murs latéraux rectangulaires montent jusqu’aux égouts. Le faîtage déclaré suit le pixel visible `y=1`, y compris l’épaisseur du trait de 2 px. Cela relie les deux pans d’une même maison ; cela ne crée pas de passerelles entre des maisons différentes. Chapelle, moulin et ruines sont inchangés.
- **HUD :** suppression de `REC · SP`, du préfixe terminal et des segments lumineux. La proposition est une jauge horizontale unie de 132 × 6 pixels CSS, remplie en `#8a8068` par `style.width`.
- **Prologue :** les trois rasters natifs 384 × 216 et leurs durées restent inchangés. Seuls le recadrage et les braises sont animés. Grain, tracking et réseaux de lignes noires arbitraires sont désactivés. Le deuxième texte indique publiquement que personne ne connaît réellement l’origine du Fléau, qu’il a d’abord attaqué et contaminé les récoltes, puis qu’il est devenu une maladie répandue parmi les habitants.
- **Épée :** nouveau raster natif 64 × 96, échelle monde 0,48 × 0,72, avec longue lame, garde, poignée et pommeau. Les 20 dégâts, la portée 2,2, l’arc 100° et le cooldown 0,65 s ne changent pas.
- **Lanterne :** nouveau raster natif 24 × 32, échelle monde 0,18 × 0,24, avec anneau, chapeau, montants, croisée et base médiévaux. Les mécaniques d’éclairage ne changent pas.

Les assets R2 sont des **propositions en attente de validation par Ryan**. La planche native doit distinguer les textures extraites du build, les géométries projetées par un rendu logiciel et le HUD HTML/CSS reconstitué ; elle ne doit pas être présentée comme une capture de navigateur.

## Limites de validation

Les aperçus logiciels et les tests Node/Python ne remplacent pas un essai dans un vrai navigateur, une écoute réelle, une mesure de performance ou un playtest. Le design Rôdeur n’est pas validé tant que Ryan ne l’a pas explicitement accepté. Pour la candidate Pages, la proposition 3D extérieure reste refusée ; la restauration R2, les matières intérieures, le Sang Noir, F3 et la continuité perçue des PNJ restent à juger dans un vrai navigateur. La coquille et la CSS servies ont été partiellement vérifiées à `a80ea079`, mais deux JavaScript servis ont été refusés par l’outil et les autres n’ont pas été comparés.