# Tests du socle de mission 2

## Résultats consignés

- `reports/core-tests.json` : PASS logiciel, 43 tests sur 43 et 168 contrôles sur 168 pour le noyau pur.
- `reports/countertests.json` : PASS logiciel, 14 mutants détectés sur 14. Le candidat de chaque série reste à 43/43 tests et 168/168 contrôles avant mutation.
- `reports/syntax.json` : PASS, 7/7 fichiers JavaScript de mission 2 et 12/12 scripts de mission 1. L'ordre des 12 scripts classiques de mission 1 est conservé.
- `reports/non-regression.json` : PASS_SOFTWARE_ONLY. Les 21 fichiers nécessaires aux tests de mission 1 sont identiques entre le candidat et sa copie jetable d'exécution.
- `reports/village-moulin.json` : PASS_SOFTWARE_ONLY, 45/45 contrôles.
- `reports/sound-design.json` : PASS_SOFTWARE_ONLY, 97/97 contrôles avec Web Audio simulé, sans écoute réelle.
- `reports/door-entry.json` : PASS_SOFTWARE_ONLY, 28/28 contrôles.
- `reports/preservation.json` : PASS_PARTIAL_SOFTWARE_ONLY. Aucun fichier supprimé, aucun changement protégé et aucun changement inattendu. Quinze fichiers listés sont absents des deux copies locales ; ils ne sont ni comptés comme supprimés ni déclarés vérifiés par cette comparaison.
- `reports/sha256sums.json` : vérification des entrées de `SHA256SUMS.txt`, avec les fichiers locaux disponibles, les absences explicitement listées et l'exclusion des rapports générés de mission 2 pour éviter les références circulaires.

Ces compteurs mesurent des périmètres différents et ne sont pas additifs. Les mutants sont des méta-contrôles des tests, pas des tests supplémentaires du jeu.

## Commandes du noyau

Depuis la racine du dépôt :

```bash
node tests/mission-2-20261229/test_core.js
MISSION2_REPORT_PATH="$PWD/tests/mission-2-20261229/reports/core-tests.json" node tests/mission-2-20261229/test_core.js
node tests/mission-2-20261229/countertests.js
node tests/mission-2-20261229/run_syntax.js
```

Les contre-tests créent les mutants dans des dossiers temporaires et les suppriment ensuite. Ils ne modifient pas les sources du candidat. Les avertissements Node `UNDICI-EHPA` observés pendant l'exécution concernent l'environnement Node, pas une erreur du noyau.

## Non-régression de mission 1 sans écraser les anciens rapports

Utiliser une copie jetable nouvelle. Le test village/moulin écrit sinon dans son ancien dossier de rapports.

```bash
cp -a "$PWD" /tmp/lefleau-m2-nonreg
cd /tmp/lefleau-m2-nonreg
node tests/village-moulin-20261228/test_village_moulin.js
LEFLEAU_SOUND_REPORT="$PWD/tests/mission-2-20261229/reports/sound-design.json" node tests/sound-design-20261228/test_sound_design.js
node tests/pnj-fuyard-20261227/test_door_entry.js "$PWD" "$PWD/tests/mission-2-20261229/reports/door-entry.json"
cp tests/village-moulin-20261228/reports/village-moulin.json tests/mission-2-20261229/reports/village-moulin.json
```

Revenir dans le candidat, copier les trois nouveaux rapports depuis la copie jetable vers `tests/mission-2-20261229/reports/`, puis comparer les fichiers testés :

```bash
node tests/mission-2-20261229/compare_nonreg.js --execution-copy /tmp/lefleau-m2-nonreg
```

Les harnais R3, R4 et R5 ne sont pas exécutés dans cette passe. Leur échec historique lié à `rodeur-street` et `bloodViews` n'est ni corrigé ni présenté comme un PASS. Cette passe ne prétend donc pas rejouer toute la suite historique de mission 1.

## Préservation avant/après

Fournir une copie de référence et le candidat :

```bash
node tests/mission-2-20261229/preservation.js --before "/chemin/vers/copie-base" --after "$PWD"
```

Seuls `README.md` et `SHA256SUMS.txt` peuvent changer parmi les fichiers communs. Les nouveaux fichiers doivent être sous `mission-2-40min/` ou `tests/mission-2-20261229/`. Les rapports générés de mission 2, `.git` et `__pycache__` sont exclus de cette comparaison. Un statut partiel signale des fichiers absents des deux copies, pas une suppression dans le candidat.

Les options inconnues sont refusées. Les valeurs de `--before`, `--after`, `--execution-copy` et `--report` sont consommées comme valeurs et non réinterprétées comme options.

## Limites

Tous ces résultats sont logiciels. Ils ne valident ni une mission jouable, ni un vrai navigateur, ni WebGL, ni les collisions intégrées, ni le rendu, ni une écoute réelle, ni les performances, ni un playtest humain. Aucun ennemi, boss, dialogue, niveau ou asset de mission 2 n'est couvert parce qu'aucun de ces éléments n'a été implémenté dans ce premier socle.
