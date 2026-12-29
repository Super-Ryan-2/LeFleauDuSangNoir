# Validation des missions 3 et 4 au 2026-12-29

## Périmètre et commits

Cette passe couvre les prototypes autonomes des missions 3 et 4, leurs tests et leurs preuves logicielles. Elle ne modifie ni les missions 1 et 2, ni la page campagne racine, ni les assets gelés, ni le manifeste DA racine.

- Mission 3 : [`f788d5908fe4d6399219b19244171a820057b305`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/f788d5908fe4d6399219b19244171a820057b305).
- Mission 4 : [`124dff2ff228060eccebb88a49f0e1d8d8d4e122`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/124dff2ff228060eccebb88a49f0e1d8d8d4e122).
- Tests initiaux : [`1abc497a2b4ac250beec01c2debf75f4441f9df1`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/1abc497a2b4ac250beec01c2debf75f4441f9df1).
- Corrections des rasters et contre-tests, C1 : [`1cf6adc2f09b6b88fb18d32bd59ebd4c5d3b32fa`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/1cf6adc2f09b6b88fb18d32bd59ebd4c5d3b32fa), cinq fichiers.
- Preuves natives, C2 : [`57221d75f10f88a90b2b46ef6bb4f68ba5c373d0`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/57221d75f10f88a90b2b46ef6bb4f68ba5c373d0), douze fichiers.

Le présent lot documentaire, C3, contient cinq fichiers : ce rapport, les deux README de mission, le README racine et `SHA256SUMS.txt`. Il ne contient pas le SHA de son propre commit. Le HEAD de `main`, son diff et ses blobs font foi après publication.

## Commandes et résultats logiciels

Les commandes complètes de reproduction sont dans le [README des tests](../tests/mission-3-4-20261229/README.md). Les commandes Node principales, exécutées depuis la racine du dépôt, sont :

```sh
NODE_NO_WARNINGS=1 node tests/mission-3-4-20261229/logic.test.js
NODE_NO_WARNINGS=1 node tests/mission-3-4-20261229/content.test.js
NODE_NO_WARNINGS=1 node tests/mission-3-4-20261229/static.test.js
NODE_NO_WARNINGS=1 node tests/mission-3-4-20261229/ui.test.js
```

La validation syntaxique utilise `node --check` sur les sources first-party M3/M4 et les tests, hors vendor Three.js. Les exports utilisent `native-sheet.js`, puis `render_native_sheet.py` avec le manifeste racine, les DA M3/M4 et le helper M1 comme baseline.

Résultats consignés :

- SYNTAX 21/21 fichiers.
- LOGIC 45/45 tests.
- CONTENT 1452/1452 contrôles.
- STATIC 1150/1150 contrôles.
- UI 27/27 contrôles avec DOM, Canvas et Web Audio simulés, `THREE` absent et repli sans WebGL.
- M3 : 74 instances, 5 361 opérations et 103 contrôles natifs.
- M4 : 146 instances, 6 396 opérations et 223 contrôles natifs.
- Total : 220 instances, 91 rasters distincts, 11 757 opérations et 326 contrôles natifs.

Ces compteurs ne sont pas additifs entre eux. Ils mesurent des fichiers, des tests, des assertions ou des contrôles de régression différents. Les cinq blobs de C1 et les douze blobs de C2 ont été relus depuis GitHub et comparés aux fichiers locaux testés.

Preuves associées : [rapport natif](../tests/mission-3-4-20261229/reports/m34-native-sheet.json), [planche SVG](../tests/mission-3-4-20261229/reports/m34-native-sheet.svg), [addendum DA](../tests/mission-3-4-20261229/reports/mission-3-4-da-addendum.json) et [journaux](../tests/mission-3-4-20261229/reports/native-sheet.log).

## Audit post-travail en 19 contrôles

