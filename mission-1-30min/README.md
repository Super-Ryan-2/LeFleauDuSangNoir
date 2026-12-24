
Version candidate multi-fichiers de **LeFléauDuSangNoir** sur GitHub Pages. Les révisions [`9a93ee0`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/9a93ee0826ce6608d84c176a8d70d0b185dabe2f) et [`4268e1e`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/4268e1e24c865e37b05602fde65a3e7e731f7b79) corrigent les interactions, le moulin, le chemin, la Mère des Cendres et le tremblement demandés par Ryan. Les anciens designs extérieurs R2 et les assets gelés sont conservés. **Le rendu réel, la fidélité artistique, la continuité perçue, le timing du saut et le confort du tremblement ne sont pas déclarés validés.**

## Jouer et vérifier cette passe

### Périmètre A : village et chemin jusqu’au refuge

1. Ouvrir https://super-ryan-2.github.io/LeFleauDuSangNoir/LeFleauDuSangNoir-Mission1-30min.html puis recharger avec **Ctrl+F5**. Choisir **« Jouer la mission 1 »** et cliquer dans le jeu pour prendre le contrôle.
2. Approcher une porte sans la viser, puis la viser de près et appuyer sur **E**. L’interaction doit exiger à la fois la proximité et la direction du regard. Une cible dans le dos ne doit pas être sélectionnée. Juger si la sélection est lisible, sans confondre cette visée d’interaction avec une visée d’arme.
3. Vérifier que les portes ne s’ouvrent plus depuis le milieu de la route et que leurs zones d’interaction sont bien réduite de moitié. Contrôler la même exigence sur les sorties de maisons et de chapelle.
4. Dans le village et sur le chemin, vérifier l’absence d’icônes flottantes au-dessus des objets. Les identifiants **F3** restent des outils de développement, pas des icônes de jeu.
5. Suivre le chemin jusqu’à `#path-cart`, `#path-corpse` et `#path-refuge`. Le refuge a un volume doublé, mais son interaction de type porte reste réduite sur son seuil. **S’arrêter au refuge** pour ce périmètre et signaler les défauts avec leur identifiant F3 `#id`.

### Périmètre B : boss, séparément

1. Pour ce test séparé, atteindre l’arène sans considérer les zones intermédiaires comme validées. Observer la Mère des Cendres au repos, pendant son télégraphe et à sa mort. Juger la silhouette squelettique, le crâne fissuré, les longs bras, les griffes, le Cœur orange, la taille des pixels et la fidélité à la référence validée.
2. Pendant le balayage, sauter au moment de l’impact ou sortir du cône. Un saut d’au moins **0,35 m** évite cette attaque et affiche **« BALAYAGE ÉVITÉ · SAUT »**. Signaler si le timing est lisible et si le télégraphe **« SAUTE OU SORS DU CONE »** est compris.
3. Vérifier que la pluie de cendre, l’étreinte et la ligne de feu restent dangereuses pendant un saut. Le saut ne doit pas devenir une immunité générale.
4. À chaque coup du boss, juger l’intensité et la durée du tremblement de **0,32 s**. Désactiver les tremblements dans les réglages de confort et vérifier que cette impulsion disparaît aussi. Signaler toute gêne ou tout inconfort.
5. Pour signaler un défaut précis, ouvrir **F3** et relever `#mere-des-cendres` ou l’identifiant de l’attaque concernée. **Ne pas étendre ce test au rite, à la sortie ou à une validation globale de la mission.**

**Aucun kill n’est requis pour progresser.** L’ancien fichier `LeFléauDuSangNoir.html` est une version partielle conservée séparément ; ne pas l’utiliser pour tester cette candidate.

## Corrections publiées

### Interactions, chemin et moulin dans `9a93ee0`

