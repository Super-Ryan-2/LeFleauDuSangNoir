# Tests du socle initial de mission 2

## Compatibilité et suite de référence

`test_core.js` et `countertests.js` sont conservés comme anciens points d'entrée, mais appellent désormais la suite complète de `tests/mission-2-full-20261229/`. Ils ne mesurent pas un périmètre supplémentaire. Les compteurs, commandes et limites actuels sont documentés dans le README de cette suite.

Sur le candidat local, les deux points d'entrée produisent PASS 37/37 tests et 1 569 vérifications, puis PASS 14/14 mutants détectés. `run_syntax.js` conserve son contrôle historique de 7/7 fichiers et de l'ordre des 12 scripts de mission 1 ; le contrôle syntaxique étendu au monde et à la simulation est dans la suite complète.

## Non-régression de mission 1

Les rapports `non-regression.json`, `village-moulin.json`, `sound-design.json` et `door-entry.json` concernent uniquement des tests logiciels de mission 1 sur copie jetable. Ils ne valident ni un vrai navigateur, ni WebGL, ni une écoute réelle.

Pour rejouer ces tests sans écraser les anciens rapports pendant l'exécution :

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

Les harnais R3, R4 et R5 ne sont pas exécutés dans cette passe. Leur échec historique lié à `bloodViews` n'est ni corrigé ni présenté comme un PASS ou une nouvelle régression.

## Préservation avant/après

```bash
node tests/mission-2-20261229/preservation.js --before "/chemin/vers/copie-base" --after "$PWD"
```

Ce contrôle autorise uniquement les documents racine et les chemins de mission 2, exclut les rapports générés et signale séparément les fichiers absents des deux copies. Son statut partiel doit être lu avec le diff exact du commit et la vérification des blobs distants, sans être présenté comme une validation globale.

## Limites

Tous ces résultats sont logiciels. Ils ne valident ni une mission jouable, ni un vrai navigateur, ni WebGL, ni le rendu, ni une écoute réelle, ni les performances, ni un playtest humain.