1. Conformité à la demande. Statut : PASS. Le travail est limité aux prototypes M3/M4, à leurs tests et à leurs preuves. Le diff ne modifie ni canon, ni dialogue, ni asset gelé, ni fichier M1/M2. Les prototypes ne constituent pas des missions canoniques complètes et leurs durées ne sont pas validées. Les propositions DA non arbitrées sont comptées comme échec au contrôle 6, pas comme validation.
2. Périmètre du diff. Statut : PASS. Les commits initiaux sont limités aux pages, dossiers et tests M3/M4. C1 touche deux `da.js`, `ui.test.js`, `native-sheet.js` et `render_native_sheet.py`. C2 touche uniquement le README et les rapports des tests M3/M4. C3 touche les cinq fichiers documentaires listés ci-dessus. Les dossiers M1/M2 et les pages HTML de campagne racine sont hors du diff.
3. Tests sur la version exacte. Statut : PASS. Les compteurs ci-dessus portent sur les sources de C1, dont les blobs sont identiques aux fichiers testés. C2 et C3 sont documentaires. Les commandes et les rapports sont conservés dans `tests/mission-3-4-20261229/`. Aucun test n'est présenté comme ignoré ou réussi sans exécution.
4. Compteurs sans ambiguïté. Statut : PASS. SYNTAX compte 21 fichiers, LOGIC 45 tests, CONTENT 1 452 assertions, STATIC 1 150 assertions et UI 27 contrôles simulés. Les 326 contrôles natifs sont distincts des 220 instances et des 11 757 opérations `px()`. Aucun total global n'est additionné pour gonfler le score.
5. Invariants du projet. Statut : PASS. Le périmètre certifié est limité à M3/M4. Les tests vérifient le Sang Noir strictement `#000000`, le nearest-neighbor sans mipmaps, la création des textures via `pixelTexture()`/`px()`, l'ordre des neuf scripts propres à leurs pages et l'absence de kill requis dans les objectifs testés. Le diff n'ajoute ni FPS, ni arme à feu, ni voix et ne touche pas les 33 frames gelées, les assets M1/M2 ou les 12 scripts de la candidate M1. Les invariants propres à M1 ne sont pas rejoués et ne sont pas certifiés par ce statut.
6. Pipeline DA et documentation. Statut : ÉCHEC. La baseline M1 élargie compte 444 couleurs et le helper 376. Aucune couleur active, DA ou raster M3/M4 n'est inédite par rapport à cette baseline. En revanche, 17 couleurs actives, 13 couleurs DA et 8 couleurs raster sont absentes du manifeste racine. Le rapport porte `ECHEC_NON_ARBITRE`. Le manifeste reste inchangé en version 1.5.0, révision `2026-12-27-R6-MERE`, SHA-256 `dddd9d7efac818bdcdb4412961dee71002fb87787dd3d230aac506311e6990f5`. L'addendum séparé évite de casser `mission1Candidate.embeddedManifestSync`. Les assets procéduraux et leurs déclarations attendent l'arbitrage de Ryan. `SHA256SUMS.txt` couvre les fichiers M3/M4 publiés.
7. Vrai navigateur automatisé. Statut : BLOQUÉ. Aucun outil de vrai navigateur automatisé n'est disponible. Le test UI force `global.THREE = undefined` et exerce seulement le repli sans WebGL. Aucune console navigateur ni requête réseau réelle n'est capturée.
8. Inspection visuelle réelle. Statut : BLOQUÉ. Les captures navigateur avant/après sont absentes. Les cinq PNG ont été ouverts et inspectés comme rendus logiciels, puis intégrés au SVG. L'affiche `PORTEUR` montre ses sept lettres et les cous et continuités corrigés sont visibles sur les rasters contrôlés. Les boss restent schématiques, le carré clair du Boucher est peu lisible comme arme et la fresque reste abstraite. Cette inspection complémentaire ne satisfait pas le contrôle navigateur.
9. Cohérence visuelle globale. Statut : BLOQUÉ. Les captures réelles de scènes complètes sont absentes. Les planches logicielles ne montrent pas le jeu avec éclairage, HUD, transitions et échelle réelle. L'unité du style 16 bits, les proportions, les contrastes et la lisibilité en jeu restent à inspecter sur captures navigateur puis à arbitrer par Ryan.
10. Cohérence du monde et continuité des états. Statut : BLOQUÉ. L'exploration réelle n'est pas testée. Les tests Node couvrent le monde sans renderer, les restaurations, les sauvegardes, les objectifs et plusieurs transitions. Ils ne prouvent pas la continuité perçue pendant une exploration navigateur ni tous les despawns et retours de zone.
11. Parcours fonctionnel automatisé. Statut : BLOQUÉ. Le parcours navigateur complet n'est pas testé. Les tests couvrent déplacement, dash, sauts, épée, contre, Combo, collisions, PNJ, boss, sauvegardes, progression et interfaces simulées. Pour l'Emprise, deux entrées `attackPressed`, sans condition de position, libèrent le joueur et une sortie automatique survient après 4 s ; la position de l'ancrage et le type léger des coups ne sont pas vérifiés.
12. Performance et chargement. Statut : BLOQUÉ. Les mesures sur la cible PC ne sont pas disponibles. Temps de chargement, FPS, frame time et mémoire sont non mesurés. Les erreurs réseau réelles ne sont pas capturées. Les tailles de fichiers et les empreintes ne sont pas des mesures de performance.
13. Publication réelle. Statut : BLOQUÉ. La comparaison complète des fichiers servis n'est pas disponible. Le commit `main`, les diffs et les blobs GitHub de C1 et C2 sont vérifiés. Les [pages Mission 3](https://super-ryan-2.github.io/LeFleauDuSangNoir/LeFleauDuSangNoir-Mission3.html) et [Mission 4](https://super-ryan-2.github.io/LeFleauDuSangNoir/LeFleauDuSangNoir-Mission4.html) répondent avec leurs titres et libellés attendus lors du contrôle du 2026-12-29. Seule une extraction texte est lue. Le HTML brut, les CSS, JavaScript et assets effectivement servis ne sont pas comparés aux blobs du commit. `runtimeDeploymentProven` reste faux.
14. Correction et contre-test. Statut : ÉCHEC. C1 corrige le rognage de `PORTEUR`, ajoute le cou et les continuités sur les rasters contrôlés, avec 326 contrôles natifs. Les blobs C1 sont identiques aux fichiers testés et le libellé UI ne revendique plus un rendu Three.js. En revanche, l'écart reproductible de l'Emprise n'est pas corrigé : le code ne contrôle ni l'ancrage ni le type léger des coups. Ce point reste donc ouvert et expliqué, pas déclaré terminé.
15. Rapport de preuve. Statut : PASS. Le statut couvre les preuves logicielles disponibles. Ce rapport lie les commits exacts de code et de preuves, les commandes, les résultats, les rapports et les limites. Le commit documentaire C3 est vérifié séparément après publication, sans auto-référence dans ce fichier. Les preuves distinguent audit statique, simulation Node, rendu logiciel, ouverture Pages, vrai navigateur, écoute réelle et playtest humain.
16. Restitution concise. Statut : PASS. La réponse finale suit les rubriques Constat, Cause probable, Action, Validation et Reste à tester, sans sur-vendre les résultats.
17. Demande humaine minimale. Statut : PASS. Aucun playtest humain n'est demandé dans l'état actuel. Les arbitrages restants sont limités à la DA procédurale et ses couleurs, aux réserves visuelles, puis à l'Emprise et à l'équilibrage après correction ou choix explicite. Une écoute et un playtest ne seront utiles qu'après validation technique navigateur.
18. Mémoire durable. Statut : NON APPLICABLE. Aucune nouvelle préférence, interdiction ou règle réutilisable n'a été confirmée par Ryan dans cette passe. Les choix réversibles M3/M4, les compteurs, les HEAD, les hashes et l'état Pages ne sont pas transformés en mémoire durable. Les règles déjà confirmées restent dans Apprentissages et toute évolution relira `main`.
19. Feedback perceptible des coups. Statut : BLOQUÉ. Aucune capture navigateur avant/après avec console et repères temporels n'est disponible. Les rasters natifs et les simulations ne prouvent ni la visibilité du flash, du recul et des particules dans le rendu réel, ni l'absence de déplacement logique induit à l'écran.