- Les **18 portes physiques**, sorties comprises, ont leur rayon d’interaction divisé par deux. La sélection combine proximité et cône de regard ; la cible la plus centrée est choisie lorsque plusieurs cibles sont visibles. Cette visée d’interaction n’ajoute ni arme à feu, ni tir, ni visée d’arme.
- `#path-refuge` double de volume. Son interaction de porte est néanmoins réduite de moitié sur son seuil, conformément à la demande sur les portes.
- `#mill-door` et `#mill-path-exit` sont les deux transitions automatiques demandées. L’entrée dans le chemin se fait en arrivant à la façade, et la sortie se fait à la fin physique et logique du chemin, sur toute sa largeur. Un verrou empêche les doubles transitions et les réentrées immédiates. Ces deux cibles conservent leurs repères F3 mais ne répondent pas à **E**.
- `exit-path`, après le rite, reste une transition manuelle hors du périmètre automatique demandé. `exit-finish` est une action de fin entre deux barrières R2, pas une porte flottante ni une transition de zone.
- `millExterior` est une zone ouverte en L de **36 × 40 m**, sans plafond de maison étirée. La façade, la roue et la porte utilisent les éléments R2 existants. Aucun nouveau décor 3D extérieur non arbitré n’a été ajouté.
- Les icônes flottantes `legacyIcon` et les anneaux de guidage monde sont absents des dix zones inspectées. `#mill-barricade-1` et `#mill-barricade-2` utilisent des poutres et des poteaux de barricade, pas des images de maison. Leur modèle et leur collider se déplacent ensemble et libèrent réellement le passage.
- `#mill-hide` est une trappe avec charnière au contact du plancher. Les portes de retour et d’arène sont adossées à des murs. Le jeton est posé sur son tonneau.
- L’énigme affiche immédiatement l’ordre canonique **œil, main, cœur**, puis la vanne suivante **1/3, 2/3, 3/3**. Une erreur renvoie au registre de la chapelle. L’ancienne note non canonique du moulin est supprimée ; les deux pages du registre restent inchangées.

### Mère des Cendres et finitions dans `4268e1e`

- L’ancien `drawMere` est supprimé. Trois frames natives **64 × 80**, `idle`, `windup` et `dead`, sont numérisées depuis la référence validée, encodées en RLE hors ligne et décodées avec `daRawFill`, sans `px()`. Elles utilisent seulement l’union des palettes existantes `surface` et `fire`, soit **43 couleurs**.
- Le billboard mesure **4 × 5 m** et le halo du Cœur suit le pixel **[34,31]**. Les **450 PV**, les deux invocations, les cinq Rôdeurs de 45 PV, les 33 frames validées et les 15 frames provisoires de Rôdeur sont préservés.
- Le balayage conserve **18 dégâts**. Seule cette attaque utilise le seuil de saut de **0,35 m**. Chaque coup du boss remplace une impulsion de tremblement de **0,32 s**, avec enveloppe quadratique. Le réglage `shakeEnabled` la désactive et la réinitialise.
- Seules les pages concernées `arena-door` et `path-mill-sign` changent. Les autres dialogues et libellés communs sont préservés.

## Mode développement F3

- **Vitesse :** multiplicateur de **0,25 à 4**.
- **Lanterne :** puissance de **0 à 8**, portée de **1 à 30**.
- **Vie :** valeur exacte et boutons **−25, −5, +5, +25**. Une valeur vide ou invalide est ignorée ; **0 PV** déclenche la mort.
- **Repères :** collisions, interactions avec `#id`, attaques et télégraphes, épée, PNJ et cercle d’arène. Les cercles de diagnostic sont des lignes horizontales, pas des sprites volants.
- **Fermeture :** le panneau et les verrous de saisie se ferment, les repères cochés persistent dans la même session.
- **Reset des réglages :** vitesse `1`, puissance `2,7`, portée `11`, interactions seules cochées.
- **Nouvelle session :** Recommencer ou revenir au menu détruit les repères et réinitialise les réglages. F3 ne s’ouvre pas pendant un dialogue.

## Commandes

- **WASD** : se déplacer.
- **Souris** : regarder et viser les interactions.
- **Clic** : épée pendant le contrôle.
- **E** : interagir avec la cible visée et faire avancer les dialogues sans perdre le contrôle.
- **F** : lanterne.
- **R** : soin.
- **Espace** : saut.
- **Maj** : Pas de cendre après le rite.
- **M** : son.
- **F3** : mode développement.
- **Échap** : pause.

## Modifier et publier

1. Modifier les sources dans `mission-1-30min/js/`, `mission-1-30min/css/` ou la coquille racine. Conserver les **12 scripts classiques et leur ordre**.
2. Exécuter les tests système, géométriques, runtime, préservation, accessibilité, statiques et contre-tests sur les fichiers rechargés depuis le commit exact. Injecter les régressions dans des copies temporaires, jamais dans le candidat, puis rejouer le candidat seul.
3. Vérifier les contacts au sol et aux murs, la contenance des collisions, les relations sémantiques entre objets, la présentation R2 extérieure et l’identité exacte du build testé. Inspecter des plans de dessus de la scène complète et rejouer des chemins avec le vrai `movePlayer`, le rayon joueur et `getNearestInteraction`. Une planche de modèles isolés ne suffit pas à valider leur placement dans la scène.
4. **Faire un commit sur `main` après chaque modification logique** et revérifier le HEAD distant avant chaque push. Vérifier ensuite le diff, les blobs et les contenus relus.
5. Attendre GitHub Pages, recharger avec **Ctrl+F5**, vérifier la console et jouer dans un vrai navigateur. Les blobs prouvent le dépôt, pas les fichiers réellement rechargés par Pages.
6. Recharger le skill `amelioration-lefleau` et exécuter les 18 contrôles de `audit-post-travail.md` avant de demander un playtest humain.

