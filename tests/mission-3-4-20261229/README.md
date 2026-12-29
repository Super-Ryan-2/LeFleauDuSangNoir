# Tests des missions 3 et 4

Commandes à exécuter depuis la racine du dépôt. Les tests Node ne nécessitent pas de paquet externe. La planche native Python nécessite Pillow.

## Suite Node

```sh
NODE_NO_WARNINGS=1 node tests/mission-3-4-20261229/logic.test.js
NODE_NO_WARNINGS=1 node tests/mission-3-4-20261229/content.test.js
NODE_NO_WARNINGS=1 node tests/mission-3-4-20261229/static.test.js
NODE_NO_WARNINGS=1 node tests/mission-3-4-20261229/ui.test.js
```

Validation syntaxique des sources first-party et des tests, hors vendor Three.js :

```sh
{ find mission-3-45min/js mission-4-50min/js -maxdepth 1 -type f -name '*.js' ! -name 'three.r128.min.js'; find tests/mission-3-4-20261229 -maxdepth 1 -type f -name '*.js'; } | sort | while IFS= read -r file; do node --check "$file" && echo "PASS $file"; done
```

Résultat du 2026-12-29 : SYNTAX 21/21, LOGIC 45/45, CONTENT 1452/1452, STATIC 1150/1150 et UI 27/27. Le test UI force `global.THREE = undefined` et exerce le repli sans WebGL. Son DOM, son Canvas et son audio sont simulés.

## Rasters natifs et planches

```sh
node tests/mission-3-4-20261229/native-sheet.js mission-3 /tmp/m34-native-m3.json
node tests/mission-3-4-20261229/native-sheet.js mission-4 /tmp/m34-native-m4.json
python tests/mission-3-4-20261229/render_native_sheet.py \
  --m3 /tmp/m34-native-m3.json \
  --m4 /tmp/m34-native-m4.json \
  --manifest docs/da-manifest.json \
  --da mission-3-45min/js/da.js \
  --baseline-helper mission-1-30min/js/standalone-helpers.js \
  --output /tmp/m34-native-report
```

Résultat du 2026-12-29 : 74 instances M3, 5 361 opérations et 103 contrôles ; 146 instances M4, 6 396 opérations et 223 contrôles. Total : 220 instances, 91 rasters distincts, 11 757 opérations et 326 contrôles. Les textures de base partagées M3/M4 sont identiques.

Les cinq PNG locaux ont été ouverts et inspectés. La planche de lecture est le SVG texte `reports/m34-native-sheet.svg`, qui les intègre tous en base64 ; les PNG séparés ne sont pas nécessaires à sa lecture. Le rapport final porte la mention `INSPECTE_LOGICIEL_AVEC_RESERVES`. L'option `--inspected` ne doit être utilisée qu'après cette lecture réelle des panneaux ; elle ne représente pas une validation humaine ou artistique.

Ces exports instrumentent les appels `px()` des vraies textures procédurales. Ils ne simulent pas Three.js, le DOM navigateur ou WebGL. Ils ne valident ni le graphe de scène, ni le filtrage GPU, ni le rendu à l'échelle du jeu, ni les animations temps réel, ni l'audio, ni les performances. Aucun playtest humain n'a été réalisé.

## Palette et DA

`reports/mission-3-4-da-addendum.json` conserve l'audit séparé du manifeste racine. La baseline M1 élargie compte 444 couleurs et le tableau helper 376. Aucune couleur active, DA ou raster M3/M4 n'est absente de cette baseline. En revanche, 17 couleurs actives et 8 couleurs raster sont absentes des 51 couleurs récursives du manifeste racine. Le statut reste `ECHEC_NON_ARBITRE` : ces divergences de déclaration et les nouveaux assets procéduraux doivent être arbitrés par Ryan. Le manifeste racine n'a pas été modifié.
