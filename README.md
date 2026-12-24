Ce dossier contient le jeu LeFléauDuSangNoir et ses documents de développement dans l’univers de Gallia. Commence par `AGENTS.md`, puis lis `docs/projet-gallia.md`, `docs/bible-canonique.md` et `docs/audit-synchronisation.md`. Pour tout travail sur un asset, lis aussi `docs/DA-PIPELINE.md` et `docs/da-manifest.json`.

## Version à tester maintenant

**[Ouvrir la mission 1 sur GitHub Pages](https://super-ryan-2.github.io/LeFleauDuSangNoir/LeFleauDuSangNoir-Mission1-30min.html)**, faire **Ctrl+F5**, puis choisir **« Jouer la mission 1 »**. Cliquer dans le jeu pour prendre le contrôle. Aucun kill n’est requis.

Les corrections sont publiées dans [`9a93ee0`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/9a93ee0826ce6608d84c176a8d70d0b185dabe2f) pour les interactions, le chemin et le moulin, puis [`4268e1e`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/4268e1e24c865e37b05602fde65a3e7e731f7b79) pour la Mère des Cendres et les finitions. Le commit documentaire ne s’auto-référence pas par son SHA : le HEAD de `main` après publication reste autoritaire. La coquille fait 13 721 octets, SHA-256 `1a84822725093b1f50f0477039667edeae883abbbf6086af70a1d1466856a3c5`. Le guide est dans [`mission-1-30min/README.md`](mission-1-30min/README.md), l’audit dans [`docs/mission-1-30min-audit.md`](docs/mission-1-30min-audit.md) et les empreintes dans [`docs/mission-1-30min-validation.json`](docs/mission-1-30min-validation.json).

Cette révision divise par deux les hitboxes des **18 portes physiques**, exige proximité et direction du regard pour **E**, double le volume de `#path-refuge`, supprime les icônes flottantes et rend automatiques seulement `#mill-door` et `#mill-path-exit`. `exit-path` reste manuel après le rite. `exit-finish` est une action entre deux barrières R2, pas une porte flottante. `millExterior` est rouvert en L de **36 × 40 m** avec les éléments R2 existants, sans nouveau décor 3D non arbitré. Les barricades ont un modèle et un collider qui se déplacent ensemble, `#mill-hide` est une trappe à charnière et l’énigme affiche **œil, main, cœur**, puis **1/3, 2/3, 3/3**.

La Mère des Cendres utilise trois frames natives **64 × 80** numérisées depuis la référence validée. Le balayage de 18 dégâts est évitable par un saut d’au moins **0,35 m** ou en sortant du cône, sans immunité contre les autres attaques. Chaque coup du boss remplace un tremblement borné à **0,32 s**, désactivable dans les réglages de confort.

Les 33 frames validées, les 15 frames provisoires de Rôdeur, les palettes et assets gelés, le Sang Noir `#000000`, l’ordre des 12 scripts, les dialogues non concernés, les cinq Rôdeurs de 45 PV, les deux invocations et le boss de 450 PV sont préservés. **Le rendu réel, la continuité perçue, la fidélité artistique, le timing du saut et le confort du tremblement ne sont pas déclarés validés.** Le playtest par défaut reste limité au village et au chemin jusqu’au refuge ; le retour explicite de Ryan ouvre séparément le boss pour son sprite, le saut et le tremblement, sans valider le rite, la sortie ou toute la mission.

**Workflow obligatoire : faire un commit sur `main` après chaque modification logique.** Conserver l’ordre des 12 scripts classiques, exécuter les tests et leurs contre-tests, revérifier le HEAD avant chaque push, puis le diff, les blobs et les contenus. Attendre GitHub Pages, recharger avec Ctrl+F5, vérifier la console et jouer dans un vrai navigateur. Ne pas accumuler les changements non poussés. N’ajouter aucun remplissage obligatoire pour atteindre 30 minutes et aucun nouveau décor 3D extérieur sans demande explicite de Ryan.

## Contenu

- `LeFleauDuSangNoir-Mission1-30min.html` et `mission-1-30min/` : candidate de la mission 1 déployée sur GitHub Pages, avec sources JavaScript et CSS directement modifiables.
- `LeFléauDuSangNoir.html` : ancienne version Three.js autonome et partielle, conservée à la racine du projet.
- `assets/images/Jeu` : 5 planches PNG du jeu, avec leurs statuts détaillés dans `docs/index-references-DA.md`.
- `assets/images/References` : 4 designs Drive validés. Les propositions 16 bits n’ont plus de copie JPG locale, mais leurs liens Drive restent documentés.
- `Mission 1` : dialogue de l’Aveugle à réécrire, puis notes, scénario exact et gameplay de la mission.
- `docs` : bible canonique, audit, index du projet, index DA, sources des images, pipeline DA commun et manifeste des palettes.
- `assets/audio/Gallia_Valmire_Music` : 5 WAV, script de génération, composition, guide d’intégration et vérifications techniques.
- `SHA256SUMS.txt` : empreintes des fichiers de cet espace de travail.

L’ancien HTML autonome incorpore ses assets. La candidate Pages charge ses scripts et styles locaux depuis `mission-1-30min/`, sans média distant. Les PNG de `assets/images/Jeu` sont des planches de contrôle et d’aperçu, pas des fichiers à charger séparément. Les quatre planches R2 sont produites à partir des scripts inline extraits de l’ancien HTML, puis rendues logiciellement. Ce ne sont pas des captures de navigateur.

## Statuts à respecter

La bible et l’audit sont les références de design. LeFléauDuSangNoir est le jeu en développement, appelé à être amélioré continuellement. L’ancien HTML Three.js couvre un périmètre partiel. La candidate Pages implémente la mission 1 jusqu’au boss, au rite et à la sortie dans le noyau simulé, mais le code ne définit pas à lui seul le canon narratif et ne remplace pas le playtest.

Les **24 frames de villageois**, les **6 frames du villageois aveugle** et les **3 rasters de cadavres** sont préservés à l’identique. Ryan a validé le design des villageois et des six frames de l’Aveugle : ne plus les modifier. Cette validation ne porte pas sur le dialogue de l’Aveugle ni sur un rendu dans un vrai navigateur.

Le principe des Rôdeurs est arbitré, mais **leur design visuel reste en attente de validation**. Les corrections R2 des yeux, toits, HUD, épée, lanterne et prologue sont également des propositions en attente de ton accord. Les autres propositions 16 bits conservent le statut indiqué dans les index. Le Sang Noir reste strictement `#000000` ; le sang humain rouge est réservé à l’Aveugle non infecté.

Les tests consignés pour la version Three.js sont simulés sous Node et Python. Les exports prouvent le contenu des scripts inline ou externes du build ; les aperçus sont ensuite des rendus logiciels. Ils ne prouvent ni le rendu dans un vrai navigateur, ni une écoute réelle, ni les performances, ni un playtest humain.

Pour la candidate Pages, les contrôles PASS sont de **34 assertions d’assets**, **91 contrôles runtime simulé avec 44 rendus factices**, **17 contrôles de préservation**, **98 contrôles statiques et d’invariants**, **123 contrôles de continuité**, **7 contrôles de chemins avec 4/4 parcours**, **72 contrôles d’interactions moulin**, **38 contrôles de chemins moulin avec 21/21 parcours et 3 transitions automatiques** et **23 contrôles de scène logicielle** en `PASS_PARTIAL_SOFTWARE_ONLY`. Les contre-tests détectent **14 défauts boss**, **16 défauts moulin** et **3 défauts finaux** dans des copies temporaires, puis les rejeux du candidat seul passent. Ces catégories ne sont pas additionnées et les méta-controles relisent des rapports sans créer de score global. Les anciennes durées estimées sont obsolètes et la durée n’a pas été recalculée. À `4268e1e`, la CSS, l’ancien guide et `SHA256SUMS.txt` servis ont été comparés à l’identique, mais le HTML brut et les JavaScript servis ne sont pas tous comparés. La publication Pages reste donc **PARTIELLE**, sans navigateur réel, WebGL interactif, console réelle, performance ou playtest humain validé. Voir le [rapport de mission](docs/mission-1-30min-audit.md) et le [rapport de validation](docs/mission-1-30min-validation.json).

Aucun fichier `.uproject` ou `.blend` n’a été trouvé dans les sources rassemblées ici. Ce dossier n’est donc pas présenté comme un projet Unreal ou Blender complet. La stack de travail actuelle est Three.js dans Vibe Work.

## Ancienne version autonome : Valmire en sprites 2D

Cette section décrit l’ancien `LeFléauDuSangNoir.html`, pas la candidate Pages nommée au début du README. Double-cliquer sur ce fichier ouvre la version autonome partielle dans ton navigateur. Il incorpore Three.js r128 et sa licence MIT : aucune installation, aucun serveur local et aucune connexion ne sont nécessaires. Ce HTML possède sa propre version du jeu ; modifier le canvas React ou les fichiers de la candidate Pages ne le met pas à jour automatiquement.

### Prologue automatique

**Nouvelle partie** lance une cinématique de trois tableaux digitisés en 384 × 216, sans voix. Les premier et troisième textes sont inchangés. Le deuxième devient : « Personne ne sait réellement d’où vient le Fléau. Il a d’abord attaqué et contaminé les récoltes, puis il est devenu une maladie qui s’est répandue parmi les habitants. » Cette phrase décrit la connaissance publique incomplète au début du jeu ; elle ne change pas la vérité cachée révélée plus tard. Les tableaux durent 16,5, 11,5 et 17,5 secondes, puis un fondu au noir de 1,15 seconde précède la première personne. Leurs rasters RLE sont inchangés.

La lecture et le redémarrage sont automatiques. Il n’y a **ni chapitre, ni compteur, ni bouton, ni avancement par clic, Entrée ou Espace**. Les anciens libellés « IMAGE EN COURS », « PASSER LE PROLOGUE » et `I / III` ont été supprimés. **Échap ouvre seulement la pause.** Le menu conserve ses propres boutons ; cette suppression concerne le prologue.

En R2, seuls le recadrage, les braises et le fondu sont animés. Les réseaux de lignes noires arbitraires, le grain et le tracking pendant la cinématique sont supprimés.

Le fichier `assets/images/Jeu/apercu-prologue-digitise.png` montre neuf échantillons produits par les fonctions extraites du HTML et les trois textes. Il s’agit d’un rendu logiciel, pas d’une validation du rendu réel dans ton navigateur.

### Carte agrandie et exploration

La première personne commence dehors de Valmire au point `[0, 1.6, 38]`. Les limites de la version actuelle sont x ±16 et z −36…40, avec une entrée du village à z 7,2. Le décor compte 14 maisons et 13 colliders, 67 obstacles circulaires, 27 arbres, 35 props, 6 feux et 14 cadavres.

En R2, chacune des 10 maisons ordinaires possède deux vrais pans 3D qui partagent exactement les deux sommets de leur faîtage, soit 20 pans. Les murs latéraux montent jusqu’aux égouts et les pignons avant/arrière sont conservés. Cela relie les deux pans d’une même maison ; cela ne crée pas de passerelle entre des maisons différentes. Chapelle, moulin et ruines sont inchangés.

Quatre villageois génériques fuient vers des maisons à l’entrée, disparaissent puis referment les portes avec un impact procédural. Leur fuite accélère quand le joueur approche. L’objectif passe de `ENTRER DANS VALMIRE` à `ENQUÊTER SUR VALMIRE`. La pause fige la fuite ; le démarrage, la réinitialisation et le retour au menu restaurent les villageois et les portes.

Cette expansion agrandit le jeu sans changer la structure canonique très linéaire de la mission. Elle ne prétend pas implémenter toute la mission, la Mère des Cendres, les reliques ou la progression canonique.

### Rôdeurs et combat

Cinq Rôdeurs provisoires sont placés dans la carte. Ce sont d’anciens villageois infectés, avec une allure de mort-vivant, des yeux rouges sur les frames avant et de profil, aucun œil rouge au dos et du Sang Noir strictement noir. Ils attaquent au corps à corps et sont distincts du Porteur, sans son armure.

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

## Organisation retenue

L’ancien HTML autonome est à la racine pour être ouvert directement. La candidate Pages utilise une coquille à la racine et ses sources dans `mission-1-30min/` ; son URL Pages est la cible de test, pas le double-clic local. `assets/images` ne contient que `Jeu` et `References`. L’ancien dossier de travail a été supprimé après déplacement de ses fichiers. Les six propositions JPG locales ont été supprimées à ta demande ; leurs références Drive restent dans les index. Le dossier `Mission 1` accueillera les dialogues, notes, scénario exact et gameplay de la mission.

Le canvas séparé « Le Fléau du Sang Noir : prologue et mission 1 » existe toujours dans Vibe. Cette réorganisation locale ne l’a pas supprimé ; ne pas le modifier sans demande explicite.

## Audio

Les WAV du pack sont en PCM 16 bits, stéréo, 44 100 Hz. Le guide `LISEZ_MOI.txt` du pack explique leur usage et leur intégration conseillée. Les fondus, le ducking et le mix final restent à produire et à écouter dans le jeu. Le sound design procédural du HTML Three.js est un ajout temporaire distinct, également à écouter.