Ne pas recompresser les assets gelés dans `prologue-frames.js` et `standalone-helpers.js`. Ne pas modifier les **33 frames**, le Sang Noir `#000000`, les dialogues non concernés, les **cinq Rôdeurs de 45 PV**, les **deux invocations** ou le **boss de 450 PV** sans demande explicite. Ne pas ajouter de modèle procédural extérieur à la place des sprites R2 sans arbitrage.

## Structure

- `../LeFleauDuSangNoir-Mission1-30min.html` : coquille HTML, CSP et ordre des 12 scripts.
- `css/pixel-font.css` et `css/menu-prologue-style.css` : police, menus, HUD et panneau F3.
- `js/standalone-helpers.js` et `js/prologue-frames.js` : helpers, manifeste embarqué et frames gelées.
- `js/standalone-app-prefix.js` : sprites R2, intérieurs, épée, Sang Noir et lanterne.
- `js/mission-1-content.js` : zones, cibles, meubles et dialogues.
- `js/mission-1-system.js` : progression, interactions, intérieurs, énigmes, combat et rite.
- `js/menu-prologue-init.js` : initialisation, boucle principale, dialogues, prompts et mode F3.
- Les autres scripts conservent leurs rôles et leur ordre dans la coquille.

## Validation et limites

Sur le candidat runtime [`4268e1e`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/4268e1e24c865e37b05602fde65a3e7e731f7b79), après les contre-tests et les rejeux du candidat seul :

- **34 contrôles d’assets PASS** : RLE, palette, décodage, dimensions, nearest-neighbor, empreintes et ancrage du Cœur.
- **91 contrôles runtime simulé PASS**, **44 rendus factices**, `finalMode: "playing"`, aucun avertissement Three.js : saut du seul balayage, autres attaques, tremblement, dialogues, pointeur, boss, transition automatique et progression jusqu’au refuge.
- **17 contrôles de préservation PASS** et **98 contrôles statiques et d’invariants PASS**. Ce dernier compteur est un méta-contrôle qui vérifie aussi les rapports, il ne s’ajoute pas aux tests sous-jacents.
- **123 contrôles de continuité PNJ PASS**, sans avertissement Three.js, et **7 contrôles de chemins PASS avec 4/4 parcours**.
- **72 contrôles d’interactions moulin PASS**, **38 contrôles de chemins moulin PASS avec 21/21 parcours et 3 transitions automatiques**, puis **23 contrôles de scène logicielle PASS** en `PASS_PARTIAL_SOFTWARE_ONLY`.
- **14 contre-tests boss**, **16 contre-tests moulin** et **3 contre-tests finaux** détectent chacun le défaut injecté dans une copie temporaire. Les rejeux du candidat seul passent : **2**, **3** et **3** suites respectivement.
- La planche du boss extraite du build correspond aux opérations et aux pixels hors ligne. Son inspection est **PASS_PARTIAL_SOFTWARE_ONLY** : silhouette, crâne, bras, griffes et Cœur sont proches de la référence, mais les détails fins sont simplifiés et les pieds de la frame de mort approchent le bord inférieur.

Les compteurs mesurent des catégories différentes et **ne sont pas additionnés**. Les avertissements Node `UNDICI-EHPA` sont environnementaux. Le commit exact, les commandes et le journal des 18 contrôles sont consignés dans `docs/mission-1-30min-audit.md` et `docs/mission-1-30min-validation.json`.

Ces tests utilisent des DOM, renderer et Web Audio simulés ainsi que des rendus logiciels. Ils ne prouvent ni le rendu WebGL, la lumière, l’occlusion, la caméra, la lanterne, les performances, la console réelle ou le ressenti. **Aucun navigateur réel automatisé, playtest humain ou validation artistique de Ryan n’a été réalisé sur cette révision.** La publication Pages reste **PARTIELLE** tant que les HTML, CSS, JavaScript et assets effectivement servis ne sont pas tous comparés au commit. Les blobs prouvent le dépôt, pas les fichiers rechargés par le navigateur.

Les anciennes estimations de durée ne s’appliquent plus. Ne pas ajouter de remplissage obligatoire pour atteindre 30 minutes.
