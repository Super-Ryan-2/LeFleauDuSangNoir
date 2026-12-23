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

## Révision du village et revert DA R2 du 23 décembre 2026

- Ryan a refusé la proposition 3D extérieure et les barrières ajoutées sans demande. Le commit `e318f0cbc149aebabae200325e5be30a5a383710` restaure donc les anciens blocs R2 des arbres, props, feux et portes des villageois, ainsi que l’atlas d’icônes, depuis `27f3b48bbf442b6f3d01c4f15673f1a6b53bf9a8`.
- Les cibles extérieures redeviennent des icônes pixel `legacyIcon` avec orientation et oscillation R2. Les 19 arbres et rochers ajoutés au chemin, `buildMillPathDetails` et les nouvelles barrières 3D sont supprimés. Les palissades canoniques de Valmire restent en sprites R2.
- Le mobilier procédural de `house1`, `house2`, `house3` et `chapel` est conservé, car Ryan trouve les intérieurs meilleurs. Les portes alignées, les trajectoires des PNJ hors des murs et le correctif de capture du pointeur sont également conservés.
- Le village élargi, l’exploration facultative et le chemin extérieur restent en place. Le chemin compte dix cibles espacées et seule sa sortie est obligatoire. Aucune lecture ou attente obligatoire n’est ajoutée pour remplir la durée.
- Le manifeste ne déclare aucune nouvelle couleur. La restauration extérieure réutilise les palettes R2 existantes, sans nouvelle texture numérisée ni recompression des assets préservés. Les intérieurs procéduraux conservés réutilisent les matériaux existants.

Cette révision est contrôlée par des tests simulés et des audits statiques. Elle ne constitue ni une validation WebGL dans un vrai navigateur, ni une validation artistique ou un playtest complet. Les blobs prouvent le contenu du dépôt GitHub, pas les JavaScript effectivement servis par Pages. Ryan doit retester la même zone que sur la capture refusée, puis le village et le chemin **jusqu’au refuge seulement**, avant toute nouvelle passe sur le boss, le rite ou la sortie.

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

Les aperçus logiciels et les tests Node/Python ne remplacent pas un essai dans un vrai navigateur, une écoute réelle ou un playtest. Le design Rôdeur n’est pas validé tant que Ryan ne l’a pas explicitement accepté. Pour la candidate Pages, la proposition 3D extérieure a été refusée et retirée ; la restauration R2 et les intérieurs conservés restent à juger par Ryan dans un vrai navigateur.
