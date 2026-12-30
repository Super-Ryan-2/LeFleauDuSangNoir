# Tests du socle initial et non-régression de mission 1

## Compatibilité et suite de référence

`test_core.js` et `countertests.js` sont conservés comme anciens points d’entrée, mais appellent la suite complète de `tests/mission-2-full-20261229/`. Ils ne mesurent pas un périmètre supplémentaire. Les deux points d’entrée produisent PASS 37/37 tests et 1 565 vérifications, puis PASS 14/14 mutants détectés sur le candidat de référence.

`run_syntax.js` contrôle maintenant 13/13 fichiers de cette suite et des modules de mission 2, les 12 scripts classiques, les 8 scripts de mission 2 avant le menu, la présence du HTML principal et l’absence de l’ancien alias. Le contrôle syntaxique de tous les JavaScript du candidat est dans la suite complète. Les compteurs et limites de la campagne sont documentés dans `tests/mission-2-unified-20261229/README.md`.

## Non-régression de mission 1

Les rapports `non-regression.json`, `village-moulin.json`, `sound-design.json` et `door-entry.json` concernent uniquement des tests logiciels de mission 1 sur copie jetable. Ils ne valident ni un vrai navigateur, ni WebGL, ni une écoute réelle.

Pour rejouer ces tests sans écraser les anciens rapports pendant l’exécution :

```bash
cp -a "$PWD" /tmp/lefleau-m2-nonreg
cd /tmp/lefleau-m2-nonreg
node tests/village-moulin-20261228/test_village_moulin.js
LEFLEAU_SOUND_REPORT="$PWD/tests/mission-2-20261229/reports/sound-design.json" node tests/sound-design-20261228/test_sound_design.js
node tests/pnj-fuyard-20261227/test_door_entry.js "$PWD" "$PWD/tests/mission-2-20261229/reports/door-entry.json"
cp tests/village-moulin-20261228/reports/village-moulin.json tests/mission-2-20261229/reports/village-moulin.json
```

Revenir dans le candidat, copier les trois nouveaux rapports à leurs emplacements, puis comparer les fichiers testés :

```bash
node tests/mission-2-20261229/compare_nonreg.js --execution-copy /tmp/lefleau-m2-nonreg
```

Les harnais R3, R4 et R5 ne sont pas exécutés dans cette passe. Leur échec historique lié à `bloodViews` n’est ni corrigé ni présenté comme un PASS ou une nouvelle régression.

## Préservation avant/après

```bash
node tests/mission-2-20261229/preservation.js --before "/chemin/vers/HEAD" --after "$PWD"
```

Ce contrôle lit `tests/mission-2-unified-20261229/candidate-paths.txt`. Seuls les chemins explicitement listés peuvent différer ou être ajoutés. Les suppressions sont refusées sauf celles, réellement effectuées, qui sont listées dans `deleted-paths.txt` ; ce chantier n’autorise que la suppression de l’ancien alias HTML. Tous les rapports générés `tests/mission-2-.../reports/` sont exclus. Les cinq gros WAV absents des deux copies produisent `PASS_PARTIAL_SOFTWARE_ONLY` et restent à vérifier par leurs blobs distants ; toute autre absence ou tout changement hors liste produit `FAIL`.

## Limites

Tous ces résultats sont logiciels. Ils ne valident ni un vrai navigateur, ni WebGL, ni le rendu, ni une écoute réelle, ni les performances, ni un playtest humain. Les preuves de campagne unifiée et les textes absents sont documentés dans le README de la suite unifiée.
