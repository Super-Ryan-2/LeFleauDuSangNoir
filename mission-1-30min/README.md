# Mission 1, candidate de correction du 24 décembre 2026

Version candidate multi-fichiers de **LeFléauDuSangNoir**. Les révisions précédentes `9a93ee0` et `4268e1e` restent le socle. Les anciens designs extérieurs R2 et les assets gelés sont conservés. **Le rendu réel, la fidélité artistique, la continuité perçue et le confort ne sont pas déclarés validés.**

## Candidate et commits

Ouvrir https://super-ryan-2.github.io/LeFleauDuSangNoir/LeFleauDuSangNoir-Mission1-30min.html, faire **Ctrl+F5**, choisir **« Jouer la mission 1 »** et cliquer dans le jeu.

- [`b911919`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/b911919f08022e3c3ec0356276efe9cfa362b5ff) (30/6, 3 fichiers) : Corrige le sol du moulin et la saisie des PV.
- [`73726b5`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/73726b5f1672c003dfa2c3f599b0fd40351f269e) (38/72, 4 fichiers) : Remplace la cachette du moulin par une note et texture les vannes.
- [`1307c7d`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/1307c7decd6f85eb8e81cc86997060a84e138c19) (285/54, 4 fichiers) : Corrige l’arène, les attaques et la relique de la Mère.
- [`37511de`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/37511de4d6a9c2a6d3495613852e628c8b235b26) (62/120, 5 fichiers) : Termine le rite par un fondu au noir.

Le présent guide appartient à un lot documentaire distinct. Le HEAD de `main` fait foi ; le SHA de ce commit n’est pas répété dans ses documents.

## Six points à tester, sans étendre le périmètre

1. **Sol du moulin** : approcher `#mill-door` et vérifier qu’aucun clignotement ou chevauchement n’apparaît devant la porte. Contrôle logiciel : trois segments, union 105,48 m², recouvrement 0, précision 0,001 m.
2. **Note et vannes** : lire `#mill-puzzle-note`, qui donne œil, main, cœur et la réinitialisation. Vérifier les matières et symboles des trois vannes. `#mill-hide` est retiré, `#house1-hide` est conservé. Une erreur réinitialise l’énigme sans poursuite ni dégât.
3. **Mère vivante** : vérifier que sa tête ne touche plus le plafond et observer les deux mains qui frappent le sol. L’arène passe à 7 m, le boss reste à 4 × 5 m. `groundSlam` possède deux télégraphes, inflige 25 dégâts même pendant un saut, avec pose de 0,22 s et rayon de 0,88 m.
4. **Mort et relique** : vérifier que le cadavre reste au sol, sans halo thoracique, et que `#heart-relic` est colorée et distincte du cadavre. La relique `digitizedRelic` fait 17 × 27 pixels, avec 222 pixels opaques et sept couleurs existantes.
5. **Mode développement F3** : saisir une valeur de PV, quitter le champ puis cliquer **Appliquer**. Vérifier aussi Entrée, une valeur vide ou invalide sans effet, le bornage à `mission.getMaxHp()` et la mort à 0 PV. Le HTML conserve `max="125"`.
6. **Fin du rite** : après la récompense, vérifier le fondu de 2,4 s, le maintien noir de 0,8 s et le retour au menu. La zone `exit`, `exit-path`/`exit-finish` et l’ancien tutoriel sont supprimés dans cette candidate. Ne pas tester une sortie du village ni un nouveau tutoriel.

**Aucun kill n’est requis.** L’ancien fichier `LeFléauDuSangNoir.html` est une version partielle conservée séparément ; ne pas l’utiliser pour tester cette candidate.

## Corrections et causes

- **Sol :** les deux anciens plans se chevauchaient sur 6,12 m² à `y=-0,02`. Le second segment mesure maintenant 22,2 m et une bande de jointure couvre `x=[6 ; 6,2]`.
- **Moulin :** `#mill-puzzle-note` remplace seulement `#mill-hide` et reste facultative. Les vannes réutilisent les matières et palettes existantes.
- **Mère :** l’ancienne hauteur de 4,2 m plaçait la tête dans le plafond. `groundSlam` remplace `embrace` dans cette candidate. Les 450 PV et les deux invocations sont préservés.
- **Mort :** l’ancien billboard vertical centré à `height/2` disparaissait après 2,5 s et conservait temporairement le halo. La frame `dead` est maintenant horizontale et persistante à `y=0.08`, avec `deadOpaqueBounds [2,38,61,77]`.
- **Relique :** cible séparée `digitizedRelic`, RLE/`daRawFill` sans `px()`, ancrage absolu `[34,31]`, ancrage crop `[8,10]`, SHA pixels `d9433702e52704a2431fd8e9ae4d083b6fb46e5b9fb69e8b2284ff1f3d6826af`.
- **F3 :** l’ancien rafraîchissement réécrivait le champ depuis `playerHealth` dès la perte de focus. `devHealthDraft` conserve désormais la saisie jusqu’à Appliquer ou Entrée.
- **Rite :** neuf objectifs requis au lieu de onze ; dash et 125 PV conservés. Le retour au menu est un choix d’implémentation, pas une validation narrative.