## Journal minimal de fin d'audit

- Version et commit audités : sources C1 `1cf6adc2f09b6b88fb18d32bd59ebd4c5d3b32fa`, preuves C2 `57221d75f10f88a90b2b46ef6bb4f68ba5c373d0`, puis lot documentaire C3 identifié par le HEAD de `main` après publication.
- Contrôles PASS : 1, 2, 3, 4, 5, 15, 16 et 17, soit 8 contrôles avec le périmètre et les réserves indiqués.
- Contrôles ÉCHEC et corrections : 6 pour la DA non arbitrée et 14 pour l'Emprise non corrigée. Les corrections de rasters C1 et leurs contre-tests sont passées, mais ne ferment pas ces deux échecs.
- Contrôles BLOQUÉ et raison : 7, 8, 9, 10, 11, 12, 13 et 19, soit 8 contrôles. Il manque le vrai navigateur, les captures comparables, les mesures cible et la comparaison complète des fichiers servis.
- Contrôles NON APPLICABLE et justification : 18, soit 1 contrôle, parce qu'aucune nouvelle règle durable n'a été confirmée.
- Preuves et captures : rapports Node, exports natifs, addendum DA et cinq PNG inspectés logiciellement dans le SVG. Aucune capture navigateur ou GPU.
- Validations humaines encore nécessaires : arbitrage DA et Emprise, puis inspection visuelle, écoute et équilibrage après les contrôles techniques bloqués.
- Évolutions de l'audit à proposer à Ryan : ajouter deux contre-tests négatifs pour l'Emprise, une attaque hors de l'ancrage et une attaque lourde sur l'ancrage. Le test actuel intitulé « deux coups sur l'ancrage » ne vérifie ni la position ni le type de coup. Cette extension ne modifie pas la référence validée sans son accord.

## Limite finale

Aucun vrai navigateur automatisé, rendu WebGL, capture GPU, appareil physique, écoute réelle, mesure de performance ou playtest humain n'a été réalisé. Les pages accessibles et les blobs GitHub vérifiés ne changent pas ces limites.