## Mode développement F3

- **Vitesse :** multiplicateur de **0,25 à 4**.
- **Lanterne :** puissance de **0 à 8**, portée de **1 à 30**.
- **Vie :** saisie exacte, Appliquer, Entrée et boutons **−25, −5, +5, +25**. Le brouillon survit à la perte de focus et au rafraîchissement.
- **Repères :** collisions, interactions avec `#id`, attaques et télégraphes, épée, PNJ et cercle d’arène. Ce sont des outils de développement, pas des icônes de jeu.

## Modifier et publier

1. Modifier seulement les sources Pages autorisées et conserver les **12 scripts classiques et leur ordre**.
2. Exécuter les tests et contre-tests sur les fichiers du commit exact. Injecter les régressions dans des copies temporaires, jamais dans le candidat.
3. **Faire un commit sur `main` après chaque modification logique**, revérifier le HEAD avant chaque push, puis le diff, les blobs et les contenus.
4. Attendre GitHub Pages, recharger avec **Ctrl+F5**, vérifier la console et jouer dans un vrai navigateur. Les blobs prouvent le dépôt, pas les fichiers rechargés.
5. Recharger le skill `amelioration-lefleau` et exécuter ses 18 contrôles avant tout playtest humain. Ne pas modifier sa checklist validée sans accord.

Ne pas recompresser les assets gelés. Ne pas modifier les **33 frames**, les **15 frames provisoires de Rôdeur**, le Sang Noir `#000000`, les dialogues non concernés, les **cinq Rôdeurs de 45 PV**, les **deux invocations** ou le **boss de 450 PV**. Aucun kill requis, FPS, arme à feu ou voix. Ne pas ajouter de décor 3D extérieur sans arbitrage.

## Validation et limites

Runtime feedback **26/26**, menu feedback **24/24** avec 107 rendus factices, supplément final **91/91** avec 44 rendus factices, ces deux derniers avec `finalMode: "playing"`. Assets Mère/relique **43/43**, préservation **17/17**, continuité **123/123**, chemins **7/7 avec 4/4**, interactions moulin **72/72**, chemins moulin **38/38 avec 21/21 et trois transitions automatiques**, scène **23/23** en `PASS_PARTIAL_SOFTWARE_ONLY`. Contre-tests boss **20/20 + 3/3**, moulin **16/16 + 3/3**, finaux **10/10 + 5/5**. Invariants documentaires **95**, catégorie séparée. Tous ces compteurs sont distincts et non additifs.

La vérification des couleurs compare les ensembles de littéraux hexadécimaux des 16 fichiers runtime : **445 avant et 445 après**, aucune couleur unique ajoutée ou supprimée. Les occurrences peuvent être déplacées ou réutilisées ; ce contrôle ne mesure pas le rendu sous la lanterne.

`resetRiteFade()` utilise `blackout.style.opacity = ""`. La régression qui rendait aussi transparents les noirs de mort et de prologue est détectée par le contre-test `normal-blackout-transparent`, puis le candidat corrigé passe les 24 contrôles menu.

Pages à `37511de4` avant ce lot : **PASS_PARTIAL**, cinq textes intégraux exacts et préfixe `pixel-font.css` de 32 768 octets exact. HTML seulement extrait, zéro JavaScript comparé ou tenté, suite CSS et assets non tous comparés, `runtimeDeploymentProven: false`. La troncature `open_url` est un incident d’outillage, pas un défaut du jeu confirmé. Ne pas rouvrir les URL JavaScript refusées.

Ces tests utilisent des DOM, renderer et Web Audio simulés ainsi que des rendus logiciels. Ils ne prouvent ni le rendu WebGL, la lumière, l’occlusion, la caméra, les performances, la console réelle ou le ressenti. **Aucun navigateur réel automatisé, playtest humain ou validation artistique de Ryan n’a été réalisé sur cette révision.**